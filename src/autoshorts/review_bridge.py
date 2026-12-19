"""Ponte entre a produção 3D (PC principal) e o app de revisão no notebook.

Cada execução de ``sync``:
1. busca no notebook as decisões ainda não aplicadas e aplica cada uma:
   aprovar  -> package_and_schedule com aceitação humana (mesmo caminho do
               publish_daily_batch); as checagens técnicas continuam bloqueando;
   rejeitar -> marca o recibo como REJECTED; o ciclo refaz o canal às 18h;
   e grava a nota de melhoria em reports/revisao-notebook/feedback.jsonl;
2. avisa o notebook quando um vídeo pendente foi substituído ou entregue por fora;
3. envia ao notebook os vídeos novos em READY_FOR_REVIEW (cópia de revisão 720p).

Só lê e escreve journals/recibos do próprio episódio; nunca apaga vídeo nem
agendamento. Arquivos de vídeo originais não saem do PC principal.
"""
import argparse
import fcntl
import hashlib
import json
import os
import shlex
import subprocess
import sys
import tempfile
import time
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

TZ = ZoneInfo("America/Sao_Paulo")
CYCLE_ROOT = Path.home() / ".local/state/autoshorts/original-cycle"
VIDEOS = Path.home() / "Desktop/maquina-preguica-3d/videos"
STATE_DIR = Path.home() / ".local/state/autoshorts/review-bridge"
CACHE = Path.home() / ".cache/autoshorts/review-bridge"
FEEDBACK = Path(__file__).resolve().parents[2] / "reports/revisao-notebook/feedback.jsonl"
APP_SOURCE = Path(__file__).resolve().parents[2] / "tools/revisao_notebook/revisao.py"

# O usuário pediu (19/12) só os vídeos daquele dia em diante; os anteriores
# ficam como estão, fora do app.
START_DAY = os.environ.get("AUTOSHORTS_REVIEW_START_DAY", "2026-12-19")
HOST = os.environ.get("AUTOSHORTS_REVIEW_HOST", "notebook")
REMOTE_DIR = "AutoShorts-Revisao"  # relativo à pasta do usuário no notebook
REMOTE_PY = os.environ.get("AUTOSHORTS_REVIEW_PY", r"C:\Python314\python.exe")
REMOTE_APP = os.environ.get("AUTOSHORTS_REVIEW_APP", r"C:\Users\luket\AutoShorts-Revisao\revisao.py")
REMOTE_DESKTOP = os.environ.get("AUTOSHORTS_REVIEW_DESKTOP", "OneDrive/Desktop")
SSH = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8"]

AVISOS = {
    "visual_review_requires_correction": "A revisão automática do visual pediu correção.",
}


# ---------------------------------------------------------------- produção --

def episode_key(journal):
    return hashlib.sha256(json.dumps(
        [journal["channel_id"], journal["plan"]["topic"], journal["revision"]],
        ensure_ascii=False).encode()).hexdigest()[:24]


def read_json(path, default=None):
    try:
        return json.loads(Path(path).read_text())
    except (OSError, ValueError):
        return default


def write_atomic(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix="." + path.name, suffix=".tmp")
    with os.fdopen(fd, "w") as handle:
        json.dump(data, handle, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def item_id(day, slug, key):
    return f"{day}-{slug}-{key[:8]}"


def locate(journal_path, videos=VIDEOS):
    """Return the reviewable delivery for a journal, or None."""
    journal = read_json(journal_path)
    if not isinstance(journal, dict) or journal.get("state") != "READY_FOR_REVIEW":
        return None
    if not journal.get("plan", {}).get("topic") or not journal.get("revision"):
        return None
    key = episode_key(journal)
    base = videos / ("original-" + key)
    automation = read_json(base / "testes/automation.json")
    if not automation or automation.get("status") != "READY_FOR_HUMAN_REVIEW" or automation.get("receipt"):
        return None
    episode = Path(automation.get("output_episode", str(base)))
    if episode not in (base, base.with_name(base.name + "-speechfix1")):
        return None
    run = read_json(episode / "testes/library-run.json")
    if not run or run.get("status") != "READY_FOR_HUMAN_REVIEW" or not Path(run.get("video", "")).is_file():
        return None
    day = journal_path.parent.name
    return {
        "id": item_id(day, journal_path.stem, key),
        "day": day,
        "slug": journal_path.stem,
        "key": key,
        "journal": str(journal_path),
        "base": str(base),
        "episode": str(episode),
        "revision": journal["revision"],
    }


def candidates(root=CYCLE_ROOT, start_day=START_DAY, videos=VIDEOS):
    found = []
    for folder in sorted(p for p in Path(root).iterdir() if p.is_dir() and p.name[:4].isdigit()):
        if folder.name < start_day:
            continue
        for journal in sorted(folder.glob("*.json")):
            item = locate(journal, videos)
            if item:
                found.append(item)
    return found


def describe(item):
    """Everything the notebook shows about one video."""
    from autoshorts.channel_library import ChannelLibrary

    episode = Path(item["episode"])
    run = read_json(episode / "testes/library-run.json", {})
    roteiro = read_json(episode / "roteiro.json", {})
    journal = read_json(item["journal"], {})
    try:
        canal = ChannelLibrary(include_legacy=True).get(item["slug"]).name
    except Exception:  # noqa: BLE001 - nome é só rótulo
        canal = item["slug"]
    duration = float(run.get("duration") or 0)
    avisos = []
    for warning in run.get("warnings") or []:
        if warning.startswith("duration_outside_target:"):
            continue
        if warning.startswith("alvo_escondido:"):
            avisos.append("A peça-alvo fica escondida em " + warning.split(":", 1)[1] + ".")
        else:
            avisos.append(AVISOS.get(warning, warning))
    if duration > 180:
        avisos.append(f"Passa de 3 minutos ({duration:.0f} s): a entrega vai recusar o agendamento.")
    cover = read_json(episode / "testes/library-cover-review.json", {})
    if cover.get("status") == "rejected" and cover.get("reason"):
        avisos.append("A revisão automática da capa reprovou: " + cover["reason"])
    return {
        "id": item["id"],
        "dia": item["day"],
        "slug": item["slug"],
        "canal": canal,
        "titulo": roteiro.get("titulo") or journal.get("plan", {}).get("title") or "",
        "tema": journal.get("plan", {}).get("topic", ""),
        "versao": "refeito às 18h" if item["revision"].endswith("-18h") else "",
        "duracao": round(duration, 1),
        "duracao_txt": f"{int(duration // 60)}:{int(duration % 60):02d}",
        "avisos": avisos,
        "falas": [f.get("texto", "") for f in roteiro.get("frases", []) if isinstance(f, dict)],
        "enviado_em": datetime.now(TZ).isoformat(timespec="seconds"),
    }


def acceptance(item, decision):
    # Mesma aceitação editorial do lote autorizado (publish_daily_batch):
    # aceita avisos editoriais; hashes, áudio, codificação e identidade
    # continuam bloqueando dentro de package_and_schedule.
    return {
        "day": item["day"],
        "source": "human_review_notebook",
        "authorization": "Usuário assistiu e aprovou este vídeo no app de revisão do notebook.",
        "review_id": item["id"],
        "decided_at": decision.get("decidido_em"),
        "accept_visual_warnings": True,
        "accept_target_duration_warning": True,
        "technical_integrity_required": True,
    }


def current_item(item):
    """The item if its journal still points at the same reviewable video."""
    now = locate(Path(item["journal"]))
    return now if now and now["key"] == item["key"] else None


def apply_approval(item, decision, *, schedule=None):
    if schedule is None:
        from autoshorts.library_operations import package_and_schedule as schedule
    journal_path = Path(item["journal"])
    receipt = schedule(Path(item["episode"]), item["slug"], "original-" + item["key"],
                       editorial_acceptance=acceptance(item, decision))
    if not receipt.get("schedule_requested") and not receipt.get("publication_confirmed"):
        raise RuntimeError("Agendamento não confirmado pela fila central; precisa reconciliar.")
    status = "PUBLISHED" if receipt.get("publication_confirmed") else "SCHEDULED"
    journal = read_json(journal_path)
    journal.update(state=status, publishing_receipt=receipt,
                   human_review={"decision": "APPROVED", "source": "notebook", "id": item["id"]})
    write_atomic(journal_path, journal)
    artifact = Path(item["base"]) / "testes/automation.json"
    automation = read_json(artifact)
    automation.update(status=status, receipt=receipt)
    write_atomic(artifact, automation)
    when = receipt.get("scheduled_at")
    detalhe = ""
    if when:
        local = datetime.fromisoformat(when).astimezone(TZ)
        detalhe = "Publicação marcada para " + local.strftime("%d/%m às %H:%M") + "."
    if receipt.get("scheduler_paused"):
        detalhe += " Atenção: este canal está pausado na fila, não vai publicar até ser despausado."
    return {"estado": "agendado", "titulo": "Aprovado e agendado", "detalhe": detalhe.strip(),
            "scheduled_at": when, "publication_id": receipt.get("publication_id")}


def apply_rejection(item, decision, *, now=None):
    from autoshorts.channel_library import ChannelLibrary

    now = now or datetime.now(TZ)
    journal_path = Path(item["journal"])
    artifact = Path(item["base"]) / "testes/automation.json"
    automation = read_json(artifact)
    if automation.get("receipt"):
        raise RuntimeError("O episódio já tem recibo de entrega; não marquei rejeição.")
    profile = ChannelLibrary(include_legacy=True).get(item["slug"])
    review = {
        "decision": "REJECTED", "source": "notebook", "id": item["id"],
        "decided_at": decision.get("decidido_em"),
        "tags": decision.get("tags", []), "notes": decision.get("notas", ""),
    }
    automation["receipt"] = {
        "channel_id": profile.channel_id,
        "youtube_channel_id": profile.youtube_id,
        "human_review_status": "REJECTED",
        "human_review": review,
    }
    write_atomic(artifact, automation)
    journal = read_json(journal_path)
    journal.update(state="REJECTED_BY_HUMAN", human_review=review)
    write_atomic(journal_path, journal)
    if journal.get("evening_retry") or item["revision"].endswith("-18h"):
        detalhe = "Esta já era a versão das 18h; o canal não tenta de novo hoje."
    elif item["day"] != now.date().isoformat():
        detalhe = "É de outro dia; não será refeito."
    else:
        detalhe = "O canal faz uma nova versão na rodada das 18h."
    return {"estado": "rejeitado", "titulo": "Rejeitado", "detalhe": detalhe}


def record_feedback(item, decision, result, path=None):
    path = Path(path or FEEDBACK)
    if not decision.get("tags") and not decision.get("notas") and decision.get("decisao") == "aprovar":
        return
    info = read_json(Path(item["episode"]) / "testes/library-run.json", {})
    journal = read_json(item["journal"], {})
    entry = {
        "id": item["id"], "dia": item["day"], "canal": item["slug"],
        "tema": journal.get("plan", {}).get("topic"), "revision": item["revision"],
        "episodio": item["episode"], "decisao": decision.get("decisao"),
        "tags": decision.get("tags", []), "notas": decision.get("notas", ""),
        "decidido_em": decision.get("decidido_em"), "resultado": result.get("estado"),
        "duracao": info.get("duration"), "avisos": info.get("warnings"),
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(entry, ensure_ascii=False) + "\n")


NATIVE_LOCK = VIDEOS / ".library-native.lock"  # a mesma trava de library_operations.native_slot


@contextmanager
def native_slot_or_skip(timeout=120, lock_path=NATIVE_LOCK):
    """Yield True while holding the render slot, or False after waiting `timeout` s."""
    with Path(lock_path).open("a") as lock:
        deadline = time.monotonic() + timeout
        while True:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if time.monotonic() >= deadline:
                    yield False
                    return
                time.sleep(5)
        try:
            yield True
        finally:
            fcntl.flock(lock, fcntl.LOCK_UN)


def apply_decision(item, decision, *, slot=native_slot_or_skip, approve=apply_approval, reject=apply_rejection):
    """Apply one decision; None means the render slot was busy, try next run."""
    stamp = datetime.now(TZ).isoformat(timespec="seconds")
    with slot() as held:
        if not held:
            return None
        if current_item(item) is None:
            result = {"estado": "substituido", "titulo": "Não aplicado: o vídeo mudou",
                      "detalhe": "O canal já não está esperando revisão deste vídeo (foi refeito ou entregue por outro caminho)."}
        else:
            try:
                result = (approve if decision["decisao"] == "aprovar" else reject)(item, decision)
            except (ValueError, RuntimeError, OSError, KeyError) as error:
                result = {"estado": "erro", "titulo": "Não deu para aplicar",
                          "detalhe": str(error)[:400]}
    result["aplicado_em"] = stamp
    record_feedback(item, decision, result)
    return result


# ---------------------------------------------------------------- notebook --

def ssh(command, *, data=None, timeout=60):
    return subprocess.run(SSH + [HOST, command], input=data, capture_output=True,
                          timeout=timeout, check=True).stdout


def remote_app(*args, data=None):
    # -X utf8: o Python do Windows escreveria em cp1252 e quebraria os acentos
    command = '"' + REMOTE_PY + '" -X utf8 "' + REMOTE_APP + '" ' + " ".join(args)
    return ssh(command, data=data)


def sftp(commands, timeout=1800):
    subprocess.run(["sftp", "-q", "-b", "-", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8", HOST],
                   input="\n".join(commands).encode(), capture_output=True,
                   timeout=timeout, check=True)


def reachable():
    try:
        ssh("echo ok", timeout=20)
        return True
    except (subprocess.SubprocessError, OSError):
        return False


def review_copy(item):
    """720p copy with the same audio, made once on CPU at low priority."""
    run = read_json(Path(item["episode"]) / "testes/library-run.json")
    return proxy(run["video"], CACHE / item["id"] / "video.mp4")


def proxy(source, out):
    out = Path(out)
    if out.is_file():
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".part.mp4")
    subprocess.run(["nice", "-n", "19", "ffmpeg", "-nostdin", "-y", "-v", "error", "-i", str(source),
                    "-vf", "scale=720:-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(tmp)],
                   check=True, timeout=1800)
    os.replace(tmp, out)
    return out


def export(item):
    video = review_copy(item)
    meta = CACHE / item["id"] / "item.json"
    write_atomic(meta, describe(item))
    folder = f"{REMOTE_DIR}/pendentes/{item['id']}"
    sftp([
        f"-mkdir {folder}",
        f"put {shlex.quote(str(video))} {folder}/video.mp4",
        f"put {shlex.quote(str(Path(item['episode']) / 'capa.png'))} {folder}/capa.png",
        f"put {shlex.quote(str(meta))} {folder}/item.json",  # por último: marca que está completo
    ])


def send_pilot(ident, video_a, video_b, cover, *, canal, titulo, pergunta, rotulos, tema=""):
    """A/B comparison on the notebook; never touches production state."""
    if not ident.startswith("piloto-"):
        raise ValueError("Pilot ids start with 'piloto-'")
    folder_local = CACHE / ident
    a = proxy(video_a, folder_local / "video.mp4")
    b = proxy(video_b, folder_local / "video-b.mp4")
    info = {
        "id": ident, "dia": datetime.now(TZ).date().isoformat(), "canal": canal, "titulo": titulo,
        "tema": tema, "avisos": [], "falas": [], "duracao_txt": "",
        "enviado_em": datetime.now(TZ).isoformat(timespec="seconds"),
        "piloto": {"pergunta": pergunta, "versoes": [
            {"rotulo": rotulos[0], "arquivo": "video.mp4"}, {"rotulo": rotulos[1], "arquivo": "video-b.mp4"}]},
    }
    write_atomic(folder_local / "item.json", info)
    folder = f"{REMOTE_DIR}/pendentes/{ident}"
    sftp([
        f"-mkdir {folder}",
        f"put {shlex.quote(str(a))} {folder}/video.mp4",
        f"put {shlex.quote(str(b))} {folder}/video-b.mp4",
        f"put {shlex.quote(str(cover))} {folder}/capa.png",
        f"put {shlex.quote(str(folder_local / 'item.json'))} {folder}/item.json",
    ])
    state = load_state()
    state.setdefault("pilots", {})[ident] = {"info": info, "sent_at": time.time()}
    save_state(state)


def record_pilot(ident, info, decision, path=None):
    path = Path(path or FEEDBACK)
    path.parent.mkdir(parents=True, exist_ok=True)
    entry = {"id": ident, "tipo": "piloto", "pergunta": info["piloto"]["pergunta"],
             "versoes": [v["rotulo"] for v in info["piloto"]["versoes"]],
             "decisao": decision.get("decisao"), "tags": decision.get("tags", []),
             "notas": decision.get("notas", ""), "decidido_em": decision.get("decidido_em")}
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(entry, ensure_ascii=False) + "\n")


def install():
    """Copy the app and its desktop shortcut to the notebook (idempotent)."""
    bat = CACHE / "Revisar AutoShorts.bat"
    bat.parent.mkdir(parents=True, exist_ok=True)
    bat.write_bytes((
        "@echo off\r\n"
        f'cd /d "%USERPROFILE%\\{REMOTE_DIR}"\r\n'
        f'"{REMOTE_PY}" revisao.py servir\r\n'
    ).encode("utf-8"))
    sftp([
        f"-mkdir {REMOTE_DIR}",
        *(f"-mkdir {REMOTE_DIR}/{sub}" for sub in ("pendentes", "decisoes", "resultados")),
        f"put {shlex.quote(str(APP_SOURCE))} {REMOTE_DIR}/revisao.py",
        f'put {shlex.quote(str(bat))} "{REMOTE_DESKTOP}/Revisar AutoShorts.bat"',
    ])


# ---------------------------------------------------------------- ciclo ----

def load_state():
    return read_json(STATE_DIR / "state.json", {"items": {}})


def save_state(state):
    write_atomic(STATE_DIR / "state.json", state)


def push_result(ident, result):
    remote_app("resultado", ident, data=json.dumps(result, ensure_ascii=False).encode("utf-8"))


def sync(log=print):
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    with (STATE_DIR / ".lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            log("Outra sincronização em andamento.")
            return
        if not reachable():
            log("Notebook inacessível; tento de novo na próxima rodada.")
            return
        state = load_state()
        items = state["items"]

        # 1. decisões do notebook
        decisions = json.loads(remote_app("decisoes") or b"[]")
        for decision in decisions:
            ident = decision.get("id")
            pilot = state.get("pilots", {}).get(ident)
            if pilot is not None:
                if "result" not in pilot:
                    record_pilot(ident, pilot["info"], decision)
                    escolha = {"prefiro_a": "A", "prefiro_b": "B"}.get(decision.get("decisao"), "?")
                    pilot["result"] = {"estado": "registrado", "titulo": f"Opinião registrada: prefere {escolha}",
                                       "detalhe": "Uso isso para ajustar a trilha antes de ir para a produção.",
                                       "aplicado_em": datetime.now(TZ).isoformat(timespec="seconds")}
                    save_state(state)
                    log(f"{ident}: piloto -> {decision.get('decisao')}")
                push_result(ident, pilot["result"])
                continue
            entry = items.get(ident)
            if entry is None:
                continue
            if "result" not in entry:
                result = apply_decision(entry["item"], decision)
                if result is None:
                    log(f"{ident}: render em andamento; aplico na próxima rodada.")
                    continue
                entry["decision"] = decision
                entry["result"] = result
                save_state(state)
                log(f"{ident}: {decision.get('decisao')} -> {entry['result']['estado']}")
            push_result(ident, entry["result"])
            entry["pushed"] = True
            save_state(state)

        # 2. pendentes que mudaram por fora (refeito às 18h, entregue automaticamente)
        for ident, entry in items.items():
            if "result" in entry:
                if not entry.get("pushed"):
                    push_result(ident, entry["result"])
                    entry["pushed"] = True
                    save_state(state)
                continue
            if current_item(entry["item"]) is None:
                journal = read_json(entry["item"]["journal"], {})
                substituted = journal.get("state") not in ("SCHEDULED", "PUBLISHED")
                entry["result"] = {
                    "estado": "substituido",
                    "titulo": "Substituído por uma nova versão" if substituted else "Entregue sem revisão manual",
                    "detalhe": "Não precisa decidir este." if substituted
                    else "A revisão automática aprovou e agendou este vídeo.",
                    "aplicado_em": datetime.now(TZ).isoformat(timespec="seconds"),
                }
                push_result(ident, entry["result"])
                entry["pushed"] = True
                save_state(state)
                log(f"{ident}: fora da revisão ({entry['result']['titulo']})")

        # 3. vídeos novos
        for item in candidates():
            if item["id"] in items:
                continue
            log(f"Enviando {item['id']} ...")
            export(item)
            items[item["id"]] = {"item": item, "exported_at": time.time()}
            save_state(state)
        log(f"Pronto: {sum('result' not in e for e in items.values())} esperando decisão no notebook.")


def status():
    state = load_state()
    for ident, entry in sorted(state["items"].items()):
        result = entry.get("result", {})
        print(ident, "|", result.get("estado", "aguardando decisão"), "|", result.get("detalhe", ""))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("command", choices=["sync", "install", "status", "candidates", "pilot"])
    parser.add_argument("--id")
    parser.add_argument("--a")
    parser.add_argument("--b")
    parser.add_argument("--capa")
    parser.add_argument("--canal", default="")
    parser.add_argument("--titulo", default="")
    parser.add_argument("--pergunta", default="")
    parser.add_argument("--rotulos", default="A — atual|B — nova")
    args = parser.parse_args(argv)
    if args.command == "pilot":
        send_pilot(args.id, args.a, args.b, args.capa, canal=args.canal, titulo=args.titulo,
                   pergunta=args.pergunta, rotulos=args.rotulos.split("|"))
        print("Piloto enviado:", args.id)
        return 0
    if args.command == "sync":
        sync()
    elif args.command == "install":
        install()
        print("App e atalho instalados no notebook.")
    elif args.command == "status":
        status()
    else:
        for item in candidates():
            print(item["id"], item["episode"])
    return 0


if __name__ == "__main__":
    sys.exit(main())

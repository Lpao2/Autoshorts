"""Daily command scheduler, independent from YouTube scheduling services."""

import argparse
import fcntl
import json
import os
import re
import shlex
import shutil
import subprocess
import tempfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

# Fixed UTC-3, including historical dates: no daylight saving changes.
TZ = timezone(timedelta(hours=-3), "America/Sao_Paulo")
ROOT = Path(__file__).resolve().parents[2]
TENTATIVAS = 3
MEDIA = {
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".mp4",
    ".mov",
    ".webm",
    ".mkv",
    ".m4v",
}


def read_json(path, default=None):
    if default is not None and not path.exists():
        return default
    with path.open(encoding="utf-8") as stream:
        value = json.load(stream)
    if not isinstance(value, dict):
        raise ValueError(f"Objeto JSON inválido: {path.name}")
    return value


def save_state(path, state):
    fd, temporary = tempfile.mkstemp(prefix=".agenda-", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            json.dump(state, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
        directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(directory)
        finally:
            os.close(directory)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def moment(day, text):
    if not isinstance(text, str) or not re.fullmatch(
        r"(?:[01]\d|2[0-3]):[0-5]\d", text
    ):
        raise ValueError("Horário inválido: use HH:MM em gerar_as e postar_as.")
    hour, minute = map(int, text.split(":"))
    return datetime(day.year, day.month, day.day, hour, minute, tzinfo=TZ)


def days_to_run(agora, config, packages, atras):
    plans = []
    days = config.get("dias")
    if not isinstance(days, dict):
        raise ValueError("calendario.json precisa conter dias.")
    for number in range(max(1, agora.day - atras), agora.day + 1):
        row = days.get(str(number), {})
        if not isinstance(row, dict):
            raise ValueError("Dia inválido no calendário.")
        names = row.get("pacotes", [])
        if not isinstance(names, list):
            raise ValueError("pacotes precisa ser uma lista.")
        if not names:
            day = agora.date().replace(day=number)
            print(f"{agora.isoformat()} {day}: sem postagem (sem pacotes).")
            continue
        expected = 0
        for name in names:
            items = packages.get(name) if isinstance(name, str) else None
            if not isinstance(items, list):
                raise ValueError("Pacote ausente ou inválido em pacotes.json.")
            expected += len(items)
        if expected < 1:
            raise ValueError("Dia com pacotes sem mídia esperada.")
        day = agora.date().replace(day=number)
        try:
            generate = moment(day, row.get("gerar_as"))
            publish = moment(day, row.get("postar_as"))
        except ValueError as exc:
            print(f"{day.isoformat()}: ignorado ({exc})")
            continue
        if publish < generate:
            raise ValueError("postar_as não pode ser anterior a gerar_as.")
        plans.append((day.isoformat(), generate, publish, expected, row))
    return plans


def command(stage, model, day):
    if stage == "gerar":
        # Resolve executable location only; never open or inspect its contents.
        return [
            shutil.which("dia") or "dia",
            "--modelo",
            model,
            "--data",
            day,
            "--estrito",
        ]
    if stage.startswith("chat"):
        return ["chat", "--modelo", model, "--headless"]
    return ["postar", model, "--headless", "--nao-gerar"]


def execute(argv):
    # Preserve the existing 30-minute limit; a timeout is failed, never retried.
    try:
        return subprocess.run(argv, cwd=ROOT, check=False, timeout=1800).returncode
    except subprocess.TimeoutExpired:
        return 124


def notify_failure(message):
    executable = shutil.which("notify-send")
    if not executable:
        return "UNAVAILABLE"
    try:
        result = subprocess.run(
            [executable, "AutoShorts — falha na agenda", message],
            check=False,
            capture_output=True,
            timeout=5,
        )
        return "SENT" if result.returncode == 0 else "FAILED"
    except (OSError, subprocess.SubprocessError):
        return "FAILED"


def media_count(model):
    folder = Path.home() / "autoshorts-fila" / model
    if not folder.is_dir():
        return 0
    return sum(
        p.is_file() and not p.is_symlink() and p.suffix.lower() in MEDIA
        for p in folder.iterdir()
    )


def tick(agora, modelo, sim=False, atras=0):
    if not isinstance(agora, datetime):
        raise ValueError("agora precisa ser datetime.")
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", modelo):
        raise ValueError("Modelo inválido.")
    if type(atras) is not int or atras < 0:
        raise ValueError("atras deve ser inteiro não negativo.")
    agora = agora.replace(tzinfo=TZ) if agora.tzinfo is None else agora.astimezone(TZ)
    config = Path.home() / ".config/autoshorts"
    config.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (config / "agenda.lock").open("a") as lock:
        os.fchmod(lock.fileno(), 0o600)
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print(
                f"{agora.isoformat()} {modelo}: outro tick está em curso; lock ocupado."
            )
            return 4
        path = config / "agenda-estado.json"
        state = read_json(path, {})
        calendar_config = read_json(config / "calendario.json")
        plans = days_to_run(
            agora,
            calendar_config,
            read_json(config / "pacotes.json"),
            atras,
        )
        failed = False

        def record(key, status, rc, **extra):
            state[key] = {
                "status": status,
                "rc": rc,
                "updated_at": agora.isoformat(),
                **extra,
            }
            if status == "FAILED":
                message = f"{key}: falhou (rc={rc}). " + extra.get(
                    "reason", "Revisar antes de repetir."
                )
                state[key]["alerta"] = message
            save_state(path, state)
            if status == "FAILED":
                print(f"{agora.isoformat()} ALERTA: {state[key]['alerta']}")
                state[key]["notificacao"] = notify_failure(state[key]["alerta"])
                save_state(path, state)

        # Only explicitly requested catch-up may re-open these skipped records.
        # Existing SUCCESS, FAILED and RUNNING are never overwritten here.
        for number in range(1, max(1, agora.day - atras)):
            row = calendar_config["dias"].get(str(number), {})
            if not isinstance(row, dict) or not row.get("pacotes"):
                continue
            day = agora.date().replace(day=number).isoformat()
            for stage in ("gerar", "postar"):
                key = f"{modelo}|{day}|{stage}"
                if key not in state:
                    if sim:
                        print(f"SIM: {day} {stage}: fora da janela --atras {atras}.")
                    else:
                        record(
                            key,
                            "SKIPPED",
                            None,
                            skip_kind="OUTSIDE_WINDOW",
                            reason=f"Fora da janela --atras {atras}; "
                            "recuperação somente explícita.",
                        )

        def run(stage, day):
            nonlocal failed
            key = f"{modelo}|{day}|{stage}"
            previous = state.get(key)
            tentativas = 0
            if previous is not None:
                if not isinstance(previous, dict):
                    raise ValueError(
                        "Registro de estado inválido; revisar manualmente."
                    )
                if previous.get("status") == "SUCCESS":
                    return True
                tentativas = int(previous.get("attempts") or 0)
                if tentativas >= TENTATIVAS:
                    failed = True
                    print(
                        f"{agora.isoformat()} {key}: desistiu após "
                        f"{tentativas} tentativas."
                    )
                    return False
                if previous.get("status") == "RUNNING" and not sim:
                    record(key, "FAILED", -1, reason="Interrompido.", attempts=tentativas)
            argv = command(stage, modelo, day)
            if sim:
                print("SIM:", shlex.join(argv))
                return True
            record(key, "RUNNING", None, attempts=tentativas + 1)
            try:
                rc = execute(argv)
            except (OSError, subprocess.SubprocessError) as exc:
                rc = 127
                record(key, "FAILED", rc, reason=type(exc).__name__, attempts=tentativas + 1)
                failed = True
                return False
            if rc == 0:
                record(key, "SUCCESS", rc, attempts=tentativas + 1)
                return True
            record(key, "FAILED", rc, attempts=tentativas + 1)
            failed = True
            return False

        for day, generate, publish, expected, row in plans:
            if agora < generate:
                continue
            noite = row.get("chat_as")
            if noite:
                try:
                    if agora >= moment(date.fromisoformat(day), noite):
                        run("chat-noite", day)
                except ValueError:
                    pass
            if state.get(f"{modelo}|{day}|postar", {}).get("status") == "SUCCESS":
                antes = state.get(f"{modelo}|{day}|chat-post", {}).get("status")
                if run("chat-post", day) and antes != "SUCCESS":
                    print(
                        f"{agora.isoformat()} {modelo} {day}: "
                        "já publicado; ciclo de chat após o post."
                    )
                continue
            generated_key = f"{modelo}|{day}|gerar"
            actually_generated = state.get(generated_key, {}).get("status") == "SUCCESS"
            if not run("gerar", day):
                continue
            if agora < publish:
                print(
                    f"{agora.isoformat()} {modelo} {day}: "
                    f"aguardando publicação às {publish:%H:%M}."
                )
                continue
            key = f"{modelo}|{day}|postar"
            count = media_count(modelo)
            if count < expected and not (sim and not actually_generated):
                failed = True
                print(
                    f"{modelo} {day}: fila curta ({count}/{expected}); "
                    "publicação bloqueada."
                )
                if not sim:
                    record(
                        key,
                        "FAILED",
                        -2,
                        reason="Fila curta: publicação bloqueada; "
                        "revisar mídia antes de repetir.",
                        error_code="QUEUE_SHORT",
                        expected=expected,
                        found=count,
                        attempts=int(state.get(key, {}).get("attempts") or 0) + 1,
                    )
                continue
            if run("postar", day):
                run("chat-post", day)
        return 1 if failed else 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--modelo", required=True)
    parser.add_argument("--sim", action="store_true")
    parser.add_argument("--agora", type=datetime.fromisoformat)
    parser.add_argument("--atras", type=int, default=0)
    parser.add_argument("--status", action="store_true")
    args = parser.parse_args(argv)
    if args.agora is not None and not args.sim:
        parser.error(
            "--agora só pode ser usado junto de --sim; estado real preservado."
        )
    try:
        if args.status:
            state = read_json(Path.home() / ".config/autoshorts/agenda-estado.json", {})
            print(
                json.dumps(
                    {k: v for k, v in state.items() if k.startswith(args.modelo + "|")},
                    ensure_ascii=False,
                    indent=2,
                )
            )
            return 0
        return tick(args.agora or datetime.now(TZ), args.modelo, args.sim, args.atras)
    except (ValueError, OSError) as exc:
        print(f"Agenda: {exc}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

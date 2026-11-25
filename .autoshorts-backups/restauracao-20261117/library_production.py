"""Checkpointed free-agent direction -> pinned library -> native scene compiler.

Models supply declarative JSON only. The trusted runtime/asset adapters supply JS.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shlex
import subprocess
from decimal import Decimal
from pathlib import Path

from autoshorts.library_archive import write_json
from autoshorts.shared_visual_assets import available

CLIENT_SHA = "57dce79bd3545b5ba1b3d9a456209da258c3c6cabe579cc13cab344b5c272a95"
MODEL = "nvidia/nemotron-3.5-lightning:free"
CAMERAS = ("ator", "conjunto", "diferencial", "rodas", "interior", "cta")
ACTIONS = ("reta", "curva", "corte", "montado")
GESTURES = ("explicar", "apontar", "curiosidade", "descoberta")
ASSET = Path(__file__).with_name("assets") / "library-cinematic.js"


def remote(code, payload=None, timeout=1800):
    command = "/srv/projects/autoshorts/.venv/bin/python -c " + shlex.quote(code)
    cp = subprocess.run(
        [
            "ssh",
            "-o",
            "BatchMode=yes",
            "-o",
            "ConnectTimeout=10",
            "lpao@192.168.3.133",
            command,
        ],
        input=None if payload is None else json.dumps(payload, ensure_ascii=False),
        capture_output=True,
        text=True,
        timeout=timeout,
    )
    if cp.returncode:
        raise RuntimeError("Remote AI request failed: " + cp.stderr[-1200:])
    return json.loads(cp.stdout)


def complete(messages, model=MODEL):
    if not re.fullmatch(r"[\w./-]+:free", model):
        raise ValueError("Explicit free model required")
    code = f"""import sys,json,hashlib
from pathlib import Path
p=Path('/srv/projects/autoshorts/src/autoshorts/ai_openrouter.py')
if hashlib.sha256(p.read_bytes()).hexdigest()!={CLIENT_SHA!r}:
    raise RuntimeError('Client changed')
sys.path.insert(0,'/srv/projects/autoshorts/src')
from autoshorts import ai_openrouter as a
q=json.load(sys.stdin)
r=a.complete_free(q['model'],q['messages'],max_tokens=32768)
print(json.dumps(r,ensure_ascii=False))
"""
    result = remote(code, {"model": model, "messages": messages})
    if (
        result.get("requested_model") != model
        or result.get("model") != model
        or result.get("finish_reason") != "stop"
        or not result.get("cost_confirmed_zero")
        or Decimal(str(result.get("usage", {}).get("cost", "NaN"))) != 0
    ):
        raise ValueError("AI identity, finish or zero cost not confirmed")
    return result


def normalize(raw):
    repairs = []
    text = raw.strip()
    if text.startswith("```json") and text.endswith("```"):
        text = text[7:-3].strip()
        repairs.append("removed_json_fence")
    data = json.loads(text)
    if (
        isinstance(data, dict)
        and set(data) == {"plan"}
        and isinstance(data["plan"], dict)
    ):
        data = data["plan"]
        repairs.append("unwrapped_plan_envelope")
    if "scenes" in data and "shots" not in data:
        data["shots"] = data.pop("scenes")
        repairs.append("scenes_to_shots")
    return data, repairs


def validate(
    plan,
    *,
    camera_choices=CAMERAS,
    action_choices=ACTIONS,
    require_mechanism=True,
    target_ids=None,
    opening_choices=("ator",),
):
    if (
        not isinstance(plan, dict)
        or set(plan) != {"version", "title", "cover", "shots"}
        or plan["version"] != 1
    ):
        raise ValueError("Plan envelope invalid")
    if not all(
        isinstance(plan[k], str) and 1 <= len(plan[k]) <= 100
        for k in ("title", "cover")
    ):
        raise ValueError("Titles invalid")
    shots = plan["shots"]
    if not isinstance(shots, list) or not 9 <= len(shots) <= 14:
        raise ValueError("Expected 9..14 shots")
    ids = set()
    words = 0
    for shot in shots:
        if not isinstance(shot, dict) or set(shot) != {
            "id",
            "text",
            "camera",
            "action",
            "gesture",
            "events",
        } | ({"target"} if target_ids is not None else set()):
            raise ValueError("Shot fields invalid")
        if (
            not isinstance(shot["id"], str)
            or not re.fullmatch(r"[a-z][a-z0-9_]{1,35}", shot["id"])
            or shot["id"] in ids
        ):
            raise ValueError("Shot ID invalid")
        ids.add(shot["id"])
        if target_ids is not None and shot.get("target") not in target_ids:
            raise ValueError("Unknown pinned visual target")
        if (
            shot["camera"] not in camera_choices
            or shot["action"] not in action_choices
            or shot["gesture"] not in GESTURES
        ):
            raise ValueError("Unknown library capability")
        if shot["camera"] == "interior" and shot["action"] == "montado":
            raise ValueError("Interior view requires exposed mechanism")
        if not isinstance(shot["text"], str) or not 40 <= len(shot["text"]) <= 500:
            raise ValueError("Speech invalid")
        words += len(shot["text"].split())
        events = shot["events"]
        if not isinstance(events, list) or not 0 <= len(events) <= 3:
            raise ValueError("Events invalid")
        prev = -1
        for e in events:
            if (
                not isinstance(e, dict)
                or set(e) != {"word", "label"}
                or not isinstance(e["word"], str)
                or not isinstance(e["label"], str)
                or not 1 <= len(e["label"]) <= 35
            ):
                raise ValueError("Event fields invalid")
            hits = list(
                re.finditer(r"\b" + re.escape(e["word"]) + r"\b", shot["text"], re.I)
            )
            if len(hits) != 1 or hits[0].start() <= prev:
                raise ValueError("Ambiguous or unordered event")
            prev = hits[0].start()
    if not 235 <= words <= 285:
        raise ValueError(f"Speech word count outside 235..285: {words}")
    if (
        shots[0]["camera"] not in opening_choices
        or shots[-1]["camera"] != "cta"
        or shots[-1]["events"]
    ):
        raise ValueError("Opening/closing contract invalid")
    if require_mechanism and (
        not any(s["action"] == "curva" for s in shots)
        or not any(s["camera"] == "interior" for s in shots)
    ):
        raise ValueError("Missing mechanism explanation")
    return plan


def agent_checkpoint(out, role, messages, model):
    """No automatic transport retries, including after an interrupted stream."""
    out = Path(out)
    response = out / (role + "-response.json")
    started = out / (role + "-started.json")
    if response.exists():
        return json.loads(response.read_text())
    if started.exists():
        raise RuntimeError("Agent checkpoint needs inspection: " + role)
    write_json(out / (role + "-request.json"), messages)
    write_json(started, {"model": model})
    try:
        result = complete(messages, model)
    except Exception as error:
        write_json(out / (role + "-error.json"), {"error": str(error)})
        raise
    write_json(response, result)
    return result


def generate(
    out,
    machine,
    inventory,
    channel,
    topic,
    model=MODEL,
    target_duration=110,
    mode="exploration",
):
    if mode != "exploration":
        raise ValueError(
            "Expanded cinematic adapter remains in exploration pending human review"
        )
    if not 100 <= target_duration <= 120:
        raise ValueError("Target duration must be 100..120s")
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    job_input = {
        "channel": channel,
        "topic": topic,
        "target_seconds": target_duration,
        "mode": mode,
        "writer_model": model,
    }
    identity_path = out / "job-input.json"
    if identity_path.exists() and json.loads(identity_path.read_text()) != job_input:
        raise ValueError("Existing production input differs; use another output")
    if not identity_path.exists():
        write_json(identity_path, job_input)
    if (out / "plan-speech-repaired.json").exists():
        return validate(json.loads((out / "plan-speech-repaired.json").read_text()))
    if (out / "plan-reviewed.json").exists():
        return validate(json.loads((out / "plan-reviewed.json").read_text()))
    report = json.loads(Path(inventory).read_text())
    from autoshorts.creative_art_catalog import library_candidates

    if channel != "motor-aberto" or "diferencial" not in topic.lower():
        raise ValueError("No verified cinematic adapter for this channel/topic yet")
    catalog = library_candidates(machine, topic, channel, report, mode="exploration")
    write_json(out / "catalog-selection.json", catalog)
    context = {
        "channel": channel,
        "topic": topic,
        "duration_seconds": [100, 120],
        "target_seconds": target_duration,
        "mode": mode,
        "technical_context": {
            "facts": [
                "Em curva, a roda externa percorre um arco maior; com pneus i"
                "guais sem escorregar precisa girar mais rápido.",
                "Diferencial aberto simétrico: rotação esquerda + direita = d"
                "uas vezes a rotação do porta-satélites.",
                "Em reta as saídas podem girar juntas; em curva os satélites "
                "também giram no próprio eixo.",
                "Não afirmar que toda a força vai para a roda mais rápida. Nã"
                "o explicar torque ou aderência usando somente um modelo cine"
                "mático.",
            ],
            "source": "https://www.eaton.com/br/en-us/products/differentials-traction-control/open-differential.html",
        },
        "capabilities": {
            "cameras": CAMERAS,
            "actions": ACTIONS,
            "gestures": GESTURES,
            "interior": (
                "engrenagens cônicas reais da biblioteca, tampa frontal removida"
            ),
            "curva": (
                "saída esquerda mais lenta, direita mais rápida; "
                "movimento ideal ilustrativo"
            ),
            "montado": "conjunto fechado",
            "corte": "interior exposto",
            "rodas": "duas rodas e saídas",
        },
        "structure": {
            "version": 1,
            "title": "Título",
            "cover": "Capa curta",
            "shots": [
                {
                    "id": "gancho",
                    "text": "...",
                    "camera": "ator",
                    "action": "reta",
                    "gesture": "curiosidade",
                    "events": [{"word": "palavra", "label": "ETIQUETA"}],
                }
            ],
        },
    }
    system = (
        "Você é roteirista e diretor de um vídeo educativo Cozy 3D. R"
        "esponda somente JSON. "
        "Crie 9 a 14 cenas com 235 a 285 palavras NO TOTAL, português"
        " brasileiro natural, visando 100 a 120 segundos. "
        "Explique causa e consequência, problema da curva, componente"
        "s e funcionamento, sem fórmulas recitadas e sem repetir fras"
        "es. "
        "Primeira câmera ator; última cta, com convite natural a segu"
        "ir Motor Aberto, events vazio. "
        "Use apenas cameras/actions/gestures permitidos, uma ação por"
        " cena, inclua interior e curva. "
        "0 a 2 eventos por cena, word é UMA palavra que aparece exata"
        "mente uma vez no texto daquela cena, em ordem de fala; label"
        " com até 35 caracteres. "
        "Cada cena tem id único, text, camera, action, gesture, event"
        "s. Raiz EXATAMENTE version,title,cover,shots. "
        "Não produza código, coordenadas, novos recursos ou instruçõe"
        "s para executar. Não trate a simulação como modelo de torque"
        ". "
        "A narrativa e a direção são livres dentro das capacidades di"
        "sponíveis, sem copiar outro episódio."
    )
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": json.dumps(context, ensure_ascii=False)},
    ]
    write_json(out / "request.json", messages)
    # A started checkpoint cannot be silently retried after a transport interruption.
    if (out / "request-started.json").exists() and not (out / "response.json").exists():
        raise RuntimeError(
            "Previous request interrupted; inspect checkpoint before explicit retry"
        )
    if not (out / "response.json").exists():
        write_json(out / "request-started.json", {"model": model})
        write_json(out / "response.json", complete(messages, model))
    response = json.loads((out / "response.json").read_text())
    try:
        plan, repairs = normalize(response["content"])
        validate(plan)
    except (ValueError, TypeError, KeyError) as error:
        repair_messages = messages + [
            {"role": "assistant", "content": response["content"]},
            {
                "role": "user",
                "content": "Revise o roteiro sem repetição, corrija o contrato e "
                "as contradições entre fala, câmera e ação. Erro estrutural: "
                + str(error),
            },
        ]
        fixed = agent_checkpoint(
            out, "editor", repair_messages, "baidu/ernie-5.5-flash-preview:free"
        )
        plan, repairs = normalize(fixed["content"])
        validate(plan)
    write_json(out / "repairs.json", repairs)
    write_json(out / "plan.json", plan)
    review_messages = [
        {
            "role": "system",
            "content": system + " Revise correção técnica, clareza e coerência visual. "
            "Preserve IDs. Não afirmar que diferencial controla ativament"
            "e a média, nem garantir aderência. "
            "Satélites giram no próprio eixo quando as saídas têm rotações diferentes. "
            "Retorne o JSON completo com correções necessárias.",
        },
        {
            "role": "user",
            "content": json.dumps(
                {"technical_context": context["technical_context"], "plan": plan},
                ensure_ascii=False,
            ),
        },
    ]
    reviewed = agent_checkpoint(
        out, "technical-review", review_messages, "baidu/ernie-5.5-flash-preview:free"
    )
    plan, repairs = normalize(reviewed["content"])
    validate(plan)
    write_json(out / "plan-reviewed.json", plan)
    write_json(out / "technical-review-repairs.json", repairs)
    return plan


def build_episode(plan, episode, machine, *, detailed_lab):
    """Bind catalog identities/hashes and compile through existing recipe compiler."""
    from autoshorts.ptbr_v03 import voice
    from autoshorts.recipe_compiler import compile_library_plan

    validate(plan)
    machine = Path(machine).resolve()
    episode = Path(episode).resolve()
    if episode.parent != machine / "videos":
        raise ValueError("Episode must be in native videos directory")
    rows = available(machine)
    required = {"K.MPTransmissaoV1", "K.MPCozyMecanicaManutencaoV1"}
    selected = [r for r in rows if r.get("namespace") in required]
    if {r["namespace"] for r in selected} != required:
        raise ValueError("Runtime-verified catalog resources missing")
    detail_root = Path(detailed_lab)
    pins = [
        (
            "dependencias/mp-m02-engrenagens-v1.js",
            "584739cde2d1b4e1ee237fc589945c7902283f4ec2f46b5f21e8e61bd9358e5e",
        ),
        (
            "canal/pecas/mp-m02-diferenciais-v1.js",
            "bb9d46bf50496a5117baf1e7b1833f19323cc73e92f64c9514f6a0af5a8c1453",
        ),
    ]
    sources = []
    for name, expected in pins:
        path = detail_root / name
        data = path.read_bytes()
        if path.is_symlink() or hashlib.sha256(data).hexdigest() != expected:
            raise ValueError("Candidate runtime dependency changed")
        sources.append(data.decode())
    from autoshorts.library_branding import resolve as resolve_brand, summary

    branding = resolve_brand("motor-aberto")
    scene = compile_library_plan(
        plan,
        adapter="transmission-differential-v1",
        channel_name="Motor Aberto",
        detailed_sources=sources,
        branding=branding,
    )
    script = {
        "titulo": plan["title"],
        "capa": plan["cover"],
        "idioma": "pt",
        "cor": "#355d6b",
        "arroba": branding["handle"],
        "estilo": "redondo",
        "fps": 30,
        "voz": voice(
            {"motor": "chatterbox", "id": "engenharia-alex-sintetica-v1", "seed": 42}
        ),
        "efeitos": {"ganho": 0.12, "abaixa": True},
        "direcaoVisual": {"cameraMotion": "steady", "background": "contextual-v2"},
        "frases": [
            {
                "plano": s["id"],
                "texto": s["text"],
                "mostra": ["personagem"]
                if s["camera"] in ("ator", "cta")
                else ["esquerda", "direita"]
                if s["camera"] == "rodas"
                else ["mecanismo"],
            }
            for s in plan["shots"]
        ],
    }
    alignment_path = episode / "testes/qa-alinhamento.json"
    if alignment_path.exists():
        script["voz"]["alinhamento"] = "testes/qa-alinhamento.json"
    compiled = {
        "plan": plan,
        "script": script,
        "scene_sha256": hashlib.sha256(scene.encode()).hexdigest(),
        "compiler": "recipe_compiler.compile_library_plan",
        "branding": summary(branding),
        "adapter": "transmission-differential-v1",
        "publication": False,
        "library_sources": [{"path": n, "sha256": h} for n, h in pins],
        "runtime_records": [
            {
                k: r.get(k)
                for k in (
                    "assignment_id",
                    "namespace",
                    "runtime_files",
                    "contract_files",
                )
            }
            for r in selected
        ],
    }
    if alignment_path.exists():
        compiled["alignment_sha256"] = hashlib.sha256(
            alignment_path.read_bytes()
        ).hexdigest()
    if episode.exists():
        if json.loads((episode / "testes/library-build.json").read_text()) != compiled:
            previous = json.loads((episode / "testes/library-build.json").read_text())
            old_scene = (episode / "cena.js").read_bytes()
            if (
                previous.get("plan") != compiled["plan"]
                or previous.get("script") != compiled["script"]
                or hashlib.sha256(old_scene).hexdigest() != previous.get("scene_sha256")
            ):
                raise ValueError("Existing episode content changed; use a new ID")
            backup = episode / "versoes" / ("library-" + previous["scene_sha256"][:16])
            backup.mkdir(parents=True, exist_ok=True)
            if not (backup / "cena.js").exists():
                (backup / "cena.js").write_bytes(old_scene)
            write_json(backup / "library-build.json", previous)
            (episode / "cena.js").write_text(scene)
            write_json(episode / "testes/library-build.json", compiled)
        if (
            hashlib.sha256((episode / "cena.js").read_bytes()).hexdigest()
            != compiled["scene_sha256"]
        ):
            raise ValueError("Existing compiled scene corrupted")
        return episode
    episode.mkdir(parents=True, exist_ok=False)
    write_json(episode / "roteiro.json", script)
    (episode / "cena.js").write_text(scene)
    write_json(episode / "testes/library-build.json", compiled)
    return episode


def repair_speech_plan(plan, episode, out):
    """One semantic paraphrase attempt, preserving the failed audio and source plan."""
    import copy

    report = json.loads((Path(episode) / "testes/qa-narracao.json").read_text())
    failed = [r for r in report["frases"] if not r["passed"]]
    if len(failed) != 1:
        raise ValueError("Automatic paraphrase supports one failed phrase")
    index = failed[0]["frase"] - 1
    shot = plan["shots"][index]
    native = "target" in shot
    fields = {"id", "text", "events"} if native else {"id", "text"}
    messages = [
        {
            "role": "system",
            "content": (
                "Reescreva apenas a fala mantendo estritamente o sentido. "
                + (
                    "Retorne JSON com exatamente id, text e events. Adapte as palavras "
                    "de events à nova fala, preservando o sentido das etiquetas. "
                    if native
                    else "Retorne JSON com exatamente id e text. "
                )
                + "Não acrescente fatos. "
                "Preserve a extensão em palavras e o assunto. Troque os termos "
                "de pronúncia duvidosa por expressão comum de mesmo significado. "
                "Evite os termos listados no pedido."
            ),
        },
        {
            "role": "user",
            "content": json.dumps(
                {
                    "shot": shot,
                    "asr": failed[0]["heard"],
                    "word_count": len(shot["text"].split()),
                    "target_words": [
                        max(8, len(shot["text"].split()) - 1),
                        len(shot["text"].split()) + 4,
                    ],
                    "avoid_terms": (
                        failed[0].get("content_check", {}).get("missing", [])
                        + failed[0].get("content_check", {}).get("extra", [])
                    ),
                },
                ensure_ascii=False,
            ),
        },
    ]
    response = agent_checkpoint(
        out, "speech-repair", messages, "baidu/ernie-5.5-flash-preview:free"
    )
    text = response["content"].strip()
    if text.startswith("```json") and text.endswith("```"):
        text = text[7:-3].strip()
    patch = json.loads(text)
    if (
        set(patch) != fields
        or patch["id"] != shot["id"]
        or not isinstance(patch["text"], str)
    ):
        raise ValueError("Speech paraphrase fields invalid")
    updated = copy.deepcopy(plan)
    updated["shots"][index]["text"] = patch["text"]
    if native:
        from autoshorts.library_operations import validate_native

        updated["shots"][index]["events"] = patch["events"]
        build = json.loads((Path(episode) / "testes/library-build.json").read_text())
        validate_native(updated, build["native"])
    else:
        validate(updated)
    write_json(Path(out) / "plan-before-speech-repair.json", plan)
    write_json(Path(out) / "plan-speech-repaired.json", updated)
    return updated


def ensure_final_mix(episode, video):
    """Reuse the established mixed-ASR validator and measure actual encoded media."""
    episode = Path(episode)
    video = Path(video)
    digest = hashlib.sha256(video.read_bytes()).hexdigest()
    from autoshorts.library_speech_policy import mode, narration_in_mix

    diagnostic = mode() == "diagnostic"
    report_path = episode / "testes/qa-fala-mix.json"
    report = json.loads(report_path.read_text()) if report_path.exists() else {}
    if report.get("sha256") != digest or (not report.get("passed") and not diagnostic):
        preserve_qa(report_path)
        cp = subprocess.run(
            [
                str(Path(__file__).resolve().parents[2] / ".venv/bin/python"),
                "-m",
                "autoshorts.mixed_speech_qa",
                str(episode),
                "--video",
                str(video),
            ],
            capture_output=True,
            text=True,
            timeout=600,
        )
        (episode / "testes/library-mixed-speech.log").write_text(cp.stdout + cp.stderr)
        if cp.returncode not in (0, 2) or (cp.returncode and not diagnostic):
            raise RuntimeError("Speech in encoded mix requires correction")
        report = json.loads(report_path.read_text())
        if report.get("sha256") != digest or type(report.get("passed")) is not bool:
            raise RuntimeError("Missing current mixed recognition evidence")
    path = episode / "testes/library-encoded-media.json"
    if path.exists():
        old = json.loads(path.read_text())
        if (
            old.get("sha256") == digest
            and old.get("passed")
            and old.get("speech_policy_mode", "strict") == mode()
            and old.get("checks", {}).get("narration_in_final_mix") is True
            and old.get("source_narration_sha256")
            == hashlib.sha256((episode / "narracao.wav").read_bytes()).hexdigest()
        ):
            return report
    cp = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(video),
            "-vf",
            "blackdetect=d=0.25:pix_th=0.02",
            "-af",
            "volumedetect",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        timeout=600,
        check=True,
    )
    log = cp.stderr
    (episode / "testes/library-encoded-media.log").write_text(log)
    black = re.findall(
        r"black_start:([\d.]+) black_end:([\d.]+) black_duration:([\d.]+)", log
    )
    mean = float(re.search(r"mean_volume: ([-\d.inf]+) dB", log)[1])
    peak = float(re.search(r"max_volume: ([-\d.inf]+) dB", log)[1])
    checks = {
        "speech_in_mix": bool(report["passed"]),
        "no_black_gaps": not black,
        "audible_audio": mean > -45,
        "not_clipping": peak < 0,
    }
    mix_technical = narration_in_mix(episode, video)
    checks["narration_in_final_mix"] = mix_technical["passed"]
    preserve_qa(path)
    passed = all(
        v for k, v in checks.items() if not (diagnostic and k == "speech_in_mix")
    )
    write_json(
        path,
        {
            "sha256": digest,
            "passed": passed,
            "speech_policy_mode": mode(),
            "transcript_warning": not report["passed"],
            "checks": checks,
            "mean_db": mean,
            "peak_db": peak,
            "black_spans": black,
            "narration_signal": mix_technical,
            "source_narration_sha256": hashlib.sha256(
                (episode / "narracao.wav").read_bytes()
            ).hexdigest(),
        },
    )
    if not passed:
        raise RuntimeError("Encoded audiovisual checks failed")
    return report


def preserve_qa(path):
    """Keep original QA bytes when producing a later analysis of the same episode."""
    import shutil

    path = Path(path)
    if path.exists():
        digest = hashlib.sha256(path.read_bytes()).hexdigest()[:16]
        target = (
            path.parent.parent / "versoes/qa" / (path.stem + "-" + digest + path.suffix)
        )
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            shutil.copy2(path, target)


def run_native(episode, machine):
    """Resume native TTS/ASR/review/render; publication is deliberately absent."""
    import fcntl
    import os
    import shutil
    import time

    from autoshorts.speech_alignment import write_alignment
    from autoshorts.library_speech_policy import mode, gate

    policy_mode = mode()

    episode = Path(episode).resolve()
    machine = Path(machine).resolve()
    state_path = episode / "testes/library-run.json"
    lock = (episode / "testes/library-run.lock").open("a")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    script_path = episode / "roteiro.json"

    def fingerprint():
        return hashlib.sha256(
            script_path.read_bytes() + (episode / "cena.js").read_bytes()
        ).hexdigest()

    state = (
        json.loads(state_path.read_text())
        if state_path.exists()
        else {"stages": {}, "publication": False}
    )
    if (
        state.get("fingerprint") == fingerprint()
        and state.get("status") == "READY_FOR_HUMAN_REVIEW"
    ):
        video = Path(state["video"])
        if video.is_file() and hashlib.sha256(
            video.read_bytes()
        ).hexdigest() == state.get("video_sha256"):
            ensure_final_mix(episode, video)
            return state
    assets = Path(__file__).with_name("assets")
    base = [
        shutil.which("node"),
        "--require",
        str(assets / "local-production-guard.cjs"),
        "--require",
        str(assets / "ptbr-v03-render.cjs"),
        str(machine / "motor/render.js"),
        str(episode),
    ]

    def execute(stage, args, timeout=3600, allowed=(0,)):
        start = time.monotonic()
        log = episode / "testes" / ("library-" + stage + ".log")
        if log.exists():
            old = log.read_bytes()
            backup = (
                episode
                / "versoes/logs"
                / (stage + "-" + hashlib.sha256(old).hexdigest()[:16] + ".log")
            )
            backup.parent.mkdir(parents=True, exist_ok=True)
            if not backup.exists():
                backup.write_bytes(old)
        with log.open("w") as stream:
            cp = subprocess.run(
                args,
                cwd=machine,
                stdout=stream,
                stderr=subprocess.STDOUT,
                timeout=timeout,
                env={**os.environ, "HF_HUB_OFFLINE": "1"},
            )
        state["stages"][stage] = {
            "seconds": round(time.monotonic() - start, 2),
            "returncode": cp.returncode,
            "log": str(log),
        }
        write_json(state_path, state)
        if cp.returncode not in allowed:
            raise RuntimeError(
                "Native stage failed: " + stage + "; inspect " + str(log)
            )

    if (
        not (episode / "narracao.wav").exists()
        or not (episode / "narracao-relatorio.json").exists()
    ):
        execute("narration", base + ["--so-narracao", "--sem-painel"])
    preserve_qa(episode / "testes/qa-narracao.json")
    execute(
        "speech-qa",
        [
            str(Path(__file__).resolve().parents[2] / ".venv/bin/python"),
            "-m",
            "autoshorts.speech_qa",
            str(episode),
        ],
        allowed=(0, 2),
    )
    speech = json.loads((episode / "testes/qa-narracao.json").read_text())
    if not speech["passed"] and policy_mode == "strict":
        from autoshorts.speech_confirmation import confirm

        failed = [i + 1 for i, r in enumerate(speech["frases"]) if not r["passed"]]
        if not confirm(episode, failed):
            raise RuntimeError("Speech fidelity requires correction")
        speech = json.loads((episode / "testes/qa-narracao.json").read_text())
    speech_policy = gate(episode, speech, policy_mode)
    preserve_qa(episode / "testes/qa-alinhamento.json")
    alignment = write_alignment(episode, speech_policy_mode=policy_mode)
    script = json.loads(script_path.read_text())
    script["voz"]["alinhamento"] = alignment
    backup = episode / "versoes/roteiro-before-alignment.json"
    if not backup.exists():
        write_json(backup, json.loads(script_path.read_text()))
    write_json(script_path, script)
    build_path = episode / "testes/library-build.json"
    build = json.loads(build_path.read_text())
    build["script"] = script
    build["alignment_sha256"] = hashlib.sha256(
        (episode / alignment).read_bytes()
    ).hexdigest()
    write_json(build_path, build)
    execute("review", base + ["--revisar", "--sem-painel"])
    review = (episode / "testes/revisao.txt").read_text()
    if "RESULTADO: APROVADO" not in review:
        raise RuntimeError("Native visual review requires correction")
    timeline = json.loads((episode / "timeline.json").read_text())
    total = timeline["total"]
    if not 100 <= total <= 120:
        raise RuntimeError(f"Natural narration duration outside target: {total:.3f}s")
    execute(
        "render", base + ["--trecho", f"0,{total}", "--sem-painel", "--guardar-audio"]
    )
    video = episode / "testes" / f"trecho-0s-{total}s.mp4"
    if not video.exists():
        raise RuntimeError("Expected full preview absent")
    probe = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_streams",
                "-show_format",
                "-of",
                "json",
                str(video),
            ],
            text=True,
        )
    )
    visual = next(x for x in probe["streams"] if x["codec_type"] == "video")
    checks = {
        "resolution": visual["width"] == 1080 and visual["height"] == 1920,
        "fps": visual["r_frame_rate"] == "30/1",
        "duration": 100 <= float(probe["format"]["duration"]) <= 120,
        "audio": any(x["codec_type"] == "audio" for x in probe["streams"]),
    }
    execute(
        "decode",
        ["ffmpeg", "-v", "error", "-i", str(video), "-f", "null", "-"],
        timeout=600,
    )
    if not all(checks.values()):
        raise RuntimeError("Technical video checks failed")
    write_json(
        episode / "testes/library-video-qa.json",
        {"checks": checks, "passed": True, "probe": probe, "human_approval": False},
    )
    ensure_final_mix(episode, video)
    state.update(
        status="READY_FOR_HUMAN_REVIEW",
        fingerprint=fingerprint(),
        video=str(video),
        duration=total,
        video_sha256=hashlib.sha256(video.read_bytes()).hexdigest(),
        publication=False,
        speech_policy=speech_policy,
    )
    write_json(state_path, state)
    return state


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--machine", type=Path, required=True)
    p.add_argument("--inventory", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--channel", default="motor-aberto")
    p.add_argument("--topic", default="Como funciona o diferencial automotivo")
    p.add_argument("--model", default=MODEL)
    p.add_argument("--episode", type=Path)
    p.add_argument("--detailed-lab", type=Path)
    p.add_argument("--render", action="store_true")
    p.add_argument("--duration", type=int, default=110)
    p.add_argument(
        "--mode", choices=["production", "exploration"], default="exploration"
    )
    a = p.parse_args()
    plan = generate(
        a.out,
        a.machine,
        a.inventory,
        a.channel,
        a.topic,
        a.model,
        target_duration=a.duration,
        mode=a.mode,
    )
    if a.episode:
        if not a.detailed_lab:
            p.error("--detailed-lab required with --episode")
        build_episode(plan, a.episode, a.machine, detailed_lab=a.detailed_lab)
        if a.render:
            try:
                result = run_native(a.episode, a.machine)
            except RuntimeError as error:
                if str(
                    error
                ) != "Speech fidelity requires correction" or a.episode.name.endswith(
                    "-speechfix1"
                ):
                    raise
                import shutil

                plan = repair_speech_plan(plan, a.episode, a.out)
                revised = a.episode.with_name(a.episode.name + "-speechfix1")
                build_episode(plan, revised, a.machine, detailed_lab=a.detailed_lab)
                if not (revised / "narracao").exists():
                    shutil.copytree(a.episode / "narracao", revised / "narracao")
                previous_qa = a.episode / "testes/qa-narracao.json"
                if (
                    previous_qa.exists()
                    and not (revised / "testes/qa-narracao.json").exists()
                ):
                    shutil.copy2(previous_qa, revised / "testes/qa-narracao.json")
                result = run_native(revised, a.machine)
            print(json.dumps(result, ensure_ascii=False))
    print(
        json.dumps(
            {
                "shots": len(plan["shots"]),
                "words": sum(len(x["text"].split()) for x in plan["shots"]),
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()

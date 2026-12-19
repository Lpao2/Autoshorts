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
from autoshorts.library_runtime_policy import STANDARD_LENGTH
from autoshorts.shared_visual_assets import available
from autoshorts.ai_openrouter import (
    DEFAULT_PRIMARY_MAX_TOKENS,
    EMPTY_OUTPUT_FALLBACK,
    UPSTREAM_LIMIT,
    RateLimited,
)

CLIENT_SHA = "d932fb13667738ceb2b4a88f3788ead7427b9a46ed505e673a3e27ade5a43689"
MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free"
FREE_CAPACITY_FALLBACKS = ("nvidia/nemotron-3.5-super-vl:free", "nvidia/nemotron-3.5-lightning:free",
                           "google/gemma-4-31b-it:free")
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
        # Keep the exception's final line within the daily journal's 1,000-character limit.
        raise RuntimeError("Remote AI request failed: " + cp.stderr.strip()[-900:])
    return json.loads(cp.stdout)


def complete(messages, model=MODEL, *, max_tokens=DEFAULT_PRIMARY_MAX_TOKENS):
    if not re.fullmatch(r"[\w./-]+:free", model):
        raise ValueError("Explicit free model required")
    # Independent server releases let an in-flight cycle keep its pinned client.
    code = f"""import sys,json,hashlib,types
from pathlib import Path
expected={CLIENT_SHA!r}
p=Path.home()/'.local/share/autoshorts/openrouter-clients'/(expected+'.py')
if not p.is_file():
    p=Path('/srv/projects/autoshorts/src/autoshorts/ai_openrouter.py')
source=p.read_bytes()
if hashlib.sha256(source).hexdigest()!=expected:
    raise RuntimeError('Client changed')
a=types.ModuleType('autoshorts.ai_openrouter')
exec(compile(source,str(p),'exec'),a.__dict__)
q=json.load(sys.stdin)
r=a.complete_with_capacity_recovery(q['model'],q['fallback_models'],q['messages'],max_tokens=q['max_tokens'])
print(json.dumps(r,ensure_ascii=False))
"""
    result = remote(code, {
        "model": model,
        "fallback_models": FREE_CAPACITY_FALLBACKS,
        "messages": messages,
        "max_tokens": max_tokens,
    })
    requested = result.get("requested_model")
    allowed = {model}
    if result.get("primary_model") == model and result.get("capacity_fallback_reason") in (
        str(RateLimited(UPSTREAM_LIMIT)), EMPTY_OUTPUT_FALLBACK,
    ):
        allowed.update(FREE_CAPACITY_FALLBACKS)
    if (
        requested not in allowed
        or result.get("model") != requested
        or result.get("finish_reason") != "stop"
        or not result.get("cost_confirmed_zero")
        or Decimal(str(result.get("usage", {}).get("cost", "NaN"))) != 0
    ):
        raise ValueError("AI identity, finish or zero cost not confirmed")
    return result


def normalize(raw, *, repair_split_object=False):
    repairs = []
    text = raw.strip()
    if text.startswith("```json") and text.endswith("```"):
        text = text[7:-3].strip()
        repairs.append("removed_json_fence")
    try:
        data = json.loads(text)
    except json.JSONDecodeError as error:
        if not repair_split_object or error.msg != "Extra data" or text[error.pos] != ",":
            raise
        head = json.loads(text[:error.pos])
        tail = json.loads("{" + text[error.pos + 1:])
        if not isinstance(head, dict) or head.keys() & tail.keys():
            raise
        data = head | tail
        repairs.append("rejoined_object_fields")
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
    shot_range=STANDARD_LENGTH.shots,
    word_range=STANDARD_LENGTH.words,
    allow_short_opening=False,
    allow_short_closing=False,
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
    if not isinstance(shots, list) or not shot_range[0] <= len(shots) <= shot_range[1]:
        raise ValueError(f"Expected {shot_range[0]}..{shot_range[1]} shots")
    ids = set()
    words = 0
    for index, shot in enumerate(shots):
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
        speech = shot["text"]
        if not isinstance(speech, str) or len(speech) > 500:
            raise ValueError("Speech invalid")
        word_count = len(speech.split())
        short_question = allow_short_opening and index == 0 and word_count >= 6 and speech.rstrip().endswith("?")
        early_result = index == 1 and shot["action"] == "resultado" and word_count >= 5
        short_closing = allow_short_closing and index == len(shots) - 1 and word_count >= 4
        if len(speech) < 40 and not (short_question or early_result or short_closing):
            raise ValueError("Speech invalid")
        words += word_count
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
    if word_range is not None and not word_range[0] <= words <= word_range[1]:
        raise ValueError(f"Speech word count outside {word_range[0]}..{word_range[1]}: {words}")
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
    """Keep interrupted or uncertain requests on disk for reconciliation."""
    out = Path(out)
    response = out / (role + "-response.json")
    started = out / (role + "-started.json")
    if response.exists():
        return json.loads(response.read_text())
    if started.exists():
        raise RuntimeError("Agent checkpoint needs inspection: " + role)
    max_tokens = DEFAULT_PRIMARY_MAX_TOKENS
    if model == MODEL and role in {"writer", "review"}:
        max_tokens = 100_000
    write_json(out / (role + "-request.json"), messages)
    write_json(started, {"model": model, "max_tokens": max_tokens})
    try:
        result = complete(messages, model, max_tokens=max_tokens)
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
            out, "editor", repair_messages, MODEL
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
        out, "technical-review", review_messages, MODEL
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
        out, "speech-repair", messages, MODEL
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
        validate_native(
            updated, build["native"], demonstration=build.get("demonstration"),
            editorial_format=build.get("editorial_format"), writing_version=build.get("writing_version", 0),
        )
        if build.get("writing_version") == 5:
            from autoshorts.library_creative_v1 import check_discovery_questions

            check_discovery_questions(
                updated["shots"], build.get("demonstration"), assembly_intro=build.get("presentation_version") == 3,
            )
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


def wait_local_tts(timeout=45):
    """Supervisor start is asynchronous; confirm its local endpoint before TTS."""
    import time
    import urllib.request
    deadline=time.monotonic()+timeout
    while time.monotonic()<deadline:
        try:
            with urllib.request.urlopen('http://127.0.0.1:3910/health',timeout=3) as response:
                health=json.load(response)
            if health.get('engine')!='chatterbox' or health.get('backend')!='ptbr-v03':
                raise RuntimeError('Unexpected local TTS identity')
            return health
        except (OSError,ValueError):
            time.sleep(.5)
    raise RuntimeError('Local Chatterbox endpoint did not become available')


def run_native(episode, machine):
    """Resume native TTS/ASR/review/render; publication is deliberately absent."""
    import fcntl
    import os
    import shutil
    import time

    from autoshorts.speech_alignment import write_alignment
    from autoshorts.library_speech_policy import mode, gate
    from autoshorts.library_cover import inspect as inspect_cover

    policy_mode = mode()

    episode = Path(episode).resolve()
    machine = Path(machine).resolve()
    from autoshorts.library_runtime_policy import (
        episode_length, probe_renderer, require_renderer, human_review_preview,
        preview_warnings, requires_local_review, review_previews_enabled,
    )
    allow_review = review_previews_enabled()
    preview = human_review_preview()
    warnings = []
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
            if state.get("cover") and inspect_cover(episode / "capa.png") != state["cover"]:
                raise ValueError("Cover changed after native validation")
            if not requires_local_review(state):
                ensure_final_mix(episode, video)
            return state
    state.update(status="RUNNING", publication=False)
    write_json(state_path, state)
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
                env={
                    **os.environ,
                    "HF_HUB_OFFLINE": "1",
                    "AUTOSHORTS_3D_REVIEW_PREVIEW": "1" if allow_review else "0",
                },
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
        write_json(episode / "testes/hardware-renderer.json", probe_renderer(machine))
        write_json(episode / "testes/tts-readiness.json", wait_local_tts())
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
            if not allow_review:
                raise RuntimeError("Speech fidelity requires correction")
            warnings.append("speech_fidelity_requires_correction")
            policy_mode = "diagnostic"
        speech = json.loads((episode / "testes/qa-narracao.json").read_text())
    speech_policy = gate(episode, speech, policy_mode)
    preserve_qa(episode / "testes/qa-alinhamento.json")
    alignment = write_alignment(episode, speech_policy_mode=policy_mode)
    script = json.loads(script_path.read_text())
    script["voz"]["alinhamento"] = alignment
    build_path = episode / "testes/library-build.json"
    build = json.loads(build_path.read_text())
    if "soundtrack_admission" in build:
        from autoshorts.library_audio import configure_music

        build["soundtrack_admission"] = configure_music(script, machine)
    backup = episode / "versoes/roteiro-before-alignment.json"
    if not backup.exists():
        write_json(backup, json.loads(script_path.read_text()))
    write_json(script_path, script)
    duration_range = episode_length(
        build.get("demonstration"), build.get("editorial_format"), writing_version=build.get("writing_version", 0),
    ).duration
    from autoshorts.delivery_tempo import scaled_duration

    duration_range = scaled_duration(duration_range, episode)
    build["script"] = script
    build["alignment_sha256"] = hashlib.sha256(
        (episode / alignment).read_bytes()
    ).hexdigest()
    write_json(build_path, build)
    execute("review", base + ["--revisar", "--sem-painel"])
    if build.get("soundtrack_admission"):
        # Com a linha do tempo pronta, compõe a trilha do episódio (desligada sem o interruptor).
        from autoshorts.library_audio import compose_episode_music

        composed_script = json.loads(script_path.read_text())
        composed = compose_episode_music(composed_script, episode, machine)
        if composed:
            write_json(script_path, composed_script)
            build["script"] = composed_script
            build["soundtrack_admission"] = composed
            write_json(build_path, build)
    review = (episode / "testes/revisao.txt").read_text()
    timeline = json.loads((episode / "timeline.json").read_text())
    # Review-only timelines do not carry renderer metadata; the native render
    # writes it later. Probe the same browser rather than treating absence as CPU.
    graphics = timeline.get("graphics") or probe_renderer(machine)
    require_renderer(graphics)
    write_json(episode / "testes/hardware-renderer.json", graphics)
    total = timeline["total"]
    from autoshorts.library_demonstration import fixed_assembly_camera_passed
    fixed_assembly_camera = fixed_assembly_camera_passed(episode, build)
    warnings.extend(preview_warnings(review, total, allow_review, duration_range=duration_range,
                                     fixed_assembly_camera=fixed_assembly_camera))
    from autoshorts.library_target_visibility import hidden_targets
    hidden = hidden_targets(episode)
    if hidden and allow_review:
        # A part the camera never shows: the episode waits for a person instead of going out alone.
        warnings.append("alvo_escondido:" + ",".join(hidden))
    preview = preview or bool(warnings)
    # Produce the separate cover before the video becomes available to the desktop.
    execute("cover", base + ["--capa", "--sem-painel", "--guardar-audio"], timeout=180)
    cover = inspect_cover(episode / "capa.png")
    execute(
        "render", base + ["--trecho", f"0,{total}", "--sem-painel", "--guardar-audio"]
        + (["--mesmo-assim"] if preview else [])
    )
    video = episode / "testes" / f"trecho-0s-{total}s.mp4"
    if not video.exists():
        raise RuntimeError("Expected full preview absent")
    if "soundtrack_admission" in build:
        from autoshorts.library_audio import verify_music_mix

        verify_music_mix(episode, build["soundtrack_admission"])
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
        "duration": duration_range[0] <= float(probe["format"]["duration"]) <= duration_range[1],
        "audio": any(x["codec_type"] == "audio" for x in probe["streams"]),
    }
    execute(
        "decode",
        ["ffmpeg", "-v", "error", "-i", str(video), "-f", "null", "-"],
        timeout=600,
    )
    if allow_review and not checks["duration"] and duration_range[0] <= total <= duration_range[1]:
        warnings.append(f"encoded_duration_outside_target:{float(probe['format']['duration']):.3f}s")
        preview = True
    technical = {k: v for k, v in checks.items() if k != "duration" or not preview}
    if not all(technical.values()):
        raise RuntimeError("Technical video checks failed")
    try:
        ensure_final_mix(episode, video)
    except RuntimeError as error:
        warning = {
            "Speech in encoded mix requires correction": "speech_in_mix_requires_correction",
            "Encoded audiovisual checks failed": "encoded_audio_or_picture_requires_correction",
        }.get(str(error))
        if not allow_review or warning is None:
            raise
        warnings.append(warning)
        preview = True
    if inspect_cover(episode / "capa.png") != cover:
        raise ValueError("Cover changed during native render")
    write_json(episode / "testes/library-preview-warnings.json", {
        "preview_only": preview, "warnings": warnings, "human_approval": False,
    })
    write_json(
        episode / "testes/library-video-qa.json",
        {"checks": checks, "passed": all(checks.values()), "technical_passed": True,
         "preview_only": preview, "warnings": warnings, "probe": probe, "human_approval": False,
         "target_duration": list(duration_range)},
    )
    state.update(
        status="READY_FOR_HUMAN_REVIEW",
        fingerprint=fingerprint(),
        video=str(video),
        duration=total,
        video_sha256=hashlib.sha256(video.read_bytes()).hexdigest(),
        publication=False,
        speech_policy=speech_policy,
        preview_only=preview,
        warnings=warnings,
        cover=cover,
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

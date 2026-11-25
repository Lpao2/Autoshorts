"""Optional production rewind contract and measured timeline resolution."""

from __future__ import annotations

import copy
import json
import math
import unicodedata
from pathlib import Path

ASSET = Path(__file__).with_name("assets") / "rewind-director.js"
TYPES = {"educational_replay", "causal_branch"}
GUIDANCE = """Rewind opcional, somente se ensina algo novo. educational_replay retorna
à causa e repete com informação/enquadramento novo; causal_branch volta a checkpoint,
introduz solução e conserva decisões anteriores. Narração/legendas seguem adiante.
Declarar reason, checkpoint completo, at{plano,word,occurrence}, duration<=1.5,
pre_state/post_state, reveal, persist, visible_actions e câmera parada na volta.
Não substituir direção cinematográfica v4 nem gerar rewind em todo episódio.
Contrato e mix precisam ser resolvidos contra a timeline medida antes do render.
Disponível na produção, mas OPCIONAL: omitir rewindDirector quando não agregar didática.
Se usado: script_json.rewindDirector com version:1,
checkpoints:[{id,time,state}],events:[...].
com o contrato acima; cada evento inclui id,type,reason,checkpoint,at,duration,
pre_state,post_state,reveal:[],persist:[],visible_actions:[],camera:{during:'hold'},
audio:{kind:'original_synthetic',gain:0.18},overlay:{desaturate:.72,static:.035,icon:'none'} (preferido); 'rewind' permitido.
Em CENA.montar, após K.preparar: clock=K.rewindDirectorV1.create(window.AS_REWIND),
fx=K.rewindDirectorV1.overlay(K). Em cena(t), s=clock.sample(t); aplicar estado físico
absoluto usando s.sourceTime/s.branch/s.state;
câmera usando s.cameraTime e fx.apply(t,s).
O guia/narração/legendas usam t normal. Não acessar AS_REWIND antes de montar.
Não acumular transformações; conservar soluções anteriores em todo ramo posterior.
Não usar jogo junto; nenhuma volta durante o plano final de convite.
O narrador não anuncia o rewind. Use palavra natural da explicação como
cue; mostre desaturação, retorno visual e depois a peça que corrige o efeito.
Não obrigar rewind em todo vídeo; a causa e a consequência são essenciais."""


def _finite(value):
    return type(value) in (int, float) and math.isfinite(value)


def _word(text):
    return "".join(
        c
        for c in unicodedata.normalize("NFD", text.casefold())
        if c.isalnum() and not unicodedata.combining(c)
    )


def validate(contract):
    if contract is None:
        return None  # Old scripts have no new requirements or behavior.
    if not isinstance(contract, dict) or contract.get("version") != 1:
        raise ValueError("Unsupported rewind contract")
    json.dumps(contract, allow_nan=False)
    checkpoints, events = contract.get("checkpoints"), contract.get("events")
    if (
        not isinstance(checkpoints, list)
        or not isinstance(events, list)
        or not 1 <= len(events) <= 4
    ):
        raise ValueError("Rewind requires checkpoints and 1..4 purposeful events")
    by_id = {}
    for checkpoint in checkpoints:
        if (
            not isinstance(checkpoint, dict)
            or not isinstance(checkpoint.get("id"), str)
            or checkpoint["id"] in by_id
            or not _finite(checkpoint.get("time"))
            or checkpoint["time"] < 0
            or not isinstance(checkpoint.get("state"), dict)
        ):
            raise ValueError("Invalid/duplicate checkpoint")
        by_id[checkpoint["id"]] = checkpoint
    ids, revealed = set(), set()
    for event in events:
        if (
            event.get("type") not in TYPES
            or not isinstance(event.get("id"), str)
            or event["id"] in ids
            or event.get("checkpoint") not in by_id
            or not _finite(event.get("duration"))
            or not 0 < event["duration"] <= 1.5
            or not isinstance(event.get("reason"), str)
            or len(event["reason"].strip()) < 12
        ):
            raise ValueError("Invalid rewind event/type/reason/duration")
        ids.add(event["id"])
        cue = event.get("at", {})
        if (
            not isinstance(cue.get("plano"), str)
            or not isinstance(cue.get("word"), str)
            or not _word(cue["word"])
        ):
            raise ValueError("Rewind needs an exact spoken marker")
        occurrence = cue.get("occurrence", 0)
        if type(occurrence) is not int or occurrence < 0:
            raise ValueError("Invalid speech marker occurrence")
        target = by_id[event["checkpoint"]]["state"]
        if (
            not isinstance(event.get("pre_state"), dict)
            or event.get("post_state") != target
        ):
            raise ValueError("Rewind post_state must equal the checkpoint state")
        persist = event.get("persist", [])
        reveal = event.get("reveal", [])
        if (
            not isinstance(persist, list)
            or not isinstance(reveal, list)
            or any(not isinstance(k, str) for k in persist + reveal)
        ):
            raise ValueError("Invalid persistent/revealed pieces")
        if any(
            k not in revealed
            or target.get(k) is not True
            or event["pre_state"].get(k) is not True
            for k in persist
        ):
            raise ValueError("Checkpoint must preserve earlier solutions")
        if not revealed.issubset(
            {k for k, v in target.items() if v is True}
        ) or not revealed.issubset(
            {k for k, v in event["pre_state"].items() if v is True}
        ):
            raise ValueError("A later checkpoint cannot erase a revealed solution")
        if set(reveal) & revealed:
            raise ValueError("A new branch must introduce a new solution")
        if event["type"] == "causal_branch" and not reveal:
            raise ValueError("A causal branch must introduce a solution")
        if event["type"] == "educational_replay" and reveal:
            raise ValueError(
                "Replay revisits a phenomenon without introducing a solution"
            )
        if (
            not isinstance(event.get("visible_actions"), list)
            or not event["visible_actions"]
            or any(
                not isinstance(a, str) or not a.strip()
                for a in event["visible_actions"]
            )
            or event.get("camera", {}).get("during") != "hold"
        ):
            raise ValueError(
                "Rewind needs visible causal actions and a stable return camera"
            )
        if event.get("audio", {}).get("kind", "none") not in {
            "none",
            "original_synthetic",
        }:
            raise ValueError("Unverified reference audio is not allowed")
        overlay = event.get("overlay", {})
        for key, default, high in (("desaturate", 0.72, 0.85), ("static", 0.035, 0.08)):
            value = overlay.get(key, default)
            if not _finite(value) or not 0 <= value <= high:
                raise ValueError("Invalid restrained rewind overlay")
        if overlay.get("icon", "rewind") not in {"rewind", "none"}:
            raise ValueError("Rewind overlay icon must be rewind or none")
        revealed.update(reveal)
    return copy.deepcopy(contract)


def compile_timeline(contract, timeline, *, content_end=None):
    contract = validate(contract)
    if contract is None:
        return None
    if timeline.get("roteiro", {}).get("jogo"):
        raise ValueError("Do not combine native time effects with editorial rewinds")
    total = timeline["total"]
    if not _finite(total) or total <= 0:
        raise ValueError("Invalid editorial duration")
    limit = total if content_end is None else content_end
    if not _finite(limit) or not 0 < limit <= total:
        raise ValueError("Invalid substantive content boundary")
    checkpoints = {c["id"]: c for c in contract["checkpoints"]}
    compiled, offset, end = [], 0.0, -1.0
    for event in contract["events"]:
        cue = event["at"]
        phrases = [p for p in timeline["frases"] if p["plano"] == cue["plano"]]
        if len(phrases) != 1:
            raise ValueError("Missing/ambiguous speech plan")
        phrase = phrases[0]
        hits = [
            w
            for w in phrase.get("palavras", [])
            if _word(w["texto"]) == _word(cue["word"])
        ]
        if len(hits) <= cue.get("occurrence", 0):
            raise ValueError("Spoken rewind marker was not aligned")
        start = hits[cue.get("occurrence", 0)]["inicio"]
        stop = start + event["duration"]
        target = checkpoints[event["checkpoint"]]["time"]
        if (
            not _finite(start)
            or not phrase["inicio"] <= start < phrase["fim"]
            or start < end
            or stop > limit
            or target >= start - offset
        ):
            raise ValueError("Overlapping, future or out-of-content rewind")
        compiled.append(
            {
                **event,
                "start": start,
                "end": stop,
                "from": start - offset,
                "to": target,
                "checkpoint_state": checkpoints[event["checkpoint"]]["state"],
            }
        )
        offset, end = stop - target, stop
    return dict(
        version=1,
        events=compiled,
        editorial_total=total,
        cue_source="timeline-word-boundaries",
        content_end=limit,
    )


def bundle_scene(scene_source, compiled):
    """Explicit opt-in hook; no global installation or old scene edits."""
    if not compiled:
        return scene_source
    return (
        ASSET.read_text()
        + "\nwindow.AS_REWIND="
        + json.dumps(compiled, ensure_ascii=False)
        + ";\n"
        + scene_source
    )


def install(machine):
    """Official channel extension; inert for episodes without the opt-in contract."""
    target = machine / "canal/pecas/autoshorts-rewind-director-v1.js"
    target.parent.mkdir(parents=True, exist_ok=True)
    data = ASSET.read_bytes()
    if not target.exists() or target.read_bytes() != data:
        partial = target.with_suffix(".part")
        partial.write_bytes(data)
        partial.replace(target)
    return target


def resolve(root):
    """Resolve the actual aligned timeline, excluding the entire final CTA plan."""
    script = json.loads((root / "roteiro.json").read_text())
    if not script.get("rewindDirector"):
        return None
    timeline = json.loads((root / "timeline.json").read_text())
    final = script["frases"][-1]["plano"]
    end = next(p["inicio"] for p in timeline["frases"] if p["plano"] == final)
    compiled = compile_timeline(script["rewindDirector"], timeline, content_end=end)
    from autoshorts.remote_worker import atomic

    atomic(root / "testes/rewind-resolved.json", compiled)
    return compiled

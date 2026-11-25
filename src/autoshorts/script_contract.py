"""Small script contract for registered scenes; never accepts executable code."""

from __future__ import annotations

import re

SLOTS = (
    ("gancho", "Curiosidade sobre o par; etiqueta visual: sentidos opostos."),
    ("dentes", "Dentes transmitem movimento."),
    ("motor", "Motor gira engrenagem azul."),
    ("contato", "Contato dos dentes; sentidos contrários."),
    ("mudanca", "Apresentar mudança do tamanho das engrenagens."),
    ("igual", "Par com igual número de dentes: uma volta para uma volta."),
    ("reducao", "Engrenagem de 12 dentes movimenta uma de 24."),
    ("torque", "Redução: metade da velocidade e aumento de torque."),
    ("conceito", "Alavanca: torque = força × braço; rotação contra resistência."),
    ("carga", "Motor movimenta carga usando redução."),
    ("inversao", "Sistema invertido aumenta velocidade e reduz torque."),
    ("aplicacoes", "Aplicações de pares/redutores; sem novas geometrias."),
    ("conclusao", "Retomar o princípio do movimento transmitido pelos dentes."),
    ("seguir", "Convite curto para seguir o canal."),
)

SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": [
        "schema_version",
        "title",
        "description",
        "tags",
        "cover_text",
        "scenes",
    ],
    "properties": {
        "schema_version": {"type": "integer", "enum": [1]},
        **{k: {"type": "string"} for k in ("title", "description", "cover_text")},
        "tags": {"type": "array", "items": {"type": "string"}, "maxItems": 10},
        "scenes": {
            "type": "array",
            "minItems": 14,
            "maxItems": 14,
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["slot", "caption"],
                "properties": {
                    "slot": {"type": "string", "enum": [x[0] for x in SLOTS]},
                    "caption": {"type": "string"},
                },
            },
        },
    },
}


def validate_script(value, duration=65):
    if not isinstance(value, dict) or set(value) != set(SCHEMA["required"]):
        raise ValueError("Invalid script fields")
    if type(value["schema_version"]) is not int or value["schema_version"] != 1:
        raise ValueError("Unsupported script version")
    for name, limit in [("title", 100), ("description", 3000), ("cover_text", 80)]:
        if (
            not isinstance(value[name], str)
            or not 1 <= len(value[name].strip()) <= limit
        ):
            raise ValueError(f"Invalid {name}")
    tags = value["tags"]
    if (
        not isinstance(tags, list)
        or not 1 <= len(tags) <= 10
        or any(not isinstance(t, str) or not 1 <= len(t.strip()) <= 40 for t in tags)
    ):
        raise ValueError("Invalid tags")
    scenes = value["scenes"]
    if not isinstance(scenes, list) or len(scenes) != len(SLOTS):
        raise ValueError("Expected 14 registered scenes")
    for scene, (slot, _) in zip(scenes, SLOTS, strict=True):
        if (
            not isinstance(scene, dict)
            or set(scene) != {"slot", "caption"}
            or scene["slot"] != slot
        ):
            raise ValueError("Scene order must match registered template")
        if (
            not isinstance(scene["caption"], str)
            or not 5 <= len(scene["caption"].strip()) <= 300
        ):
            raise ValueError("Invalid caption")
    words = sum(len(re.findall(r"\w+", s["caption"])) for s in scenes)
    # Preparation only; actual duration must be measured after TTS.
    if not duration * 1.4 <= words <= duration * 3.6:
        raise ValueError("Script word count outside duration envelope")
    return value


def spoken(text):
    return re.sub(
        r"\btorque\b",
        lambda m: "Tórque" if m[0][0].isupper() else "tórque",
        text,
        flags=re.I,
    )


def handoff(script, request):
    validate_script(script, request["duration_seconds"])
    return {
        "schema_version": 1,
        "kind": "maquina-preguica-script",
        "script_id": request["script_id"],
        "plan_id": request["plan_id"],
        "channel_id": request["channel_id"],
        "youtube_channel_id": request["youtube_channel_id"],
        "recipe": request["recipe"],
        "duration_target_seconds": request["duration_seconds"],
        "metadata": {
            k: script[k] for k in ("title", "description", "tags", "cover_text")
        },
        "voice": request["voice"],
        "scenes": [
            dict(
                slot=s["slot"],
                caption=s["caption"],
                speech=spoken(s["caption"]),
                visual_instruction=SLOTS[i][1],
            )
            for i, s in enumerate(script["scenes"])
        ],
        "requires_audio_timing": True,
        "worker_adapter_ready": False,
    }

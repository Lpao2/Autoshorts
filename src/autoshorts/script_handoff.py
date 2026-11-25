"""Validate script packages and adapt registered scenes without executing payloads."""

from __future__ import annotations

import copy
import json
import re

from autoshorts.channel_production import VoiceSettings
from autoshorts.script_contract import SLOTS, spoken, validate_script


def validate_handoff(package, *, channel_id, youtube_channel_id, recipe):
    keys = {
        "schema_version",
        "kind",
        "script_id",
        "plan_id",
        "channel_id",
        "youtube_channel_id",
        "recipe",
        "duration_target_seconds",
        "metadata",
        "voice",
        "scenes",
        "requires_audio_timing",
        "worker_adapter_ready",
    }
    if not isinstance(package, dict) or set(package) != keys:
        raise ValueError("Invalid script package fields")
    if (
        type(package["schema_version"]) is not int
        or package["schema_version"] != 1
        or package["kind"] != "maquina-preguica-script"
    ):
        raise ValueError("Unsupported script package")
    if (package["channel_id"], package["youtube_channel_id"], package["recipe"]) != (
        channel_id,
        youtube_channel_id,
        recipe,
    ) or recipe != "engrenagens-14":
        raise ValueError("Script destination/recipe mismatch")
    for name in ("script_id", "plan_id"):
        if not isinstance(package[name], str) or not re.fullmatch(
            r"[A-Za-z0-9][A-Za-z0-9_.-]{0,127}", package[name]
        ):
            raise ValueError("Invalid script identity")
    duration = package["duration_target_seconds"]
    if (
        type(duration) is not int
        or not 5 <= duration <= 180
        or package["requires_audio_timing"] is not True
        or type(package["worker_adapter_ready"]) is not bool
    ):
        raise ValueError("Invalid timing contract")
    metadata = package["metadata"]
    if not isinstance(metadata, dict) or set(metadata) != {
        "title",
        "description",
        "tags",
        "cover_text",
    }:
        raise ValueError("Invalid script metadata")
    scenes = package["scenes"]
    if not isinstance(scenes, list) or len(scenes) != 14:
        raise ValueError("Expected fourteen scenes")
    response = {"schema_version": 1, **metadata, "scenes": []}
    for scene, (slot, instruction) in zip(scenes, SLOTS, strict=True):
        if (
            not isinstance(scene, dict)
            or set(scene) != {"slot", "caption", "speech", "visual_instruction"}
            or scene["slot"] != slot
            or scene["visual_instruction"] != instruction
        ):
            raise ValueError("Unregistered scene instructions")
        if not isinstance(scene["caption"], str) or scene["speech"] != spoken(
            scene["caption"]
        ):
            raise ValueError("Speech must preserve caption meaning")
        response["scenes"].append({"slot": slot, "caption": scene["caption"]})
    validate_script(response, duration)
    if not isinstance(package["voice"], dict):
        raise ValueError("Invalid voice")
    try:
        VoiceSettings(**package["voice"])
    except TypeError as exc:
        raise ValueError("Invalid voice fields") from exc
    if len(json.dumps(package, ensure_ascii=False).encode()) > 60000:
        raise ValueError("Script package too large")
    return package


def adapt(package, template, scene_code, metadata, voice):
    """Only replace JSON data in trusted template calls, never generate JavaScript."""
    script = copy.deepcopy(template)
    if len(script["frases"]) != 14 or [p["plano"] for p in script["frases"]] != [
        s for s, _ in SLOTS
    ]:
        raise ValueError("Template slots differ from script contract")
    replacements = {s["slot"]: s["caption"] for s in package["scenes"]}
    seen = []

    def replace_scene(match):
        data = json.loads(match[1])
        slot = data["plano"]
        if slot not in replacements or slot in seen:
            raise ValueError("Unregistered or repeated scene")
        seen.append(slot)
        data["texto"] = replacements[slot]
        # Existing camera/objects/labels remain; keyword timing follows new caption.
        if data.get("palavra", "").casefold() not in data["texto"].casefold():
            data["palavra"] = (
                data["texto"]
                .split()[min(3, len(data["texto"].split()) - 1)]
                .strip(".,!?")
            )
        return (
            "preparar(B,tc,"
            + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
            + ");"
        )

    code = re.sub(r"preparar\(B,tc,(\{[^\n]+\})\);", replace_scene, scene_code)
    if seen != [s for s, _ in SLOTS]:
        raise ValueError("Template code is not a registered fourteen-scene recipe")
    script["titulo"] = package["metadata"]["title"]
    script["capa"] = package["metadata"]["cover_text"]
    script["voz"] = voice
    for phrase, scene in zip(script["frases"], package["scenes"], strict=True):
        for key in (
            "exaggeration",
            "temperature",
            "cfg_weight",
            "seed",
            "preparacaoTexto",
            "voz",
        ):
            phrase.pop(key, None)
        phrase["texto"] = scene["caption"]
    meta = copy.deepcopy(metadata)
    meta.update({k: package["metadata"][k] for k in ("title", "description", "tags")})
    meta.update(privacy_status="private", publish_at=None)
    return script, code, meta


def resolve_voice(package, config, profiles):
    v = package["voice"]
    settings = VoiceSettings(**v)
    aliases = config.get("narrator_aliases", {})
    if settings.engine == "chatterbox":
        narrator = aliases.get(settings.narrator, settings.narrator)
        profile = profiles.get("narradores", {}).get(narrator)
        if not profile or profile.get("motor") != "chatterbox":
            raise ValueError("Narrator is not registered for Chatterbox")
        voice = {
            k: copy.deepcopy(value) for k, value in profile.items() if k != "avaliacao"
        }
        voice.pop("preset", None)
        voice["narrador"] = narrator
        preset = {
            "natural": (0.35, 0.65, 0.5),
            "moderate": (0.55, 0.65, 0.5),
            "expressive": (0.75, 0.65, 0.5),
        }
        ex, temp, cfg = preset.get(
            settings.preset,
            (settings.exaggeration, settings.temperature, settings.cfg_weight),
        )
        voice.update(exaggeration=ex, temperature=temp, cfg_weight=cfg)
    else:
        if settings.narrator not in {"default", "pm_alex", "pm_santa", "pf_dora"}:
            raise ValueError("Kokoro narrator is not registered")
        voice = {"motor": "kokoro", "id": settings.narrator}
    if settings.reference_audio:
        reference = config.get("reference_aliases", {}).get(settings.reference_audio)
        if (
            settings.engine != "chatterbox"
            or not reference
            or not re.fullmatch(r"[\w-]{1,80}", reference)
        ):
            raise ValueError("Vocal reference is not authorized in worker config")
        voice["id"] = reference
        voice["referencia"] = reference
    voice.update(
        motor=settings.engine,
        velocidade=settings.speed,
        acelerar="auto",
        limiteAceleracao=1.05,
        seed=42,
        preparacaoTexto={
            "ativar": True,
            "pronuncias": {"Torque": "Tórque", "torque": "tórque"},
        },
    )
    voice.pop("alinhamento", None)
    voice.pop("fallback", None)
    if settings.fallback == "kokoro":
        if settings.engine != "chatterbox":
            raise ValueError("Fallback requires Chatterbox primary")
        voice["fallback"] = {"motor": "kokoro", "id": "pm_alex", "velocidade": 1}
    return voice

"""Resolve public channel settings, never OAuth secrets, from the central catalog."""

from __future__ import annotations

import argparse
import copy
import json
import re
import shlex
import subprocess
import unicodedata
from pathlib import Path

ENGINEERING = "80ccd65e-05e3-5b4d-b9af-52978a32d1d8"
DEFAULT_PROFILES = Path.home() / ".config/autoshorts/creative-channels.json"


def slug(value):
    value = (
        unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    )
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-")


def catalog(config, state=None):
    from dataclasses import asdict

    rows = []
    for t in config.themes:
        for c in t.channels:
            market = (
                state.theme_market_profile(
                    t.output_subdirectory,
                    "youtube",
                    "BR",
                    c.production_profile.language,
                )
                if state
                else None
            )
            identity = next(
                (
                    i
                    for i in config.google_identities
                    if i.identity_id == c.google_identity_id
                ),
                None,
            )
            binding = state.get_channel_binding(c.channel_id) if state else None
            kit = state.get_approved_brand_kit(c.channel_id) if state else None
            row = dict(
                channel_id=c.channel_id,
                name=c.name,
                youtube_channel_id=c.youtube_channel_id,
                google_identity_id=c.google_identity_id,
                enabled=c.enabled and bool(identity and identity.enabled),
                editorial=asdict(c.editorial_profile),
                visual=asdict(c.visual_profile),
                production=asdict(c.production_profile),
                theme=t.name,
                theme_prompt=t.prompt,
                brand=dict(
                    handle=kit.handle,
                    description=kit.description,
                    visual_direction=kit.visual_direction,
                )
                if kit
                else {},
                category_id=market.youtube_category_id
                if market
                else "28"
                if c.channel_id == ENGINEERING
                else None,
                category_name=market.youtube_category_name
                if market
                else "Science & Technology"
                if c.channel_id == ENGINEERING
                else None,
            )
            if state:
                row["binding_status"] = binding.status if binding else "MISSING"
                row["binding_matches"] = bool(
                    binding
                    and binding.youtube_channel_id == c.youtube_channel_id
                    and binding.google_identity_id == c.google_identity_id
                )
            rows.append(row)
    return rows


def load_catalog(config_path=None):
    if config_path:
        from autoshorts.automation_store import AutomationStore

        return catalog(AutomationStore(config_path).load())
    # Fixed command: selector is matched locally, never interpolated in SSH.
    code = (
        "import json; from autoshorts.automation_store import AutomationStore; "
        "from autoshorts.creative_channels import catalog; "
        "from autoshorts.state_store import StateStore; "
        "s=StateStore('/srv/autoshorts/data/autoshorts.db'); "
        "p='/srv/autoshorts/config/automation.local.json'; "
        "config=AutomationStore(p).load(); "
        "print(json.dumps(catalog(config,s))); s.close()"
    )
    result = subprocess.run(
        [
            "ssh",
            "-o",
            "BatchMode=yes",
            "-o",
            "StrictHostKeyChecking=yes",
            "-o",
            "ConnectTimeout=15",
            "servidor",
            "/srv/projects/autoshorts/.venv/bin/python -c " + shlex.quote(code),
        ],
        capture_output=True,
        text=True,
        check=True,
        timeout=40,
    )
    return json.loads(result.stdout)


def resolve(selector, channels, profiles=None):
    matches = [
        c
        for c in channels
        if selector
        in {c["channel_id"], c["youtube_channel_id"], c["name"], slug(c["name"])}
    ]
    if len(matches) != 1:
        raise ValueError("Canal desconhecido/ambíguo; liste canais e selecione o UUID")
    c = copy.deepcopy(matches[0])
    if not c["enabled"] or not c["youtube_channel_id"] or not c["google_identity_id"]:
        raise ValueError("Canal desativado ou sem vínculo de conta YouTube")
    if c.get("binding_status", "CONNECTED") != "CONNECTED" or not c.get(
        "binding_matches", True
    ):
        raise ValueError("Canal sem credencial conectada ao destino selecionado")
    engineering = c["channel_id"] == ENGINEERING
    from dataclasses import asdict

    from autoshorts.channel_production import VoiceSettings

    voice = c["production"]["voice"]
    narrator = voice["narrator"]
    editorial = dict(
        theme=c["theme"],
        theme_prompt=c["theme_prompt"],
        **c["editorial"],
        description=c["production"]["description"]
        or c.get("brand", {}).get("description", ""),
        editorial_line=c["production"]["editorial_line"],
        audience=c["production"]["audience"],
    )
    if "original-3d" in c["production"].get("recipes", ()):
        if not editorial["editorial_line"].strip():
            raise ValueError("Original 3D requires channel editorial instructions")
        # Shared cut themes can contain religion/AI/comedy instructions. Keep
        # those untouched for other channels, but never send them to 3D authoring.
        editorial.update(
            theme=c["name"],
            theme_prompt="Produção autoral em animação 3D: " + editorial["description"],
            prompt_append="Siga integralmente a linha editorial deste canal 3D.",
            tone="Didático, curioso e natural, em português brasileiro.",
            headline_style="Pergunta concreta sobre o funcionamento do objeto.",
        )
    profile = dict(
        schema_version=1,
        channel_id=c["channel_id"],
        youtube_channel_id=c["youtube_channel_id"],
        google_identity_id=c["google_identity_id"],
        name=c["name"],
        slug=slug(c["name"]),
        editorial=editorial,
        category_id=c["category_id"],
        category_name=c.get("category_name"),
        language=c["production"]["language"],
        duration_seconds=c["production"]["duration_seconds"],
        narrator=narrator
        if narrator != "default"
        else "engenharia-expressiva-aprovada-v1",
        voice={}
        if narrator == "default" and voice == asdict(VoiceSettings())
        else dict(
            motor=voice["engine"],
            exaggeration=voice["exaggeration"],
            temperature=voice["temperature"],
            cfg_weight=voice["cfg_weight"],
            velocidade=voice["speed"],
            fallback=voice["fallback"],
            **(
                {"referencia": Path(voice["reference_audio"]).stem}
                if voice["reference_audio"]
                else {}
            ),
        ),
        color="#2477d4" if engineering else c["visual"]["palette"]["accent"],
        handle=c.get("brand", {}).get("handle")
        or ("@EngenhariaEm3D1" if engineering else c["name"]),
        style="redondo",
        visual_direction=c.get("brand", {}).get("visual_direction", ""),
        music=dict(arquivo="trilha", ganho=0.15),
        logo_data_url=None,
        max_speedup=1.05,
    )
    if profiles:
        if profiles.get("schema_version") != 1 or not isinstance(
            profiles.get("channels"), dict
        ):
            raise ValueError("Invalid creative channel registry schema")
        override = profiles["channels"].get(c["channel_id"], {})
        allowed = {
            "narrator",
            "voice",
            "color",
            "handle",
            "style",
            "visual_direction",
            "music",
            "logo_data_url",
            "max_speedup",
            "category_id",
            "category_name",
        }
        if not isinstance(override, dict) or set(override) - allowed:
            raise ValueError(
                "Unknown channel setting; destination bindings are centrally managed"
            )
        profile.update(copy.deepcopy(override))
    validate(profile)
    return profile


def validate(p):
    if not p.get("category_id"):
        raise ValueError("Canal sem categoria central; configure seu perfil de mercado")
    if (
        not isinstance(p["category_id"], str)
        or not p["category_id"].isdigit()
        or (
            p.get("category_name") is not None
            and (
                not isinstance(p["category_name"], str)
                or not p["category_name"].strip()
            )
        )
    ):
        raise ValueError("Invalid channel video category")
    if p.get("schema_version") != 1 or not re.fullmatch(r"#[a-fA-F0-9]{6}", p["color"]):
        raise ValueError("Invalid channel profile/color")
    if p["style"] not in {"redondo", "tecnico"}:
        raise ValueError("Invalid Machine style")
    if (
        not isinstance(p["max_speedup"], (int, float))
        or not 1 <= p["max_speedup"] <= 1.2
    ):
        raise ValueError("Invalid speedup limit")
    if not isinstance(p["voice"], dict) or p["voice"].get(
        "motor", "chatterbox"
    ) not in {"chatterbox", "kokoro"}:
        raise ValueError("Only local voice engines are allowed")
    allowed_voice = {
        "motor",
        "id",
        "referencia",
        "fallback",
        "velocidade",
        "exaggeration",
        "temperature",
        "cfg_weight",
        "seed",
        "preparacaoTexto",
    }
    if set(p["voice"]) - allowed_voice:
        raise ValueError("Unknown advanced voice setting")
    from autoshorts.channel_production import VoiceSettings

    v = p["voice"]
    VoiceSettings(
        narrator=p["narrator"],
        engine=v.get("motor", "chatterbox"),
        speed=v.get("velocidade", 1),
        exaggeration=v.get("exaggeration", 0.5),
        temperature=v.get("temperature", 0.8),
        cfg_weight=v.get("cfg_weight", 0.5),
        fallback=v.get("fallback", "none"),
    )
    for key in ("id", "referencia"):
        if key in v and not re.fullmatch(r"[A-Za-z0-9_-]+", v[key]):
            raise ValueError("Voice reference must be a registered local alias")
    if p["voice"].get("fallback", "none") not in {"none", "kokoro"}:
        raise ValueError("Only local fallback is allowed")
    if (
        not re.fullmatch(r"[A-Za-z0-9_-]+", p["music"].get("arquivo", ""))
        or not 0 <= p["music"].get("ganho", -1) <= 0.3
    ):
        raise ValueError("Invalid music")
    for key in ("name", "handle", "narrator", "visual_direction"):
        if not isinstance(p[key], str) or (
            key != "visual_direction" and not p[key].strip()
        ):
            raise ValueError("Invalid " + key)
    logo = p["logo_data_url"]
    if logo is not None and (
        not isinstance(logo, str)
        or len(logo) > 3_000_000
        or not re.fullmatch(r"data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+", logo)
    ):
        raise ValueError("Logo must be an embedded PNG/JPEG")


def load(selector, *, config_path=None, profiles_path=None):
    path = profiles_path or DEFAULT_PROFILES
    profiles = json.loads(path.read_text()) if path.exists() else None
    return resolve(selector, load_catalog(config_path), profiles)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path)
    args = parser.parse_args(argv)
    print(
        json.dumps(
            [
                dict(
                    id=c["channel_id"],
                    canal=slug(c["name"]),
                    name=c["name"],
                    youtube=c["youtube_channel_id"],
                    conta=c["google_identity_id"],
                    enabled=c["enabled"],
                )
                for c in load_catalog(args.config)
            ],
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()

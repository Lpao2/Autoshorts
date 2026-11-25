#!/usr/bin/env python3
"""Connect approved 3D profiles to production; default is read-only planning."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import subprocess
import time
from pathlib import Path

from autoshorts.automation_store import default_automation_config_path
from autoshorts.branding_identity_sync import atomic_bytes
from autoshorts.branding_package import validate_package
from autoshorts.creative.remote.common import file_lock
from autoshorts.creative_channels import (
    DEFAULT_PROFILES,
    ENGINEERING,
    load_catalog,
    resolve,
    validate,
)
from autoshorts.creative_episode import production_voice
from autoshorts.production_profile_setup import (
    apply_profiles,
    logo_accent,
    worker_profile,
)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--report-dir", required=True, type=Path)
    p.add_argument("--apply", action="store_true")
    args = p.parse_args()
    root = Path(__file__).resolve().parents[1]
    out = args.report_dir
    out.mkdir(parents=True, exist_ok=True, mode=0o700)
    out.chmod(0o700)
    base = root / "branding/maquina-preguica-3d"
    package = base / "canais-consolidados"
    validated = validate_package(package)
    if not validated["valid"]:
        raise ValueError("Consolidated asset package failed validation")
    canonical = json.loads(
        (base / "preparacao-local/perfis-editoriais-propostos.json").read_text()
    )["canais"]
    rows = load_catalog()
    registry = json.loads(DEFAULT_PROFILES.read_text())
    targets_path = out / "targets.json"
    if targets_path.exists():
        selected = set(json.loads(targets_path.read_text()))
    else:
        selected = {
            c["uuid"]
            for c in canonical
            if next(r for r in rows if r["channel_id"] == c["uuid"])["production"][
                "editorial_line"
            ]
            != c["perfil_editorial"]["instrucao_roteiro"]
        }
        targets_path.write_text(json.dumps(sorted(selected), indent=2))
    if not selected <= {c["uuid"] for c in canonical}:
        raise ValueError("Unknown target UUID")
    engineering = resolve(ENGINEERING, rows, registry)
    approved_voice = production_voice(
        Path.home() / "Desktop/maquina-preguica-3d", engineering
    )
    approved_voice.pop("acelerar", None)
    approved_voice.pop("limiteAceleracao", None)
    source_voice = next(r for r in rows if r["channel_id"] == ENGINEERING)[
        "production"
    ]["voice"]
    original_registry = DEFAULT_PROFILES.read_bytes()
    new_registry = copy.deepcopy(registry)
    records = []
    for spec in canonical:
        current = next(r for r in rows if r["channel_id"] == spec["uuid"])
        if (
            current["youtube_channel_id"] != spec["youtube_id"]
            or current["google_identity_id"] != spec["conta_oauth"]
        ):
            raise ValueError("Canonical binding mismatch")
        new = spec["uuid"] in selected
        production = copy.deepcopy(current["production"])
        if production["enabled"]:
            raise ValueError("Automatic production unexpectedly active")
        logo = package / spec["logo"]
        banner = package / spec["banner"]
        accent = (
            logo_accent(logo, current["visual"]["palette"]["accent"])
            if new
            else current["visual"]["palette"]["accent"]
        )
        visual = (
            f"Animação 3D educativa para {spec['canal_novo']}, sobre {spec['nicho']}. "
            f"Mostrar objetos reais deste nicho: {spec['objetos_recomendados']}. "
            "Usar cenários prontos adequados ao objeto, iluminação clara, "
            "materiais legíveis, "
            "câmeras variadas e apresentador com ações coerentes. "
            "Priorizar cortes internos, "
            "movimento e explicação visual; evitar montagens genéricas sem mecanismo. "
            "Usar a logo aprovada; manter legenda e rótulos nas áreas seguras."
        )
        if new:
            production.update(
                enabled=False,
                description=spec["descricao_proposta"],
                editorial_line=spec["perfil_editorial"]["instrucao_roteiro"],
                audience="Público brasileiro interessado em " + spec["nicho"],
                language="pt-BR",
                recipes=["original-3d"],
                review_policy="human",
                voice=copy.deepcopy(source_voice),
            )
        else:
            visual = current["brand"]["visual_direction"]
        record = dict(
            channel_id=spec["uuid"],
            youtube_id=spec["youtube_id"],
            account=spec["conta_oauth"],
            name=spec["canal_novo"],
            slug=spec["slug"],
            new_profile=new,
            production=production,
            editorial=dict(
                prompt_append=(
                    "Explique o funcionamento com demonstrações 3D "
                    "específicas deste nicho."
                ),
                tone="Didático, curioso e natural.",
                headline_style="Pergunta concreta sobre funcionamento.",
            ),
            accent=accent,
            visual_direction=visual,
            logo_path=str(logo.resolve()),
            logo_sha256=hashlib.sha256(logo.read_bytes()).hexdigest(),
            banner_path=str(banner.resolve()),
            banner_sha256=hashlib.sha256(banner.read_bytes()).hexdigest(),
            category_id="20" if spec["slug"] == "tropa-pixel" else "27",
            category_name="Gaming" if spec["slug"] == "tropa-pixel" else "Education",
        )
        records.append(record)
        existing = new_registry["channels"].get(spec["uuid"], {})
        new_registry["channels"][spec["uuid"]] = worker_profile(
            existing, record, approved_voice
        )
        staged = copy.deepcopy(current)
        staged["production"] = production
        if new:
            staged["editorial"] = record["editorial"]
            staged["visual"]["palette"]["accent"] = accent
        resolved = resolve(spec["uuid"], [staged], new_registry)
        validate(resolved)
    (out / "records.json").write_text(json.dumps(records, ensure_ascii=False, indent=2))
    remote_records = [r for r in records if r["new_profile"]]
    stamp = str(time.time_ns())
    backup_remote = "/srv/autoshorts/config/backups/production-profiles-" + stamp
    backup_local = out / ("local-backup-" + stamp)

    def remote(apply):
        request = dict(
            config_path="/srv/autoshorts/config/automation.local.json",
            db_path="/srv/autoshorts/data/autoshorts.db",
            records=remote_records,
            backup_root=backup_remote,
            apply=apply,
        )
        code = (
            "from autoshorts.production_profile_setup import apply_profiles\n"
            "import json\nprint(json.dumps(apply_profiles(**json.loads("
            + repr(json.dumps(request))
            + "))))"
        )
        result = subprocess.run(
            [
                "ssh",
                "-o",
                "BatchMode=yes",
                "-o",
                "StrictHostKeyChecking=yes",
                "servidor",
                "/srv/projects/autoshorts/.venv/bin/python -",
            ],
            input=code,
            text=True,
            capture_output=True,
            timeout=120,
        )
        if result.returncode:
            raise RuntimeError(result.stderr[-2000:])
        return json.loads(result.stdout)

    with (
        file_lock(out / ".setup.lock"),
        file_lock(DEFAULT_PROFILES.with_suffix(".lock")),
    ):
        worker_changed = new_registry != registry
        plan = dict(
            central=remote(False),
            local=apply_profiles(
                default_automation_config_path(root),
                root / "data/autoshorts.db",
                records,
                backup_local,
                allow_missing_kits=True,
            ),
            worker_changed=worker_changed,
            selected_new_profiles=len(selected),
        )
        atomic_bytes(
            out / "plan.json", json.dumps(plan, ensure_ascii=False, indent=2).encode()
        )
        if not args.apply:
            print(json.dumps(plan, ensure_ascii=False))
            return
        results = dict(central=remote(True))
        atomic_bytes(
            out / "result.json",
            json.dumps(results, ensure_ascii=False, indent=2).encode(),
        )
        results["local"] = apply_profiles(
            default_automation_config_path(root),
            root / "data/autoshorts.db",
            records,
            backup_local,
            allow_missing_kits=True,
            apply=True,
        )
        if worker_changed:
            if DEFAULT_PROFILES.read_bytes() != original_registry:
                raise RuntimeError("Concurrent worker registry edit")
            backup_local.mkdir(parents=True, exist_ok=True, mode=0o700)
            atomic_bytes(
                backup_local / "worker-registry-before.json", original_registry
            )
            atomic_bytes(
                DEFAULT_PROFILES,
                (
                    json.dumps(new_registry, ensure_ascii=False, indent=2) + "\n"
                ).encode(),
            )
        results.update(
            worker_changed=worker_changed, selected_new_profiles=len(selected)
        )
        atomic_bytes(
            out / "result.json",
            json.dumps(results, ensure_ascii=False, indent=2).encode(),
        )
        print(json.dumps(results, ensure_ascii=False))


if __name__ == "__main__":
    main()

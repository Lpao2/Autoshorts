from __future__ import annotations

import json
import os
import re
from pathlib import Path

from autoshorts.multiplatform.media import checksum
from autoshorts.multiplatform.models import BrandingProfile, Platform
from autoshorts.multiplatform.publishers import OFFICIAL_URLS, uploader_url
from autoshorts.multiplatform.repository import Repository, safe_json
from autoshorts.multiplatform.schema import now, stable_id


def branding(repo: Repository, brand_id: str, platform: str) -> BrandingProfile:
    Platform(platform)
    brand = repo.get("brands", brand_id)
    snapshot = json.loads(brand["snapshot_json"])
    plan = repo.state.connection.execute(
        "SELECT description,preferred_handle FROM planned_channel_brands "
        "WHERE brand_plan_id=?",
        (brand_id,),
    ).fetchone()
    username = (
        plan["preferred_handle"].lstrip("@")
        if plan
        else re.sub(r"[^\w.]", "", brand["name"])
    )
    limit = {"instagram": 30, "tiktok": 24, "kwai": 30, "bilibili": 16, "youtube": 30}[
        platform
    ]
    username = username[:limit]
    bio = plan["description"] if plan else brand["name"]
    bio = bio[
        : {
            "instagram": 150,
            "tiktok": 80,
            "kwai": 100,
            "bilibili": 70,
            "youtube": 1000,
        }[platform]
    ]
    pending = [
        "Confirmar disponibilidade do username na plataforma oficial.",
        "Cadastrar manualmente e concluir desafios de segurança.",
        "Aplicar avatar e bio; confirmar os campos suportados na plataforma.",
    ]
    assets = snapshot.get("assets", {})
    if "logo" in assets:
        assets = {**assets, "avatar": assets["logo"]}
    else:
        pending.append(
            "Logo/avatar ausente: importar asset aprovado na biblioteca existente."
        )
    conflicts = [
        a
        for a in repo.rows("accounts")
        if a["platform"] == platform
        and a["brand_id"] != brand_id
        and a["username"].lstrip("@").casefold() == username.casefold()
    ]
    if conflicts:
        pending.append("Conflito local de username: escolher outro antes de cadastrar.")
    return BrandingProfile(
        brand_id, brand["name"], username, bio, assets, tuple(pending)
    )


def start_onboarding(repo: Repository, brand_id: str, platform: str) -> dict:
    profile = branding(repo, brand_id, platform)
    identifier = stable_id("onboarding", f"{brand_id}:{platform}")
    from dataclasses import asdict

    data = asdict(profile)
    with repo.db:
        repo.db.execute(
            "INSERT OR IGNORE INTO mp_onboarding VALUES(?,?,?,?,?,?)",
            (identifier, brand_id, platform, "NEEDS_ACTION", safe_json(data), now()),
        )
        repo.audit(
            "ONBOARDING_STARTED",
            identifier,
            {"platform": platform, "brand_id": brand_id},
        )
    if repo.db.execute(
        "SELECT 1 FROM sqlite_master WHERE name='mp_brand_emails'"
    ).fetchone():
        from .cloudflare_email import EmailRouting

        row = next(x for x in EmailRouting(repo).rows() if x["brand_id"] == brand_id)
        data["email_routing"] = {
            "email": row["email"],
            "group": row["identity_ref"],
            "status": row["state"],
        }
    return {"id": identifier, "profile": data, "official_url": OFFICIAL_URLS[platform]}


def complete_step(repo: Repository, session_id: str, step: str, *, confirmed: bool):
    if step not in {"CREATED", "BRANDED", "READY", "MANUAL_ONLY"} or not confirmed:
        raise ValueError("Explicit completion of a supported onboarding step required.")
    session = repo.get("onboarding", session_id)
    data = json.loads(session["data_json"])
    data.setdefault("completed_steps", [])
    if step not in data["completed_steps"]:
        data["completed_steps"].append(step)
    if step == "READY":
        account = next(
            (
                a
                for a in repo.rows("accounts")
                if a["brand_id"] == session["brand_id"]
                and a["platform"] == session["platform"]
                and a["enabled"]
            ),
            None,
        )
        if not account or account["connection_status"] != "AUTHORIZED":
            raise ValueError(
                "READY requires verified authorization, not just registration."
            )
    with repo.db:
        repo.db.execute(
            "UPDATE mp_onboarding SET stage=?,data_json=?,updated_at=? WHERE id=?",
            (step, safe_json(data), now(), session_id),
        )
        repo.audit("ONBOARDING_STEP", session_id, {"step": step})


def link_file(source: Path, target: Path):
    if target.exists() or target.is_symlink():
        raise ValueError(
            "Export target already exists; original files will not be overwritten."
        )
    try:
        os.link(source, target)
    except OSError:
        target.symlink_to(source.resolve(strict=True))


def export_branding(
    repo: Repository, brand_id: str, platform: str, destination: Path
) -> Path:
    profile = branding(repo, brand_id, platform)
    target = destination / stable_id("setup", f"{brand_id}:{platform}")
    target.mkdir(parents=True, exist_ok=False)
    exported = {}
    for kind, filename in profile.assets.items():
        path = Path(filename)
        if not path.is_file():
            continue
        output = target / f"{kind}{path.suffix}"
        link_file(path, output)
        exported[kind] = {"file": output.name, "sha256": checksum(path)}
    payload = {
        "brand_id": brand_id,
        "name": profile.name,
        "username": profile.username,
        "bio": profile.bio,
        "platform": platform,
        "assets": exported,
        "official_url": OFFICIAL_URLS[platform],
        "pending_actions": profile.pending_actions,
        "username_availability": "UNVERIFIED",
    }
    (target / "setup.json").write_text(safe_json(payload), encoding="utf-8")
    with repo.db:
        repo.audit("BRANDING_EXPORTED", brand_id, {"platform": platform})
    return target


def export_publication(repo: Repository, job_id: str, destination: Path) -> Path:
    job = repo.get("jobs", job_id)
    if job["owner"] or job["state"] in {
        "BLOCKED",
        "UNKNOWN_REMOTE_STATE",
        "PUBLISHED",
        "PROCESSING",
        "CANCELLED",
    }:
        raise ValueError(
            "Resolve blocked, active or uncertain jobs before manual export."
        )
    account = repo.get("accounts", job["account_id"])
    asset = repo.get("assets", job["asset_id"])
    brand = repo.get("brands", asset["brand_id"])
    source = Path(asset["master_path"])
    if (
        account["brand_id"] != asset["brand_id"]
        or checksum(source) != asset["checksum"]
    ):
        raise ValueError("Master ownership or checksum mismatch.")
    target = destination / job_id
    target.mkdir(parents=True, exist_ok=False)
    link_file(source, target / "master.mp4")
    metadata = json.loads(job["metadata_json"])
    clean = {
        k: v
        for k, v in metadata.items()
        if k
        in {"title", "caption", "description", "hashtags", "tags", "privacy_status"}
    }
    payload = {
        "job_id": job_id,
        "brand_id": brand["id"],
        "brand_name": brand["name"],
        "platform": account["platform"],
        "username": account["username"],
        "profile_url": account["profile_url"],
        "checksum": asset["checksum"],
        "metadata": clean,
        "uploader_url": uploader_url(account["platform"], account["profile_url"]),
        "checklist": [
            "Confirmar conta/marca, direitos, música e branding.",
            "Revisar vídeo, caption, capa e privacidade no uploader oficial.",
            "Publicar manualmente e registrar ID/URL no AutoShorts.",
        ],
    }
    (target / "publication.json").write_text(safe_json(payload), encoding="utf-8")
    (target / "caption.txt").write_text(
        str(clean.get("caption") or clean.get("description") or clean.get("title", "")),
        encoding="utf-8",
    )
    repo.checkpoint(job_id, state="MANUAL_ACTION_REQUIRED")
    return target


def branding_batch(
    repo: Repository, platform: str, group_id: str, destination: Path
) -> dict:
    rollout = repo.rollout(platform)
    if rollout["stage"] != 4 or not rollout["allow_bulk_onboarding"]:
        raise ValueError("Bulk branding requires explicit phase 4 approval.")
    rows = []
    for brand in repo.rows("brands"):
        if brand["group_id"] != group_id or not brand["enabled"]:
            continue
        if len(rows) >= 15:
            break
        try:
            output = export_branding(repo, brand["id"], platform, destination)
            profile = branding(repo, brand["id"], platform)
            valid = bool(
                profile.assets.get("logo") and Path(profile.assets["logo"]).is_file()
            )
            rows.append(
                {
                    "brand_id": brand["id"],
                    "state": "PREPARED" if valid else "NEEDS_ASSET",
                    "path": str(output),
                }
            )
        except (OSError, ValueError):
            rows.append({"brand_id": brand["id"], "state": "NEEDS_ACTION"})
    return {"platform": platform, "group_id": group_id, "results": rows}

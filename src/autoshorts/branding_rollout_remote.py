"""Journaled server-side application of one explicitly selected branding bundle."""

from __future__ import annotations

import hashlib
import json
import shutil
import sqlite3
import time
from dataclasses import replace
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

from autoshorts.automation_config import automation_config_from_dict
from autoshorts.automation_store import AutomationStore
from autoshorts.brand_assets import (
    BrandAssetStatus,
    BrandAssetType,
    GeneratedBrandAsset,
)
from autoshorts.creative.remote.common import file_lock
from autoshorts.remote_worker import atomic
from autoshorts.youtube_branding import YouTubeBrandingService, observe_branding


def checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_receipt(path, receipt):
    """Keep every previous receipt; atomic replacement is not history deletion."""
    path = Path(path)
    if path.exists():
        history = path.parent / "receipt-history"
        history.mkdir(exist_ok=True, mode=0o700)
        old = path.read_bytes()
        archived = history / (
            str(time.time_ns()) + "-" + hashlib.sha256(old).hexdigest()[:12] + ".json"
        )
        archived.write_bytes(old)
        archived.chmod(0o600)
    atomic(path, receipt)


def inspect_bundle(base, job):
    base = Path(base)
    job_id = job["job_id"]
    import re

    if not re.fullmatch(r"branding-[a-f0-9]{24}", job_id):
        raise ValueError("Invalid job ID")
    if set(job["files"]) != {"logo.png", "banner.png", "profile.json"}:
        raise ValueError("Invalid bundle roles")
    rows = {}
    for role, path in (
        ("target", base / job_id),
        ("stage", base / ("." + job_id + ".part")),
    ):
        files = {
            name: dict(
                exists=(path / name).is_file(),
                sha256=checksum(path / name) if (path / name).is_file() else None,
            )
            for name in (*job["files"], "job.json")
        }
        try:
            semantic = (path / "job.json").is_file() and json.loads(
                (path / "job.json").read_text()
            ) == job
        except (ValueError, OSError):
            semantic = False
        valid = semantic and all(
            files[n]["sha256"] == digest for n, digest in job["files"].items()
        )
        rows[role] = dict(
            path=str(path),
            exists=path.exists(),
            files=files,
            job_matches=semantic,
            valid=valid,
            receipt_exists=(path / "receipt.json").is_file(),
        )
    return rows


def protected_state(state, channel_id):
    result = {}
    for table, column in [
        ("publications", "publishing_channel_id"),
        ("publication_jobs", "publishing_channel_id"),
        ("scheduler_channel_settings", "publishing_channel_id"),
    ]:
        result[table] = [
            dict(r)
            for r in state.connection.execute(
                "SELECT * FROM " + table + " WHERE " + column + "=?", (channel_id,)
            )
        ]
    return result


def apply(
    bundle,
    config_path,
    state,
    credentials,
    *,
    service_factory=YouTubeBrandingService,
    download=True,
):
    bundle = Path(bundle).resolve(strict=True)
    job = json.loads((bundle / "job.json").read_text())
    for name, digest in job["files"].items():
        if (
            name not in {"logo.png", "banner.png", "profile.json"}
            or checksum(bundle / name) != digest
        ):
            raise ValueError("Bundle hash mismatch")
    profile = json.loads((bundle / "profile.json").read_text())
    if (
        profile["youtube_id"] != job["youtube_id"]
        or profile["uuid"] != job["channel_id"]
    ):
        raise ValueError("Profile target mismatch")
    config_path = Path(config_path)
    with file_lock(bundle.parent / ".branding-write.lock"):
        store = AutomationStore(config_path)
        config = store.load()
        channel = next(
            c
            for t in config.themes
            for c in t.channels
            if c.channel_id == job["channel_id"]
        )
        if (
            channel.youtube_channel_id != job["youtube_id"]
            or channel.google_identity_id != profile["conta_oauth"]
        ):
            raise ValueError("Current target mapping changed")
        if channel.enabled or not state.scheduler_channel_paused(channel.channel_id):
            raise ValueError("Branding rollout requires channel disabled and paused")
        kit = state.get_approved_brand_kit(channel.channel_id)
        if kit is None or not kit.source_plan_id:
            raise ValueError("Approved source BrandKit missing")
        if any(
            c.channel_id != channel.channel_id and c.brand_plan_id == kit.source_plan_id
            for t in config.themes
            for c in t.channels
        ):
            raise ValueError("BrandPlan is shared with another channel")
        service = service_factory(
            config, state, credentials, allow_paused_branding=True
        )
        credential = service.connection_service.load_verified_credentials(
            channel.channel_id
        )
        remote = service.backend.get_channel(credential)
        if remote.get("id") != job["youtube_id"]:
            raise ValueError("Actual OAuth channel mismatch")
        receipt_path = bundle / "receipt.json"
        receipt = (
            json.loads(receipt_path.read_text())
            if receipt_path.exists()
            else dict(
                schema_version=1,
                job_id=job["job_id"],
                youtube_id=job["youtube_id"],
                channel_id=channel.channel_id,
                stage="PREPARED",
            )
        )
        if receipt["job_id"] != job["job_id"]:
            raise ValueError("Immutable rollout differs")
        before_protected = protected_state(state, channel.channel_id)
        if not (bundle / "backup/complete.json").exists():
            backup = bundle / "backup"
            backup.mkdir(parents=True, exist_ok=True, mode=0o700)
            shutil.copy2(config_path, backup / "automation.json")
            with sqlite3.connect(backup / "state.db") as dest:
                state.connection.backup(dest)
            atomic(
                backup / "before.json",
                dict(
                    remote=remote,
                    protected=before_protected,
                    config_sha256=checksum(config_path),
                ),
            )
            for asset in state.brand_assets(kit.source_plan_id):
                if (
                    asset.status == BrandAssetStatus.APPROVED
                    and asset.file_path.is_file()
                ):
                    shutil.copy2(
                        asset.file_path,
                        backup
                        / f"old-{asset.asset_type.value}-v{asset.version}{asset.file_path.suffix}",  # noqa: E501
                    )
            if download:
                urls = [
                    (
                        "profile",
                        remote.get("snippet", {})
                        .get("thumbnails", {})
                        .get("high", {})
                        .get("url"),
                    ),
                    (
                        "banner",
                        remote.get("brandingSettings", {})
                        .get("image", {})
                        .get("bannerExternalUrl"),
                    ),
                ]
                for role, url in urls:
                    if not url:
                        continue
                    host = urlsplit(url).hostname or ""
                    if urlsplit(url).scheme != "https" or not any(
                        host == h or host.endswith("." + h)
                        for h in ("googleusercontent.com", "ggpht.com", "ytimg.com")
                    ):
                        raise ValueError("Unexpected old image host")
                    with urlopen(url, timeout=30) as response:
                        payload = response.read(16_000_001)
                    if len(payload) > 16_000_000:
                        raise ValueError("Old image exceeds backup limit")
                    (backup / f"old-{role}-remote.bin").write_bytes(payload)
            atomic(backup / "complete.json", dict(complete=True))
        if receipt.get("banner_url") or receipt["stage"] in {
            "UPLOAD_STARTED",
            "NEEDS_RECONCILIATION",
        }:
            assessment = observe_branding(
                service.backend,
                credential,
                job["youtube_id"],
                profile["descricao_proposta"],
                receipt.get("banner_url", ""),
            )
            receipt["last_observation"] = assessment
            if assessment["passed"]:
                remote = assessment["remote"]
                if receipt["stage"] not in {
                    "INTERNAL_CONFIGURED",
                    "WAITING_STUDIO",
                    "COMPLETE",
                }:
                    receipt["stage"] = "API_VERIFIED"
                receipt["api_verified"] = True
                save_receipt(receipt_path, receipt)
            elif not receipt.get("banner_url"):
                receipt.update(
                    stage="NEEDS_RECONCILIATION",
                    api_verified=False,
                    next_safe_action="INSPECT_UNKNOWN_BANNER_UPLOAD",
                )
                save_receipt(receipt_path, receipt)
                raise RuntimeError(
                    "Banner upload outcome uncertain; no automatic reupload"
                )
            elif assessment.get("read_uncertain"):
                receipt.update(
                    stage="NEEDS_RECONCILIATION",
                    api_verified=False,
                    next_safe_action="READ_RECONCILIATION",
                )
                save_receipt(receipt_path, receipt)
                raise RuntimeError("Remote read unavailable; no repeat update")
            else:
                receipt.update(stage="BANNER_UPLOADED", api_verified=False)
                save_receipt(receipt_path, receipt)
        if receipt["stage"] not in {
            "ASSETS_REGISTERED",
            "NEEDS_RECONCILIATION",
            "BANNER_UPLOADED",
            "UPDATE_STARTED",
            "API_VERIFIED",
            "INTERNAL_CONFIGURED",
            "WAITING_STUDIO",
            "COMPLETE",
        }:
            versions = {}
            for role, kind, size in [
                ("logo", BrandAssetType.LOGO, (1024, 1024)),
                ("banner", BrandAssetType.BANNER, (2560, 1440)),
            ]:
                existing = state.brand_assets(kit.source_plan_id)
                matching = [
                    a
                    for a in existing
                    if a.asset_type == kind
                    and a.checksum == job["files"][role + ".png"]
                ]
                if matching:
                    asset = max(matching, key=lambda a: a.version)
                else:
                    version = (
                        max(
                            (a.version for a in existing if a.asset_type == kind),
                            default=0,
                        )
                        + 1
                    )
                    path = bundle / (role + ".png")
                    asset = GeneratedBrandAsset(
                        kit.source_plan_id,
                        kind,
                        path,
                        "consolidated-import",
                        "existing-png",
                        "Existing user-approved consolidated asset",
                        *size,
                        path.stat().st_size,
                        checksum(path),
                        BrandAssetStatus.VALIDATED,
                        datetime.now(UTC).isoformat(),
                        version=version,
                        source_package=job["source_package_sha256"],
                        source_file=role + ".png",
                        source_checksum=checksum(path),
                    )
                    state.save_brand_asset(asset)
                state.set_brand_asset_status(
                    kit.source_plan_id, kind, asset.version, BrandAssetStatus.APPROVED
                )
                versions[role] = asset.version
            receipt.update(stage="ASSETS_REGISTERED", asset_versions=versions)
            save_receipt(receipt_path, receipt)

        def checkpoint(stage, values):
            receipt.update(stage=stage, **values)
            save_receipt(receipt_path, receipt)

        if receipt["stage"] not in {
            "API_VERIFIED",
            "INTERNAL_CONFIGURED",
            "WAITING_STUDIO",
            "COMPLETE",
        }:
            result = service.apply_banner_and_description(
                channel.channel_id,
                profile["descricao_proposta"],
                banner_url=receipt.get("banner_url"),
                checkpoint=checkpoint,
            )
            remote = result.remote
            checkpoint("API_VERIFIED", dict(remote=remote))
        if receipt["stage"] not in {
            "INTERNAL_CONFIGURED",
            "WAITING_STUDIO",
            "COMPLETE",
        }:
            new_kit = replace(
                kit,
                public_name=profile["canal_novo"],
                description=profile["descricao_proposta"],
                handle=remote["snippet"].get("customUrl", kit.handle).lower(),
                visual_direction=profile.get("nicho", profile["canal_novo"])
                + " em animação 3D; usar os PNGs consolidados aprovados.",
            )
            current_kit = state.get_approved_brand_kit(channel.channel_id)
            if (current_kit.public_name, current_kit.description) != (
                new_kit.public_name,
                new_kit.description,
            ):
                state.approve_brand_kit(new_kit)
            data = json.loads(config_path.read_text())
            for theme in data["themes"]:
                for c in theme.get("channels", []):
                    if c["channel_id"] != channel.channel_id:
                        continue
                    c["name"] = profile["canal_novo"]
                    c["youtube_channel_title"] = remote["snippet"]["title"]
                    from autoshorts.channel_production import production_to_dict

                    production = production_to_dict(channel.production_profile)
                    production.update(
                        enabled=False,
                        description=profile["descricao_proposta"],
                        editorial_line=profile["perfil_editorial"]["instrucao_roteiro"],
                        audience="Público brasileiro interessado em "
                        + profile.get("nicho", profile["canal_novo"]),
                        recipes=["original-3d"],
                        review_policy="human",
                    )
                    c["production_profile"] = production
            automation_config_from_dict(data)
            atomic(config_path, data)
            checkpoint("INTERNAL_CONFIGURED", {})
        after = protected_state(state, channel.channel_id)
        if after != before_protected:
            raise RuntimeError(
                "Publication/scheduler state changed; inspect before continuing"
            )
        actual_name = remote["snippet"]["title"]
        receipt.update(
            stage="COMPLETE"
            if not receipt.get("profile_picture_pending", True)
            and actual_name == profile["canal_novo"]
            else "WAITING_STUDIO",
            api_verified=True,
            remote=remote,
            name_complete=actual_name == profile["canal_novo"],
            studio_url="https://studio.youtube.com/channel/"
            + job["youtube_id"]
            + "/editing/profile",
            profile_picture_pending=receipt.get("profile_picture_pending", True),
            publication_and_scheduler_preserved=True,
            config_channel_disabled=True,
        )
        save_receipt(receipt_path, receipt)
        return receipt


def reconcile(
    bundle,
    config_path,
    state,
    credentials,
    *,
    service_factory=YouTubeBrandingService,
    credential_loader=None,
):
    from autoshorts.youtube_branding import _immutable_channel_identity

    bundle = Path(bundle)
    with file_lock(bundle.parent / ".branding-write.lock"):
        job = json.loads((bundle / "job.json").read_text())
        profile = json.loads((bundle / "profile.json").read_text())
        for name, sha in job["files"].items():
            if checksum(bundle / name) != sha:
                raise ValueError("Immutable bundle checksum mismatch")
        config = AutomationStore(config_path).load()
        channel = next(
            c
            for t in config.themes
            for c in t.channels
            if c.channel_id == job["channel_id"]
        )
        if (channel.youtube_channel_id, channel.google_identity_id) != (
            job["youtube_id"],
            profile["conta_oauth"],
        ):
            raise ValueError("Target mapping changed")
        service = service_factory(
            config, state, credentials, allow_paused_branding=True
        )
        if credential_loader:
            credential = credential_loader(service, job)
        else:
            binding = state.get_channel_binding(job["channel_id"])
            if (
                binding is None
                or binding.youtube_channel_id != job["youtube_id"]
                or binding.google_identity_id != profile["conta_oauth"]
            ):
                raise ValueError("OAuth binding mismatch")
            payload = credentials.read(binding.credential_ref)
            backend = service.connection_service.backend
            credential = backend.load(
                payload, tuple(json.loads(payload).get("scopes", []))
            )
            actual = backend.identify_channel(credential)
            if actual.channel_id != job["youtube_id"]:
                raise ValueError("Actual OAuth ID mismatch")
        receipt_path = bundle / "receipt.json"
        if not receipt_path.exists():
            return dict(
                job_id=job["job_id"],
                youtube_id=job["youtube_id"],
                stage="NOT_STARTED",
                next_safe_action="EXPLICIT_APPLY_REQUIRED",
            )
        receipt = json.loads(receipt_path.read_text())
        previous_stage = receipt["stage"]
        observation = observe_branding(
            service.backend,
            credential,
            job["youtube_id"],
            profile["descricao_proposta"],
            receipt.get("banner_url", ""),
        )
        current = observation["remote"]
        before = json.loads((bundle / "backup/before.json").read_text())["remote"]
        kit = state.get_approved_brand_kit(job["channel_id"])
        internal = bool(
            kit
            and kit.public_name == profile["canal_novo"]
            and kit.description == profile["descricao_proposta"]
            and channel.name == profile["canal_novo"]
            and channel.production_profile.editorial_line
            == profile["perfil_editorial"]["instrucao_roteiro"]
        )
        picture = bool(
            current
            and _immutable_channel_identity(current)[2]
            and _immutable_channel_identity(before)[2]
            != _immutable_channel_identity(current)[2]
        )
        name = bool(
            current and current.get("snippet", {}).get("title") == profile["canal_novo"]
        )
        paused = not channel.enabled and state.scheduler_channel_paused(
            job["channel_id"]
        )
        complete = observation["passed"] and internal and picture and name and paused
        divergent = []
        if not observation["description"]["matches"]:
            divergent.append("description")
        if not observation["banner_matches"]:
            divergent.append("banner")
        if not paused:
            divergent.append("pause_state")
        if not paused:
            stage = "NEEDS_RECONCILIATION"
            action = "INSPECT_PRODUCTION_PAUSE_STATE"
        elif observation["passed"]:
            stage = (
                "COMPLETE"
                if complete
                else "WAITING_STUDIO"
                if internal
                else "API_VERIFIED"
            )
            action = (
                "NONE"
                if complete
                else "STUDIO_MANUAL_STEPS"
                if internal
                else "RESUME_INTERNAL_CONFIGURATION_ONLY"
            )
        else:
            stage = "NEEDS_RECONCILIATION"
            action = (
                "READ_RECONCILIATION"
                if observation.get("read_uncertain")
                else "INSPECT_UNKNOWN_BANNER_UPLOAD"
                if not receipt.get("banner_url")
                else "EXPLICIT_UPDATE_WITH_KNOWN_BANNER_URL"
            )
        receipt.update(
            stage=stage,
            api_verified=observation["passed"],
            remote=current or receipt.get("remote"),
            name_complete=name,
            profile_picture_pending=not picture,
            profile_picture_changed_from_backup=picture,
            reconciliation=dict(
                at=datetime.now(UTC).isoformat(),
                previous_stage=previous_stage,
                observation=observation,
                internal_configuration_complete=internal,
                paused=paused,
                divergent_fields=divergent,
                next_safe_action=action,
                public_writes=0,
            ),
            next_safe_action=action,
        )
        save_receipt(receipt_path, receipt)
        return receipt


def verify_studio(bundle, config_path, state, credentials):
    return reconcile(bundle, config_path, state, credentials)


RECOVERY_VERSION = "2026-11-05-r2"


def transfer_action(base, request):
    """Filesystem-only protocol. Never loads credentials or calls YouTube."""
    import re

    base = Path(base)
    job = request["job"]
    action = request["action"]
    inspected = inspect_bundle(base, job)
    stage = base / ("." + job["job_id"] + ".part")
    target = base / job["job_id"]
    if action == "inspect":
        return inspected
    if action == "ensure_stage":
        if inspected["target"]["exists"]:
            if not inspected["target"]["valid"]:
                raise ValueError("Canonical bundle is corrupt; preserve evidence")
            return inspected
        stage.mkdir(parents=True, exist_ok=True, mode=0o700)
        return inspect_bundle(base, job)
    if action in {"file_status", "commit_file"}:
        incoming = request["incoming"]
        name = request["name"]
        if not re.fullmatch(r"\.upload-[a-f0-9]{32}", incoming) or name not in {
            *job["files"],
            "job.json",
        }:
            raise ValueError("Invalid transfer file")
        path = stage / incoming
        actual = checksum(path) if path.is_file() else None
        if action == "file_status":
            return dict(exists=path.is_file(), sha256=actual)
        if actual != request["sha256"]:
            raise ValueError("Incoming hash mismatch; not promoting")
        dest = stage / name
        with file_lock(base / ".transfer.lock"):
            if dest.exists() and checksum(dest) != actual:
                history = stage / "transfer-history"
                history.mkdir(exist_ok=True, mode=0o700)
                dest.rename(history / (str(time.time_ns()) + "-" + name))
            if not dest.exists():
                path.replace(dest)
        return dict(sha256=checksum(dest), verified=True)
    if action == "promote":
        with file_lock(base / ".transfer.lock"):
            checked = inspect_bundle(base, job)
            if checked["target"]["exists"]:
                if not checked["target"]["valid"]:
                    raise ValueError("Canonical hash mismatch; no overwrite")
            elif checked["stage"]["valid"]:
                stage.rename(target)
            else:
                raise ValueError("Staging is incomplete; no promotion")
        return inspect_bundle(base, job)
    raise ValueError("Unsupported transfer action")

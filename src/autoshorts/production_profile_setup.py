"""Apply approved 3D editorial/visual settings without enabling automation."""

from __future__ import annotations

import base64
import colorsys
import copy
import json
import sqlite3
import subprocess
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from autoshorts.branding_identity_sync import atomic_bytes, fingerprint, protected, sha


def logo_accent(path, fallback):
    raw = subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-vf",
            "scale=32:32",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgba",
            "-",
        ],
        capture_output=True,
        check=True,
        timeout=30,
    ).stdout
    buckets = Counter()
    for i in range(0, len(raw), 4):
        r, g, b, a = raw[i : i + 4]
        _, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if a >= 128 and s >= 0.25 and v >= 0.3:
            buckets[(r // 32, g // 32, b // 32)] += 1
    if not buckets:
        return fallback
    color = buckets.most_common(1)[0][0]
    return "#" + "".join(f"{min(255, x * 32 + 16):02x}" for x in color)


def worker_profile(existing, record, voice):
    result = copy.deepcopy(existing)
    result.update(
        category_id=record["category_id"], category_name=record["category_name"]
    )
    if record["new_profile"]:
        result.update(
            logo_data_url="data:image/png;base64,"
            + base64.b64encode(Path(record["logo_path"]).read_bytes()).decode(),
            color=record["accent"],
            visual_direction=record["visual_direction"],
            narrator=record["production"]["voice"]["narrator"],
            voice=copy.deepcopy(voice),
            max_speedup=1.05,
        )
    return result


def patch_config(data, records):
    result = copy.deepcopy(data)
    changes = []
    for r in records:
        found = [
            c
            for t in result["themes"]
            for c in t["channels"]
            if c["channel_id"] == r["channel_id"]
        ]
        if len(found) != 1:
            raise ValueError("Missing/duplicate UUID")
        c = found[0]
        if (
            c["youtube_channel_id"] != r["youtube_id"]
            or c["google_identity_id"] != r["account"]
            or c["name"] != r["name"]
        ):
            raise ValueError("Profile destination mismatch")
        if r["production"]["enabled"]:
            raise ValueError("This setup must not activate automatic production")
        desired = {"production_profile": r["production"]}
        if r["new_profile"]:
            desired["editorial_profile"] = r["editorial"]
            visual = copy.deepcopy(c["visual_profile"])
            visual["palette"]["accent"] = r["accent"]
            desired["visual_profile"] = visual
        for field, value in desired.items():
            if c.get(field) != value:
                changes.append(dict(channel_id=r["channel_id"], field=field))
                c[field] = copy.deepcopy(value)
    from autoshorts.automation_config import automation_config_from_dict

    automation_config_from_dict(result)
    return result, changes


def apply_profiles(
    config_path, db_path, records, backup_root, *, apply=False, allow_missing_kits=False
):
    config_path, db_path, backup_root = map(Path, (config_path, db_path, backup_root))
    before = config_path.read_bytes()
    data, changes = patch_config(json.loads(before), records)
    c = sqlite3.connect(
        f"file:{db_path}?mode={'rw' if apply else 'ro'}", uri=True, timeout=30
    )
    c.row_factory = sqlite3.Row
    written = False
    committed = False
    try:
        if apply:
            c.execute("BEGIN IMMEDIATE")
        kits = []
        missing = []
        for r in records:
            b = c.execute(
                "select * from channel_bindings where publishing_channel_id=?",
                (r["channel_id"],),
            ).fetchone()
            if (
                b is None
                or b["youtube_channel_id"] != r["youtube_id"]
                or b["google_identity_id"] != r["account"]
            ):
                raise ValueError("Credential binding mismatch")
            rows = c.execute(
                "select * from channel_brand_kits where publishing_channel_id=? "
                "and status='APPROVED'",
                (r["channel_id"],),
            ).fetchall()
            if not rows and allow_missing_kits:
                missing.append(r["channel_id"])
                continue
            if len(rows) != 1:
                raise ValueError("Expected one approved kit")
            kit = dict(rows[0])
            new = copy.deepcopy(kit)
            new.update(
                description=r["production"]["description"],
                visual_direction=r["visual_direction"],
            )
            if new != kit:
                from autoshorts.branding_identity_sync import validate_brand_candidate

                validate_brand_candidate(new, dict(r, handle=kit["handle"]))
                kits.append((kit, new))
        result = dict(
            config_changes=changes, kit_changes=len(kits), missing_local_kits=missing
        )
        if not apply or not (changes or kits):
            c.rollback()
            return dict(result, status="PLAN" if not apply else "NO_CHANGES")
        backup_root.mkdir(parents=True, mode=0o700)
        backup_root.chmod(0o700)
        atomic_bytes(backup_root / "config-before.json", before)
        with sqlite3.connect(f"file:{db_path}?mode=ro", uri=True) as source:
            with sqlite3.connect(backup_root / "state-before.db") as target:
                source.backup(target)
        (backup_root / "state-before.db").chmod(0o600)
        guard = protected(c, records)
        bindings = fingerprint(c, "select * from channel_bindings")
        provisioning = fingerprint(c, "select * from youtube_channel_provisioning")
        for old, new in kits:
            c.execute(
                "update channel_brand_kits set status='RETIRED' where id=?",
                (old["id"],),
            )
            new.pop("id")
            new.update(
                version=c.execute(
                    "select max(version)+1 from channel_brand_kits "
                    "where publishing_channel_id=?",
                    (old["publishing_channel_id"],),
                ).fetchone()[0],
                created_at=datetime.now(UTC).isoformat(),
            )
            c.execute(
                "insert into channel_brand_kits ("
                + ",".join(new)
                + ") values ("
                + ",".join("?" for _ in new)
                + ")",
                tuple(new.values()),
            )
        if (
            protected(c, records) != guard
            or fingerprint(c, "select * from channel_bindings") != bindings
            or fingerprint(c, "select * from youtube_channel_provisioning")
            != provisioning
        ):
            raise RuntimeError("Protected data changed")
        if config_path.read_bytes() != before:
            raise RuntimeError("Concurrent configuration change")
        payload = (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode()
        if changes:
            atomic_bytes(config_path, payload, config_path.stat().st_mode & 0o777)
            written = True
        c.commit()
        committed = True
        out = dict(
            result,
            status="APPLIED",
            backup=str(backup_root),
            protected_tables_unchanged=True,
            config_sha256=sha(config_path.read_bytes()),
        )
        atomic_bytes(
            backup_root / "receipt.json",
            json.dumps(out, ensure_ascii=False, indent=2).encode(),
        )
        return out
    except BaseException:
        c.rollback()
        if written and not committed and config_path.read_bytes() == payload:
            atomic_bytes(config_path, before, config_path.stat().st_mode & 0o777)
        raise
    finally:
        c.close()


def register_assets(state, records, asset_root=None):
    """Reuse approved PNGs via the existing versioned asset service; no generator."""
    from autoshorts.brand_assets import (
        BrandAssetStatus,
        BrandAssetType,
        GeneratedBrandAsset,
    )

    result = []
    for r in records:
        if not r["new_profile"]:
            continue
        kit = state.get_approved_brand_kit(r["channel_id"])
        if kit is None:
            continue  # Local cache may have no kit; central must have one.
        if (
            not kit.source_plan_id
            or state.connection.execute(
                "select 1 from channel_brand_kits where source_plan_id=? "
                "and publishing_channel_id!=? and status='APPROVED'",
                (kit.source_plan_id, r["channel_id"]),
            ).fetchone()
        ):
            raise ValueError("Asset plan is missing or shared with another channel")
        binding = state.get_channel_binding(r["channel_id"])
        if (
            binding is None
            or binding.youtube_channel_id != r["youtube_id"]
            or binding.google_identity_id != r["account"]
        ):
            raise ValueError("Asset binding mismatch")
        for role, size in [("logo", (1024, 1024)), ("banner", (2560, 1440))]:
            expected = r[role + "_sha256"]
            path = (
                Path(asset_root) / (expected + ".png")
                if asset_root
                else Path(r[role + "_path"])
            )
            if sha(path.read_bytes()) != expected:
                raise ValueError("Asset SHA256 mismatch")
            kind = BrandAssetType(role.upper())
            assets = state.brand_assets(kit.source_plan_id)
            found = [
                a
                for a in assets
                if a.asset_type == kind
                and a.checksum == expected
                and a.status == BrandAssetStatus.APPROVED
                and a.file_path.is_file()
                and sha(a.file_path.read_bytes()) == expected
            ]
            changed = False
            if found:
                asset = max(found, key=lambda a: a.version)
            else:
                version = (
                    max((a.version for a in assets if a.asset_type == kind), default=0)
                    + 1
                )
                asset = GeneratedBrandAsset(
                    kit.source_plan_id,
                    kind,
                    path,
                    "consolidated-import",
                    "existing-png",
                    "User-approved consolidated PNG; no generation",
                    *size,
                    path.stat().st_size,
                    expected,
                    BrandAssetStatus.VALIDATED,
                    datetime.now(UTC).isoformat(),
                    version=version,
                    source_file=role + ".png",
                    source_checksum=expected,
                )
                state.save_brand_asset(asset)
                state.set_brand_asset_status(
                    kit.source_plan_id, kind, version, BrandAssetStatus.APPROVED
                )
                changed = True
            result.append(
                dict(
                    channel_id=r["channel_id"],
                    role=role,
                    version=asset.version,
                    sha256=expected,
                    changed=changed,
                )
            )
    return result

"""Synchronize confirmed Studio names/handles, preserving production settings."""

from __future__ import annotations

import copy
import hashlib
import json
import os
import sqlite3
import time
from datetime import UTC, datetime
from pathlib import Path


def sha(data):
    return hashlib.sha256(data).hexdigest()


def atomic_bytes(path, data, mode=0o600):
    temporary = path.with_name(path.name + f".identity-{time.time_ns()}.tmp")
    try:
        with temporary.open("xb") as f:
            os.chmod(temporary, mode)
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        temporary.replace(path)
        fd = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
    finally:
        temporary.unlink(missing_ok=True)


def normalized_handle(value):
    from autoshorts.brand_identity import normalize_handle_candidate

    return normalize_handle_candidate("@" + value.strip().lstrip("@"))


def validate_brand_candidate(kit, record):
    from autoshorts.brand_identity import BrandKitStatus, ChannelBrandKit

    ChannelBrandKit(
        publishing_channel_id=record["channel_id"],
        public_name=record["name"],
        handle=normalized_handle(record["handle"]),
        description=kit["description"],
        tagline=kit["tagline"],
        brand_keywords=tuple(json.loads(kit["brand_keywords_json"])),
        visual_direction=kit["visual_direction"],
        palette=tuple(json.loads(kit["palette_json"])),
        logo_brief=kit["logo_brief"],
        banner_brief=kit["banner_brief"],
        status=BrandKitStatus.APPROVED,
        version=kit["version"],
        source_plan_id=kit["source_plan_id"],
    )


def patch_config(data, records):
    result = copy.deepcopy(data)
    ids = [r["channel_id"] for r in records]
    youtube = [r["youtube_id"] for r in records]
    if not records or len(set(ids)) != len(ids) or len(set(youtube)) != len(youtube):
        raise ValueError("Missing/duplicate identity records")
    changes = []
    channels = [c for t in result["themes"] for c in t.get("channels", [])]
    for r in records:
        if r["youtube_id"] == "UCnPVVz0pFpN0qSJc7mSrr5Q":
            raise ValueError("Pilot is excluded")
        matching = [c for c in channels if c["channel_id"] == r["channel_id"]]
        if len(matching) != 1:
            raise ValueError("Channel UUID missing or duplicated")
        c = matching[0]
        if (
            c.get("youtube_channel_id") != r["youtube_id"]
            or c.get("google_identity_id") != r["account"]
        ):
            raise ValueError("Configuration identity mismatch")
        if any(
            other["channel_id"] != c["channel_id"]
            and other["name"].casefold() == r["name"].casefold()
            for other in channels
        ):
            raise ValueError("Channel name collision")
        for field in ("name", "youtube_channel_title"):
            if c.get(field) != r["name"]:
                changes.append(
                    dict(
                        channel_id=r["channel_id"],
                        field=field,
                        before=c.get(field),
                        after=r["name"],
                    )
                )
                c[field] = r["name"]
    return result, changes


def patch_registry(data, records):
    if data.get("schema_version") != 1 or not isinstance(data.get("channels"), dict):
        raise ValueError("Invalid worker registry")
    result = copy.deepcopy(data)
    changes = []
    for r in records:
        row = result["channels"].setdefault(r["channel_id"], {})
        handle = normalized_handle(r["handle"])
        if row.get("handle") != handle:
            changes.append(
                dict(
                    channel_id=r["channel_id"],
                    field="handle",
                    before=row.get("handle"),
                    after=handle,
                )
            )
            row["handle"] = handle
    return result, changes


def db_plan(c, records, *, allow_missing_kits=False):
    changes = []
    for r in records:
        binding = c.execute(
            "select * from channel_bindings where publishing_channel_id=?",
            (r["channel_id"],),
        ).fetchone()
        if (
            binding is None
            or binding["youtube_channel_id"] != r["youtube_id"]
            or binding["google_identity_id"] != r["account"]
        ):
            raise ValueError("Database binding mismatch")
        kits = c.execute(
            "select * from channel_brand_kits where publishing_channel_id=? "
            "and status='APPROVED'",
            (r["channel_id"],),
        ).fetchall()
        if len(kits) > 1 or (not kits and not allow_missing_kits):
            raise ValueError("Expected exactly one current approved brand kit")
        kit = dict(kits[0]) if kits else None
        if kit is not None:
            validate_brand_candidate(kit, r)
        prov = c.execute(
            "select * from youtube_channel_provisioning where youtube_channel_id=?",
            (r["youtube_id"],),
        ).fetchall()
        if any(p["google_identity_id"] != r["account"] for p in prov):
            raise ValueError("Provisioning identity mismatch")
        changes.append(
            dict(
                record=r,
                kit=kit,
                kit_changed=kit is not None
                and (kit["public_name"], kit["handle"])
                != (r["name"], normalized_handle(r["handle"])),
                binding_changed=binding["youtube_channel_title"] != r["name"],
                provisioning_changed=any(
                    p["actual_handle"] != normalized_handle(r["handle"]) for p in prov
                ),
                provisioning_rows=len(prov),
            )
        )
    return changes


def fingerprint(c, sql, args=()):
    rows = sorted(
        json.dumps(dict(r), sort_keys=True, default=str) for r in c.execute(sql, args)
    )
    return sha("\n".join(rows).encode())


def protected(c, records):
    selected = tuple(r["channel_id"] for r in records)
    youtube = tuple(r["youtube_id"] for r in records)
    special = {
        "channel_bindings": ("publishing_channel_id", selected),
        "channel_brand_kits": ("publishing_channel_id", selected),
        "youtube_channel_provisioning": ("youtube_channel_id", youtube),
    }
    result = {}
    for row in c.execute(
        "select name from sqlite_master where type='table' and name not like 'sqlite_%'"
    ).fetchall():
        table = row[0]
        safe_table = '"' + table.replace('"', '""') + '"'
        sql, args = "select * from " + safe_table, ()
        if table in special:
            key, args = special[table]
            sql += f" where {key} not in (" + ",".join("?" for _ in args) + ")"
        result[table] = fingerprint(c, sql, args)
    return result


def synchronize(
    config_path, db_path, records, backup_root, *, apply=False, allow_missing_kits=False
):
    config_path, db_path, backup_root = map(Path, (config_path, db_path, backup_root))
    before = config_path.read_bytes()
    data, config_changes = patch_config(json.loads(before), records)
    from autoshorts.automation_config import automation_config_from_dict

    automation_config_from_dict(data)
    c = sqlite3.connect(
        f"file:{db_path}?mode={'rw' if apply else 'ro'}", uri=True, timeout=30
    )
    c.row_factory = sqlite3.Row
    written = False
    committed = False
    try:
        if apply:
            c.execute("BEGIN IMMEDIATE")
        plan = db_plan(c, records, allow_missing_kits=allow_missing_kits)
        result = dict(
            config_changes=config_changes,
            kit_changes=sum(p["kit_changed"] for p in plan),
            binding_changes=sum(p["binding_changed"] for p in plan),
            provisioning_changes=sum(p["provisioning_changed"] for p in plan),
            provisioning_rows=sum(p["provisioning_rows"] for p in plan),
            missing_approved_kits=sum(p["kit"] is None for p in plan),
        )
        changed = bool(
            config_changes
            or result["kit_changes"]
            or result["binding_changes"]
            or result["provisioning_changes"]
        )
        if not apply or not changed:
            c.rollback()
            return dict(result, status="PLAN" if not apply else "NO_CHANGES")
        backup_root.mkdir(parents=True, mode=0o700)
        backup_root.chmod(0o700)
        (backup_root / "config-before.json").write_bytes(before)
        (backup_root / "config-before.json").chmod(0o600)
        with sqlite3.connect(f"file:{db_path}?mode=ro", uri=True) as source:
            with sqlite3.connect(backup_root / "state-before.db") as target:
                source.backup(target)
        (backup_root / "state-before.db").chmod(0o600)
        guard = protected(c, records)
        for p in plan:
            r, kit = p["record"], p["kit"]
            handle = normalized_handle(r["handle"])
            if p["kit_changed"]:
                # Same versioning policy as StateStore.approve_brand_kit. Keep
                # description, editorial/visual fields and asset-plan identity.
                c.execute(
                    "update channel_brand_kits set status='RETIRED' where id=?",
                    (kit["id"],),
                )
                version = c.execute(
                    "select max(version)+1 from channel_brand_kits "
                    "where publishing_channel_id=?",
                    (r["channel_id"],),
                ).fetchone()[0]
                new = {k: v for k, v in kit.items() if k != "id"}
                new.update(
                    public_name=r["name"],
                    handle=handle,
                    version=version,
                    status="APPROVED",
                    created_at=datetime.now(UTC).isoformat(),
                )
                columns = ",".join(new)
                c.execute(
                    f"insert into channel_brand_kits ({columns}) values ("
                    + ",".join("?" for _ in new)
                    + ")",
                    tuple(new.values()),
                )
            if p["binding_changed"]:
                c.execute(
                    "update channel_bindings set youtube_channel_title=? "
                    "where publishing_channel_id=?",
                    (r["name"], r["channel_id"]),
                )
            if p["provisioning_changed"]:
                c.execute(
                    "update youtube_channel_provisioning set actual_handle=? "
                    "where youtube_channel_id=?",
                    (handle, r["youtube_id"]),
                )
        if protected(c, records) != guard:
            raise RuntimeError("Protected database content changed; rolling back")
        if config_path.read_bytes() != before:
            raise RuntimeError("Concurrent configuration change; retry safely")
        payload = (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode()
        if config_changes:
            atomic_bytes(config_path, payload, config_path.stat().st_mode & 0o777)
            written = True
        c.commit()
        committed = True
        receipt = dict(
            result,
            status="APPLIED",
            backup=str(backup_root),
            protected_tables_unchanged=True,
            config_sha256=sha(config_path.read_bytes()),
        )
        atomic_bytes(
            backup_root / "receipt.json",
            json.dumps(receipt, ensure_ascii=False, indent=2).encode(),
        )
        return receipt
    except BaseException:
        c.rollback()
        # Never overwrite a concurrent third-party edit while recovering.
        if written and not committed and config_path.read_bytes() == payload:
            atomic_bytes(config_path, before, config_path.stat().st_mode & 0o777)
        raise
    finally:
        c.close()

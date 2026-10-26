"""Versioned additive migration; never rewrite legacy IDs, secrets or media."""

from __future__ import annotations

import json
import os
import sqlite3
from dataclasses import asdict
from datetime import UTC, datetime
from uuid import NAMESPACE_URL, uuid4, uuid5

from autoshorts.automation_config import AutomationConfig
from autoshorts.state_store import StateStore

VERSION = 2


def stable_id(kind: str, value: str) -> str:
    return str(uuid5(NAMESPACE_URL, f"autoshorts:mp:{kind}:{value}"))


def now() -> str:
    return datetime.now(UTC).isoformat()


def installed(state: StateStore) -> bool:
    return (
        state.connection.execute(
            "SELECT 1 FROM sqlite_master WHERE name='mp_version'"
        ).fetchone()
        is not None
    )


SQL = """
CREATE TABLE mp_version(version INTEGER NOT NULL);
INSERT INTO mp_version VALUES(1);
CREATE TABLE mp_groups(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, identity_ref TEXT UNIQUE,
 login_email_reference TEXT, notes TEXT NOT NULL DEFAULT '',
 enabled INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE mp_brands(
 id TEXT PRIMARY KEY, group_id TEXT REFERENCES mp_groups(id), name TEXT NOT NULL,
 theme_id TEXT NOT NULL, channel_ref TEXT UNIQUE, snapshot_json TEXT NOT NULL,
 enabled INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE mp_rollout(
 platform TEXT PRIMARY KEY, stage INTEGER NOT NULL CHECK(stage IN(1,2,3,4)),
 maximum INTEGER NOT NULL, enabled INTEGER NOT NULL DEFAULT 0,
 allow_real_publish INTEGER NOT NULL DEFAULT 0,
 allow_bulk_onboarding INTEGER NOT NULL DEFAULT 0,
 allow_bulk_publish INTEGER NOT NULL DEFAULT 0,
 allow_profile_updates INTEGER NOT NULL DEFAULT 0,
 requires_manual_review INTEGER NOT NULL DEFAULT 1,
 validated_at TEXT, approval_note TEXT NOT NULL DEFAULT '');
CREATE TABLE mp_accounts(
 id TEXT PRIMARY KEY, brand_id TEXT NOT NULL REFERENCES mp_brands(id),
 platform TEXT NOT NULL
 CHECK(platform IN('youtube','instagram','tiktok','kwai','bilibili')),
 external_id TEXT, username TEXT NOT NULL DEFAULT '',
 profile_url TEXT NOT NULL DEFAULT '',
 auth_method TEXT NOT NULL DEFAULT 'manual', credentials_ref TEXT,
 connection_status TEXT NOT NULL DEFAULT 'NEEDS_CONFIGURATION',
 publishing_status TEXT NOT NULL DEFAULT 'MANUAL_ONLY',
 onboarding_status TEXT NOT NULL DEFAULT 'NEEDS_ACTION', last_verified_at TEXT,
 enabled INTEGER NOT NULL DEFAULT 0, auto_enqueue INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL, UNIQUE(platform,external_id));
CREATE UNIQUE INDEX mp_one_active_account
 ON mp_accounts(brand_id,platform) WHERE enabled=1;
CREATE TABLE mp_assets(
 id TEXT PRIMARY KEY, brand_id TEXT NOT NULL REFERENCES mp_brands(id),
 master_path TEXT NOT NULL, checksum TEXT NOT NULL,
 media_json TEXT NOT NULL, manifest_ref TEXT, metadata_json TEXT NOT NULL,
 retained INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL,
 UNIQUE(brand_id,checksum));
CREATE TABLE mp_jobs(
 id TEXT PRIMARY KEY, asset_id TEXT NOT NULL REFERENCES mp_assets(id),
 account_id TEXT NOT NULL REFERENCES mp_accounts(id), state TEXT NOT NULL,
 scheduled_at TEXT, metadata_json TEXT NOT NULL, legacy_publication_id INTEGER,
 remote_container_id TEXT, remote_id TEXT, remote_url TEXT,
 mutation_started INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0,
 error_category TEXT, retry_at TEXT, owner TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 UNIQUE(asset_id,account_id));
CREATE TABLE mp_attempts(
 id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES mp_jobs(id),
 attempt_number INTEGER NOT NULL, status TEXT NOT NULL,
 remote_upload_id TEXT, remote_container_id TEXT, remote_publication_id TEXT,
 started_at TEXT NOT NULL, finished_at TEXT, sanitized_error TEXT,
 UNIQUE(job_id,attempt_number));
CREATE TABLE mp_onboarding(
 id TEXT PRIMARY KEY, brand_id TEXT NOT NULL REFERENCES mp_brands(id),
 platform TEXT NOT NULL, stage TEXT NOT NULL, data_json TEXT NOT NULL DEFAULT '{}',
 updated_at TEXT NOT NULL, UNIQUE(brand_id,platform));
CREATE TABLE mp_audit(
 id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL,
 entity_id TEXT NOT NULL, detail_json TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE mp_oauth(
 id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES mp_accounts(id),
 state_hash TEXT NOT NULL, redirect_uri TEXT NOT NULL,
 expires_at TEXT NOT NULL, consumed INTEGER NOT NULL DEFAULT 0);
CREATE TABLE mp_limits(
 platform TEXT PRIMARY KEY, retry_at TEXT NOT NULL, category TEXT NOT NULL);
CREATE TRIGGER mp_account_insert_cap BEFORE INSERT ON mp_accounts
WHEN NEW.enabled=1 AND NEW.platform<>'youtube' BEGIN
 SELECT RAISE(ABORT,'Rollout is disabled or account limit reached')
 WHERE NOT EXISTS(SELECT 1 FROM mp_rollout r WHERE r.platform=NEW.platform
 AND r.enabled=1 AND (SELECT count(*) FROM mp_accounts a
 WHERE a.platform=NEW.platform AND a.enabled=1)<r.maximum);
 SELECT RAISE(ABORT,'Group rollout limit reached') WHERE EXISTS(
 SELECT 1 FROM mp_rollout r WHERE r.platform=NEW.platform AND r.stage>1 AND (
 (SELECT group_id FROM mp_brands WHERE id=NEW.brand_id) IS NULL OR
 (SELECT count(*) FROM mp_accounts a JOIN mp_brands b ON b.id=a.brand_id
 WHERE a.platform=NEW.platform AND a.enabled=1 AND b.group_id=
 (SELECT group_id FROM mp_brands WHERE id=NEW.brand_id)) >=
 CASE r.stage WHEN 2 THEN 1 WHEN 3 THEN 2 ELSE 15 END));
END;
CREATE TRIGGER mp_account_update_cap
 BEFORE UPDATE OF enabled,brand_id,platform ON mp_accounts
WHEN NEW.enabled=1 AND NEW.platform<>'youtube' BEGIN
 SELECT RAISE(ABORT,'Rollout is disabled or account limit reached')
 WHERE NOT EXISTS(SELECT 1 FROM mp_rollout r WHERE r.platform=NEW.platform
 AND r.enabled=1 AND (SELECT count(*) FROM mp_accounts a WHERE a.id<>NEW.id
 AND a.platform=NEW.platform AND a.enabled=1)<r.maximum);
 SELECT RAISE(ABORT,'Group rollout limit reached') WHERE EXISTS(
 SELECT 1 FROM mp_rollout r WHERE r.platform=NEW.platform AND r.stage>1 AND (
 (SELECT group_id FROM mp_brands WHERE id=NEW.brand_id) IS NULL OR
 (SELECT count(*) FROM mp_accounts a JOIN mp_brands b ON b.id=a.brand_id
 WHERE a.id<>NEW.id AND a.platform=NEW.platform AND a.enabled=1 AND b.group_id=
 (SELECT group_id FROM mp_brands WHERE id=NEW.brand_id)) >=
 CASE r.stage WHEN 2 THEN 1 WHEN 3 THEN 2 ELSE 15 END));
END;
CREATE TRIGGER mp_brand_group_cap BEFORE UPDATE OF group_id ON mp_brands BEGIN
 SELECT RAISE(ABORT,'Group rollout limit reached') WHERE EXISTS(
 SELECT 1 FROM mp_accounts affected JOIN mp_rollout r
 ON r.platform=affected.platform WHERE affected.brand_id=NEW.id
 AND affected.enabled=1 AND r.stage>1 AND (
 NEW.group_id IS NULL OR (SELECT count(*) FROM mp_accounts a
 JOIN mp_brands b ON b.id=a.brand_id WHERE a.enabled=1
 AND a.brand_id<>NEW.id AND b.group_id=NEW.group_id
 AND a.platform=affected.platform)>=
 CASE r.stage WHEN 2 THEN 1 WHEN 3 THEN 2 ELSE 15 END));
END;
"""


def preview(state: StateStore, config: AutomationConfig) -> dict:
    if len(config.google_identities) > 4:
        raise ValueError(
            "More than four identities; classify administrative groups first."
        )
    rows, seen, plans = [], set(), set()
    for theme in config.themes:
        for channel in theme.channels:
            if not channel.enabled:
                continue
            binding = state.get_channel_binding(channel.channel_id)
            kit = state.get_approved_brand_kit(channel.channel_id)
            plan_id = channel.brand_plan_id or (kit.source_plan_id if kit else None)
            if (
                binding
                and channel.youtube_channel_id
                and binding.youtube_channel_id != channel.youtube_channel_id
            ):
                raise ValueError(
                    "Configured and authorized YouTube Channel IDs differ."
                )
            if plan_id and plan_id in plans:
                raise ValueError("Multiple active channels share one Brand Plan.")
            if plan_id:
                plans.add(plan_id)
            external = (
                binding.youtube_channel_id if binding else channel.youtube_channel_id
            )
            if external and external in seen:
                raise ValueError(
                    "Duplicate YouTube Channel ID; reconcile before migration."
                )
            if external:
                seen.add(external)
            if binding and binding.google_identity_id != channel.google_identity_id:
                raise ValueError(
                    "GoogleIdentity binding mismatch; manual review required."
                )
            identity = next(
                (
                    g
                    for g in config.google_identities
                    if g.identity_id == channel.google_identity_id
                ),
                None,
            )
            rows.append(
                {
                    "brand_id": plan_id or stable_id("brand", channel.channel_id),
                    "name": channel.name,
                    "theme_id": theme.output_subdirectory,
                    "channel_ref": channel.channel_id,
                    "external_id": external,
                    "identity_ref": identity.identity_id if identity else None,
                    "group_review_required": identity is None,
                    "connection_status": binding.status if binding else "NEEDS_ACTION",
                }
            )
    return {
        "extension_version": VERSION,
        "brands": rows,
        "groups": [g.identity_id for g in config.google_identities],
        "writes": False,
    }


def migrate(
    state: StateStore, config: AutomationConfig, *, confirm: bool = False
) -> dict:
    report = preview(state, config)
    if not confirm:
        return report
    backup = state.path.with_name(f"{state.path.name}.mp-backup-{uuid4().hex}.sqlite")
    with sqlite3.connect(backup) as target:
        state.connection.backup(target)
    os.chmod(backup, 0o600)
    if not installed(state):
        try:
            state.connection.executescript("BEGIN IMMEDIATE;" + SQL + "COMMIT;")
        except Exception:
            state.connection.rollback()
            raise
    version = state.connection.execute("SELECT version FROM mp_version").fetchone()[0]
    if version not in {1, VERSION}:
        raise ValueError("Unsupported multiplatform extension version.")
    _install_email_tables(state)
    timestamp = now()
    with state.connection:
        for index, identity in enumerate(config.google_identities):
            state.connection.execute(
                "INSERT OR IGNORE INTO mp_groups VALUES(?,?,?,?,?,?,?)",
                (
                    stable_id("group", identity.identity_id),
                    f"Google {index + 1}",
                    identity.identity_id,
                    identity.identity_id,
                    identity.label,
                    1,
                    timestamp,
                ),
            )
        for index in range(len(config.google_identities), 4):
            state.connection.execute(
                "INSERT OR IGNORE INTO mp_groups VALUES(?,?,?,?,?,?,?)",
                (
                    stable_id("group", f"unassigned-{index}"),
                    f"Google {index + 1}",
                    None,
                    None,
                    "Classificação manual",
                    1,
                    timestamp,
                ),
            )
        for platform in ("instagram", "tiktok", "kwai", "bilibili"):
            state.connection.execute(
                "INSERT OR IGNORE INTO mp_rollout(platform,stage,maximum) "
                "VALUES(?,1,1)",
                (platform,),
            )
        for row in report["brands"]:
            theme = next(
                t for t in config.themes if t.output_subdirectory == row["theme_id"]
            )
            channel = next(
                c for c in theme.channels if c.channel_id == row["channel_ref"]
            )
            snapshot = {
                "theme": asdict(theme),
                "channel": asdict(channel),
                "assets": {},
            }
            if row["brand_id"]:
                for asset in state.brand_assets(row["brand_id"]):
                    if asset.status.value == "APPROVED":
                        snapshot["assets"][asset.asset_type.value.lower()] = str(
                            asset.file_path
                        )
            group = (
                stable_id("group", row["identity_ref"]) if row["identity_ref"] else None
            )
            state.connection.execute(
                "INSERT OR IGNORE INTO mp_brands VALUES(?,?,?,?,?,?,?,?)",
                (
                    row["brand_id"],
                    group,
                    row["name"],
                    row["theme_id"],
                    row["channel_ref"],
                    json.dumps(snapshot),
                    1,
                    timestamp,
                ),
            )
            binding = state.get_channel_binding(row["channel_ref"])
            state.connection.execute(
                """INSERT OR IGNORE INTO mp_accounts
                (id,brand_id,platform,external_id,username,profile_url,auth_method,
                 credentials_ref,connection_status,publishing_status,onboarding_status,
                 last_verified_at,enabled,created_at)
                 VALUES(?,?,'youtube',?,?,?,?,?,?,?,?,?,1,?)""",
                (
                    stable_id("youtube", row["external_id"] or row["channel_ref"]),
                    row["brand_id"],
                    row["external_id"],
                    row["name"],
                    f"https://www.youtube.com/channel/{row['external_id']}"
                    if row["external_id"]
                    else "",
                    "legacy_youtube_oauth",
                    binding.credential_ref if binding else None,
                    row["connection_status"],
                    "LEGACY_SCHEDULER",
                    "READY" if binding else "NEEDS_ACTION",
                    binding.last_verified_at if binding else None,
                    timestamp,
                ),
            )
    if state.connection.execute("PRAGMA foreign_key_check").fetchone():
        raise RuntimeError("Referential integrity check failed; restore backup.")
    return {**report, "writes": True, "backup": str(backup), "integrity": "PASS"}


def _install_email_tables(state: StateStore) -> None:
    with state.connection:
        state.connection.executescript("""BEGIN IMMEDIATE;
        CREATE TABLE IF NOT EXISTS mp_email_config(
          singleton INTEGER PRIMARY KEY CHECK(singleton=1),
          domain TEXT NOT NULL, zone_id TEXT NOT NULL, account_id TEXT NOT NULL,
          token_status TEXT NOT NULL DEFAULT 'NOT_TESTED',
          destinations_json TEXT NOT NULL DEFAULT '[]', last_sync TEXT);
        CREATE TABLE IF NOT EXISTS mp_email_groups(
          group_id TEXT PRIMARY KEY REFERENCES mp_groups(id),
          destination_id TEXT NOT NULL, destination TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS mp_brand_emails(
          brand_id TEXT PRIMARY KEY REFERENCES mp_brands(id),
          email TEXT NOT NULL UNIQUE COLLATE NOCASE,
          group_id TEXT REFERENCES mp_groups(id), destination TEXT,
          rule_id TEXT, state TEXT NOT NULL DEFAULT 'PREPARED',
          last_sync TEXT, error TEXT, post_started INTEGER NOT NULL DEFAULT 0);
        UPDATE mp_version SET version=2;
        COMMIT;""")


def migrate_email(state: StateStore, *, confirm: bool = False) -> dict:
    if not installed(state):
        raise ValueError("Apply the existing multiplatform migration first.")
    version = state.connection.execute("SELECT version FROM mp_version").fetchone()[0]
    if version not in {1, 2}:
        raise ValueError("Unsupported multiplatform extension version.")
    if version == 2 or not confirm:
        return {"version": version, "target": 2, "writes": False}
    backup = state.path.with_name(
        f"{state.path.name}.email-backup-{uuid4().hex}.sqlite"
    )
    with sqlite3.connect(backup) as target:
        state.connection.backup(target)
    os.chmod(backup, 0o600)
    _install_email_tables(state)
    return {"version": 2, "writes": True, "backup": str(backup)}

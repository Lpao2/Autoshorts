from __future__ import annotations

import json
import re
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from autoshorts.multiplatform.models import Platform
from autoshorts.multiplatform.schema import installed, now, stable_id
from autoshorts.state_store import StateStore

SECRET_KEYS = {
    "access_token",
    "refresh_token",
    "client_secret",
    "password",
    "authorization",
    "cookies",
    "code_verifier",
}


def safe_json(data) -> str:
    def check(item):
        if isinstance(item, dict):
            if any(str(k).lower() in SECRET_KEYS for k in item):
                raise ValueError("Secret fields are forbidden in operational JSON.")
            for value in item.values():
                check(value)
        elif isinstance(item, (list, tuple)):
            for value in item:
                check(value)

    check(data)
    return json.dumps(data, ensure_ascii=False)


class Repository:
    def __init__(self, state: StateStore):
        if not installed(state):
            raise ValueError(
                "Preview and explicitly execute the multiplatform migration."
            )
        self.state = state
        self.db = state.connection
        if self.db.execute("SELECT version FROM mp_version").fetchone()[0] not in {
            1,
            2,
        }:
            raise ValueError("Unsupported multiplatform extension version.")

    def rows(self, table: str) -> list[dict]:
        if table not in {
            "groups",
            "brands",
            "accounts",
            "assets",
            "jobs",
            "attempts",
            "onboarding",
            "rollout",
            "audit",
        }:
            raise ValueError("Unknown repository table.")
        return [dict(r) for r in self.db.execute(f"SELECT * FROM mp_{table}")]

    def get(self, table: str, identifier: str) -> dict:
        row = next((r for r in self.rows(table) if r["id"] == identifier), None)
        if row is None:
            raise KeyError(f"Unknown {table} record: {identifier}")
        return row

    def audit(self, kind: str, identifier: str, detail: dict):
        self.db.execute(
            "INSERT INTO mp_audit(kind,entity_id,detail_json,created_at) "
            "VALUES(?,?,?,?)",
            (kind, identifier, safe_json(detail), now()),
        )

    def rename_group(self, group_id: str, name: str, email_ref: str = ""):
        if not name.strip():
            raise ValueError("Group name required.")
        with self.db:
            self.db.execute(
                "UPDATE mp_groups SET name=?,login_email_reference=? WHERE id=?",
                (name.strip(), email_ref, group_id),
            )
            self.audit("GROUP_UPDATED", group_id, {"name": name.strip()})

    def move_brand(self, brand_id: str, group_id: str):
        self.get("groups", group_id)
        with self.db:
            self.db.execute(
                "UPDATE mp_brands SET group_id=? WHERE id=?", (group_id, brand_id)
            )
            for platform in Platform:
                if platform != Platform.YOUTUBE:
                    self._group_limit(platform, group_id)
            self.audit("BRAND_GROUP_UPDATED", brand_id, {"group_id": group_id})

    def _group_limit(self, platform: str, group_id: str):
        rollout = self.rollout(platform)
        if rollout["stage"] < 2:
            return
        cap = {2: 1, 3: 2, 4: 15}[rollout["stage"]]
        n = self.db.execute(
            "SELECT count(*) FROM mp_accounts a JOIN mp_brands b ON b.id=a.brand_id "
            "WHERE a.platform=? AND a.enabled=1 AND b.group_id=?",
            (platform, group_id),
        ).fetchone()[0]
        if n > cap:
            raise ValueError("Administrative group rollout limit exceeded.")

    def rollout(self, platform: str) -> dict:
        return dict(
            self.db.execute(
                "SELECT * FROM mp_rollout WHERE platform=?", (platform,)
            ).fetchone()
        )

    def approve_stage(
        self,
        platform: str,
        stage: int,
        *,
        evidence: dict,
        confirm: bool,
        real_publish: bool = False,
    ):
        Platform(platform)
        current = self.rollout(platform)
        if (
            not confirm
            or stage not in {1, 2, 3, 4}
            or stage not in {current["stage"], current["stage"] + 1}
        ):
            raise ValueError("Explicit approval required; stages cannot be skipped.")
        required = {"tests", "connector", "accounts", "history", "no_critical_blocks"}
        if not all(evidence.get(k) is True for k in required) or not evidence.get(
            "note"
        ):
            raise ValueError("Validation evidence and approval note required.")
        if real_publish and platform != "instagram":
            raise ValueError("Real publication is not authorized for this connector.")
        with self.db:
            self.db.execute(
                """UPDATE mp_rollout SET stage=?,maximum=?,enabled=1,
                allow_real_publish=?,allow_bulk_onboarding=?,validated_at=?,approval_note=?
                WHERE platform=?""",
                (
                    stage,
                    {1: 1, 2: 4, 3: 8, 4: 60}[stage],
                    real_publish,
                    stage == 4,
                    now(),
                    str(evidence["note"]),
                    platform,
                ),
            )
            self.audit(
                "ROLLOUT_APPROVED",
                platform,
                {"stage": stage, "evidence": evidence, "real_publish": real_publish},
            )

    def add_account(
        self,
        brand_id: str,
        platform: str,
        *,
        external_id: str | None = None,
        username: str = "",
        profile_url: str = "",
        enabled: bool = False,
    ) -> str:
        Platform(platform)
        self.get("brands", brand_id)
        if platform == "youtube":
            raise ValueError(
                "YouTube accounts must be imported from existing bindings."
            )
        if username and not re.fullmatch(r"[\w.-]{1,100}", username.lstrip("@")):
            raise ValueError(
                "Invalid local username; remote availability is not verified."
            )
        if profile_url and not profile_url.startswith("https://"):
            raise ValueError("Profile URL must use HTTPS.")
        if profile_url:
            from urllib.parse import urlparse

            parsed = urlparse(profile_url)
            hosts = {
                "instagram": {"instagram.com", "www.instagram.com"},
                "tiktok": {"tiktok.com", "www.tiktok.com"},
                "kwai": {"kwai.com", "www.kwai.com"},
                "bilibili": {
                    "bilibili.com",
                    "www.bilibili.com",
                    "space.bilibili.com",
                    "bilibili.tv",
                    "www.bilibili.tv",
                },
            }
            if parsed.netloc not in hosts[platform] or parsed.query or parsed.fragment:
                raise ValueError(
                    "Use an official profile URL without query/credentials."
                )
        identifier = stable_id(
            "account", f"{brand_id}:{platform}:{external_id or username}"
        )
        if username:
            conflict = self.db.execute(
                "SELECT 1 FROM mp_accounts WHERE platform=? AND brand_id<>? "
                "AND lower(ltrim(username,'@'))=lower(ltrim(?,'@'))",
                (platform, brand_id, username),
            ).fetchone()
            if conflict:
                raise ValueError(
                    "Username already associated with another local brand."
                )
        with self.db:
            self.db.execute(
                """INSERT OR IGNORE INTO mp_accounts
                (id,brand_id,platform,external_id,username,profile_url,enabled,created_at)
                VALUES(?,?,?,?,?,?,?,?)""",
                (
                    identifier,
                    brand_id,
                    platform,
                    external_id,
                    username,
                    profile_url,
                    enabled,
                    now(),
                ),
            )
            row = self.db.execute(
                "SELECT * FROM mp_accounts WHERE id=?", (identifier,)
            ).fetchone()
            if not row:
                raise ValueError("External account already belongs to another brand.")
            self.audit(
                "ACCOUNT_REGISTERED",
                identifier,
                {"brand_id": brand_id, "platform": platform},
            )
        return identifier

    def enable_account(self, account_id: str, enabled: bool = True):
        with self.db:
            self.db.execute(
                "UPDATE mp_accounts SET enabled=? WHERE id=?", (enabled, account_id)
            )
            self.audit("ACCOUNT_ENABLED", account_id, {"enabled": enabled})

    def disconnect(self, account_id: str):
        account = self.get("accounts", account_id)
        if account["platform"] == "youtube":
            raise ValueError("Manage YouTube OAuth with the existing YouTube tab.")
        with self.db:
            self.db.execute(
                "UPDATE mp_accounts SET enabled=0,credentials_ref=NULL,"
                "connection_status='DISCONNECTED' WHERE id=?",
                (account_id,),
            )
            self.audit("ACCOUNT_DISCONNECTED", account_id, {})

    def checkpoint(self, job_id: str, **changes):
        allowed = {
            "state",
            "remote_container_id",
            "remote_id",
            "remote_url",
            "mutation_started",
            "error_category",
            "retry_at",
            "owner",
            "legacy_publication_id",
        }
        if not changes or changes.keys() - allowed:
            raise ValueError("Invalid checkpoint fields.")
        with self.db:
            sql = ",".join(f"{k}=?" for k in changes)
            self.db.execute(
                f"UPDATE mp_jobs SET {sql},updated_at=? WHERE id=?",
                (*changes.values(), now(), job_id),
            )
            self.audit("JOB_CHECKPOINT", job_id, changes)

    def recover(self) -> int:
        # Explicit operation: only call when the previous worker is known to be dead.
        with self.db:
            cursor = self.db.execute(
                """UPDATE mp_jobs SET state=CASE WHEN mutation_started=1 THEN
                'UNKNOWN_REMOTE_STATE' ELSE 'FAILED_RETRYABLE' END,owner=NULL,
                error_category='INTERRUPTED',updated_at=? WHERE owner IS NOT NULL""",
                (now(),),
            )
            self.db.execute(
                "UPDATE mp_attempts SET status='INTERRUPTED',finished_at=? "
                "WHERE finished_at IS NULL",
                (now(),),
            )
        return cursor.rowcount

    def reserve(self, job_id: str) -> str:
        owner = uuid4().hex
        account_id = self.get("jobs", job_id)["account_id"]
        with self.db:
            cursor = self.db.execute(
                """UPDATE mp_jobs SET owner=?,state='PREPARING',attempts=attempts+1,
                updated_at=? WHERE id=? AND owner IS NULL
                AND (attempts<3 OR state='PROCESSING')
                AND state IN('READY','QUEUED','FAILED_RETRYABLE','PROCESSING')
                AND (retry_at IS NULL OR retry_at<=?)
                AND NOT EXISTS(SELECT 1 FROM mp_jobs busy
                WHERE busy.owner IS NOT NULL AND busy.account_id=?)""",
                (owner, now(), job_id, now(), account_id),
            )
            if cursor.rowcount != 1:
                raise ValueError(
                    "Job is active, terminal, uncertain, cooling down or exhausted."
                )
            job = self.get("jobs", job_id)
            self.db.execute(
                "INSERT INTO mp_attempts(id,job_id,attempt_number,status,started_at) "
                "VALUES(?,?,?,'RUNNING',?)",
                (owner, job_id, job["attempts"], now()),
            )
        return owner

    def finish(
        self,
        job_id: str,
        owner: str,
        state: str,
        category: str | None = None,
        retry_after: int = 0,
    ):
        job = self.get("jobs", job_id)
        # Bounded exponential backoff with stable jitter per job, plus Retry-After.
        delay = max(
            retry_after, 30 * 2 ** min(job["attempts"], 3) + int(job_id[:2], 16) % 15
        )
        retry_at = (datetime.now(UTC) + timedelta(seconds=delay)).isoformat()
        with self.db:
            self.db.execute(
                "UPDATE mp_jobs SET state=?,owner=NULL,error_category=?,"
                "retry_at=?,updated_at=? WHERE id=? AND owner=?",
                (
                    state,
                    category,
                    retry_at if state in {"FAILED_RETRYABLE", "PROCESSING"} else None,
                    now(),
                    job_id,
                    owner,
                ),
            )
            self.db.execute(
                "UPDATE mp_attempts SET status=?,finished_at=?,sanitized_error=?,"
                "remote_container_id=?,remote_publication_id=? WHERE id=?",
                (
                    state,
                    now(),
                    category,
                    job["remote_container_id"],
                    job["remote_id"],
                    owner,
                ),
            )
            self.audit("JOB_FINISHED", job_id, {"state": state, "category": category})

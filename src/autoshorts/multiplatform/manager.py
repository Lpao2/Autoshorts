from __future__ import annotations

import json
from dataclasses import asdict
from pathlib import Path

from autoshorts.multiplatform.media import checksum, inspect_media, validate_media
from autoshorts.multiplatform.models import JobState, PublisherError
from autoshorts.multiplatform.publishers import registry
from autoshorts.multiplatform.repository import Repository, safe_json
from autoshorts.multiplatform.schema import installed, now, stable_id


class PublicationManager:
    def __init__(self, repo: Repository, publishers=None, probe=inspect_media):
        self.repo = repo
        self.publishers = publishers or registry()
        self.probe = probe

    def register_asset(
        self,
        brand_id: str,
        path: Path,
        metadata: dict,
        *,
        ownership_confirmed: bool = False,
        manifest_ref: str | None = None,
    ) -> str:
        brand = self.repo.get("brands", brand_id)
        path = path.expanduser().resolve(strict=True)
        short = self.repo.state.short_by_path(path)
        if (
            short
            and short.publishing_channel_id
            and short.publishing_channel_id != brand["channel_ref"]
        ):
            raise ValueError("Video belongs to another brand.")
        assigned = self.repo.db.execute(
            "SELECT a.publishing_channel_id FROM orchestrator_artifact_assignments a "
            "JOIN ready_artifacts r ON r.youtube_id=a.youtube_id WHERE r.file_path=?",
            (str(path),),
        ).fetchone()
        if assigned and assigned[0] != brand["channel_ref"]:
            raise ValueError("READY master belongs to another brand.")
        if not ownership_confirmed and not assigned and not short:
            raise ValueError("Master ownership must be explicitly confirmed.")
        sha = checksum(path)
        other = self.repo.db.execute(
            "SELECT brand_id FROM mp_assets WHERE checksum=? AND brand_id<>?",
            (sha, brand_id),
        ).fetchone()
        if other:
            raise ValueError("This master is already owned by another brand.")
        identifier = stable_id("asset", f"{brand_id}:{sha}")
        facts = self.probe(path)
        with self.repo.db:
            self.repo.db.execute(
                "INSERT OR IGNORE INTO mp_assets VALUES(?,?,?,?,?,?,?,?,?)",
                (
                    identifier,
                    brand_id,
                    str(path),
                    sha,
                    safe_json(asdict(facts)),
                    manifest_ref,
                    safe_json(metadata),
                    1,
                    now(),
                ),
            )
            self.repo.audit(
                "ASSET_REGISTERED", identifier, {"brand_id": brand_id, "checksum": sha}
            )
        return identifier

    def prepare(
        self,
        asset_id: str,
        account_id: str,
        *,
        overrides: dict | None = None,
        scheduled_at: str | None = None,
    ) -> str:
        asset = self.repo.get("assets", asset_id)
        account = self.repo.get("accounts", account_id)
        brand = self.repo.get("brands", account["brand_id"])
        if asset["brand_id"] != account["brand_id"]:
            raise ValueError("Cross-brand publication is forbidden.")
        metadata = {**json.loads(asset["metadata_json"]), **(overrides or {})}
        safe_json(metadata)
        identifier = stable_id("job", f"{asset_id}:{account_id}")
        existing = self.repo.db.execute(
            "SELECT * FROM mp_jobs WHERE id=?", (identifier,)
        ).fetchone()
        if existing:
            if json.loads(existing["metadata_json"]) != metadata:
                raise ValueError(
                    "Idempotent job has different metadata; review existing job."
                )
            return identifier
        path = Path(asset["master_path"])
        if not path.is_file() or checksum(path) != asset["checksum"]:
            raise ValueError("Master missing or checksum changed.")
        report = validate_media(self.probe(path), account["platform"], metadata)
        state = JobState.READY if report.valid else JobState.BLOCKED
        legacy = self.repo.db.execute(
            "SELECT id FROM publications WHERE publishing_channel_id=? "
            "AND video_checksum=?",
            (brand["channel_ref"], asset["checksum"]),
        ).fetchone()
        with self.repo.db:
            self.repo.db.execute(
                """INSERT INTO mp_jobs(id,asset_id,account_id,state,scheduled_at,
                metadata_json,legacy_publication_id,error_category,created_at,updated_at)
                VALUES(?,?,?,?,?,?,?,?,?,?)""",
                (
                    identifier,
                    asset_id,
                    account_id,
                    state,
                    scheduled_at,
                    safe_json(metadata),
                    legacy[0] if legacy and account["platform"] == "youtube" else None,
                    "MEDIA_INVALID" if not report.valid else None,
                    now(),
                    now(),
                ),
            )
            self.repo.audit("JOB_PREPARED", identifier, asdict(report))
        return identifier

    def dry_run(self, job_id: str) -> dict:
        job = self.repo.get("jobs", job_id)
        account = self.repo.get("accounts", job["account_id"])
        asset = self.repo.get("assets", job["asset_id"])
        errors = []
        path = Path(asset["master_path"])
        if not path.is_file() or checksum(path) != asset["checksum"]:
            errors.append("Master missing or checksum mismatch.")
        else:
            errors.extend(
                validate_media(
                    self.probe(path),
                    account["platform"],
                    json.loads(job["metadata_json"]),
                ).errors
            )
        if not account["enabled"]:
            errors.append("Account disabled by rollout or operator.")
        if asset["brand_id"] != account["brand_id"]:
            errors.append("Brand mismatch.")
        if account["platform"] != "youtube":
            limit = self.repo.db.execute(
                "SELECT retry_at FROM mp_limits WHERE platform=?",
                (account["platform"],),
            ).fetchone()
            if limit and limit[0] > now():
                errors.append("Platform/app quota cooldown is active.")
            metadata = json.loads(job["metadata_json"])
            if (
                account["platform"] == "instagram"
                and metadata.get("privacy_status") != "public"
            ):
                errors.append("Instagram requires explicit public visibility review.")
            for declaration in (
                "rights_confirmed",
                "music_rights_confirmed",
                "branding_reviewed",
            ):
                if metadata.get(declaration) is not True:
                    errors.append(
                        f"Explicit destination declaration required: {declaration}."
                    )
            rollout = self.repo.rollout(account["platform"])
            if not rollout["enabled"] or not rollout["allow_real_publish"]:
                errors.append("Real publication disabled by rollout.")
        return {
            "job_id": job_id,
            "platform": account["platform"],
            "brand_id": asset["brand_id"],
            "account_id": account["id"],
            "external_id": account["external_id"],
            "checksum": asset["checksum"],
            "state": job["state"],
            "errors": errors,
            "metadata": {
                k: v
                for k, v in json.loads(job["metadata_json"]).items()
                if k
                in {
                    "title",
                    "caption",
                    "description",
                    "tags",
                    "hashtags",
                    "privacy_status",
                }
            },
        }

    def execute(self, job_id: str, *, confirm: bool = False, cancel=None) -> dict:
        if not confirm:
            return self.dry_run(job_id)
        if cancel is not None and cancel.is_set():
            raise ValueError("Operation cancelled before upload.")
        report = self.dry_run(job_id)
        if report["errors"]:
            raise ValueError("; ".join(report["errors"]))
        job = self.repo.get("jobs", job_id)
        if job["scheduled_at"] and job["scheduled_at"] > now():
            raise ValueError("Job is not due.")
        account = self.repo.get("accounts", job["account_id"])
        brand = self.repo.get("brands", account["brand_id"])
        account["legacy_channel_ref"] = brand["channel_ref"]
        asset = self.repo.get("assets", job["asset_id"])
        publisher = self.publishers[account["platform"]]
        owner = self.repo.reserve(job_id)
        try:
            profile = publisher.verify(account)
            if profile.get("external_id") != account["external_id"]:
                raise PublisherError("AUTHENTICATION_ERROR")
            job = self.repo.get("jobs", job_id)

            def checkpoint(**changes):
                if (
                    changes.get("mutation_started") == 1
                    and cancel is not None
                    and cancel.is_set()
                ):
                    raise PublisherError("CANCELLED")
                self.repo.checkpoint(job_id, **changes)

            result = publisher.publish(
                job,
                account,
                asset,
                checkpoint,
            )
            self.repo.checkpoint(
                job_id, remote_id=result.remote_id, remote_url=result.url
            )
            self.repo.finish(job_id, owner, result.state)
        except PublisherError as exc:
            if not exc.uncertain and exc.category in {
                "AUTHENTICATION_ERROR",
                "PERMISSION_DENIED",
                "RATE_LIMITED",
                "QUOTA_EXCEEDED",
            }:
                self.repo.checkpoint(job_id, mutation_started=0)
            current = self.repo.get("jobs", job_id)
            if exc.category in {"RATE_LIMITED", "QUOTA_EXCEEDED"}:
                from datetime import UTC, datetime, timedelta

                until = (
                    datetime.now(UTC) + timedelta(seconds=max(exc.retry_after, 60))
                ).isoformat()
                with self.repo.db:
                    self.repo.db.execute(
                        "INSERT INTO mp_limits VALUES(?,?,?) "
                        "ON CONFLICT(platform) DO UPDATE SET "
                        "retry_at=excluded.retry_at,"
                        "category=excluded.category",
                        (account["platform"], until, exc.category),
                    )
            if exc.uncertain or current["mutation_started"]:
                state = JobState.UNKNOWN_REMOTE_STATE
            elif exc.category in {"AUTHENTICATION_ERROR", "PERMISSION_DENIED"}:
                state = JobState.AUTH_REQUIRED
            elif exc.category == "CANCELLED":
                state = JobState.CANCELLED
            elif exc.category in {
                "RATE_LIMITED",
                "QUOTA_EXCEEDED",
                "TEMPORARY_FAILURE",
                "NETWORK_ERROR",
            }:
                state = JobState.FAILED_RETRYABLE
            else:
                state = JobState.BLOCKED
            self.repo.finish(job_id, owner, state, exc.category, exc.retry_after)
        except Exception:
            current = self.repo.get("jobs", job_id)
            state = (
                JobState.UNKNOWN_REMOTE_STATE
                if current["mutation_started"]
                else JobState.FAILED_RETRYABLE
            )
            self.repo.finish(
                job_id,
                owner,
                state,
                "UNKNOWN_REMOTE_RESULT"
                if current["mutation_started"]
                else "TEMPORARY_FAILURE",
            )
        return self.repo.get("jobs", job_id)

    def revise_metadata(self, job_id: str, overrides: dict, *, confirm: bool):
        job = self.repo.get("jobs", job_id)
        if (
            not confirm
            or job["owner"]
            or job["mutation_started"]
            or job["remote_container_id"]
        ):
            raise ValueError("Cannot revise active or remotely prepared metadata.")
        if job["state"] in {"PUBLISHED", "UNKNOWN_REMOTE_STATE", "CANCELLED"}:
            raise ValueError("Terminal or uncertain metadata is frozen.")
        metadata = {**json.loads(job["metadata_json"]), **overrides}
        with self.repo.db:
            self.repo.db.execute(
                "UPDATE mp_jobs SET metadata_json=?,state='READY',"
                "error_category=NULL,updated_at=? WHERE id=?",
                (safe_json(metadata), now(), job_id),
            )
            self.repo.audit("METADATA_REVIEWED", job_id, {"fields": list(overrides)})

    def run_due(self, *, confirm: bool = False, limit: int = 1) -> list[dict]:
        if not 1 <= limit <= 10:
            raise ValueError("Use a bounded batch of 1–10 jobs.")
        if (
            confirm
            and limit > 1
            and not self.repo.rollout("instagram")["allow_bulk_publish"]
        ):
            raise ValueError(
                "Bulk publication requires a separate explicit authorization."
            )
        results = []
        for job in self.repo.rows("jobs"):
            if len(results) >= limit:
                break
            account = self.repo.get("accounts", job["account_id"])
            if account["platform"] != "instagram" or not account["enabled"]:
                continue
            if job["state"] not in {"QUEUED", "PROCESSING"}:
                continue
            if job["scheduled_at"] and job["scheduled_at"] > now():
                continue
            if job["retry_at"] and job["retry_at"] > now():
                continue
            try:
                results.append(self.execute(job["id"], confirm=confirm))
            except (ValueError, PublisherError):
                results.append({"job_id": job["id"], "state": "NEEDS_ACTION"})
        return results

    def enqueue(self, job_id: str, *, confirm: bool):
        if not confirm or self.dry_run(job_id)["errors"]:
            raise ValueError("Review and explicit approval required before enqueue.")
        job = self.repo.get("jobs", job_id)
        if job["state"] != "READY":
            raise ValueError("Only READY jobs may be queued.")
        self.repo.checkpoint(job_id, state=JobState.QUEUED)

    def reconcile(self, job_id: str) -> dict:
        job = self.repo.get("jobs", job_id)
        if job["owner"]:
            raise ValueError("Active job cannot be reconciled concurrently.")
        account = self.repo.get("accounts", job["account_id"])
        result = self.publishers[account["platform"]].check_status(job, account)
        if result.state == JobState.PUBLISHED and result.remote_id:
            self.repo.checkpoint(
                job_id,
                state=result.state,
                remote_id=result.remote_id,
                remote_url=result.url,
                mutation_started=0,
            )
        return self.repo.get("jobs", job_id)

    def confirm_manual(self, job_id: str, remote_id: str, url: str, *, confirm: bool):
        job = self.repo.get("jobs", job_id)
        account = self.repo.get("accounts", job["account_id"])
        if account["platform"] == "youtube" or job["owner"]:
            raise ValueError(
                "YouTube or active jobs require their normal reconciliation."
            )
        if not confirm or not remote_id.strip() or not url.startswith("https://"):
            raise ValueError("Manual confirmation requires a remote ID and HTTPS URL.")
        self.repo.checkpoint(
            job_id,
            state=JobState.PUBLISHED,
            remote_id=remote_id,
            remote_url=url,
            mutation_started=0,
        )

    def release_asset(self, asset_id: str, *, confirm: bool):
        if not confirm:
            raise ValueError("Explicit release required.")
        pending = self.repo.db.execute(
            "SELECT 1 FROM mp_jobs WHERE asset_id=? AND state "
            "NOT IN('PUBLISHED','CANCELLED')",
            (asset_id,),
        ).fetchone()
        if pending:
            raise ValueError("Pending destinations still require this master.")
        with self.repo.db:
            self.repo.db.execute(
                "UPDATE mp_assets SET retained=0 WHERE id=?", (asset_id,)
            )
            self.repo.audit("ASSET_RELEASED", asset_id, {})


def observe_ready(state, publishing_channel_id: str, path: Path, metadata: dict):
    """Called by existing producer; disabled unless extension was migrated."""
    if not installed(state):
        return
    repo = Repository(state)
    brand = next(
        (b for b in repo.rows("brands") if b["channel_ref"] == publishing_channel_id),
        None,
    )
    if not brand:
        return
    manager = PublicationManager(repo)
    asset_id = manager.register_asset(
        brand["id"], path, metadata, ownership_confirmed=True
    )
    # Destination selection remains explicit; YouTube is observed, never re-uploaded.
    for account in repo.rows("accounts"):
        if account["brand_id"] == brand["id"] and account["platform"] == "youtube":
            manager.prepare(asset_id, account["id"])


def master_is_pinned(state, path: Path) -> bool:
    if not installed(state):
        return False
    for row in state.connection.execute(
        "SELECT id,master_path,retained FROM mp_assets"
    ):
        if Path(row["master_path"]).resolve() != path:
            continue
        if row["retained"]:
            return True
        if state.connection.execute(
            "SELECT 1 FROM mp_jobs WHERE asset_id=? AND state "
            "NOT IN('PUBLISHED','CANCELLED')",
            (row["id"],),
        ).fetchone():
            return True
    return False

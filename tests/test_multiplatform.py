from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import pytest

from autoshorts.automation_config import (
    AutomationConfig,
    GoogleIdentity,
    PublishingChannel,
    ThemeProfile,
)
from autoshorts.multiplatform.credentials import AccountCredentials
from autoshorts.multiplatform.manager import PublicationManager, master_is_pinned
from autoshorts.multiplatform.media import checksum, validate_media
from autoshorts.multiplatform.models import (
    JobState,
    MediaFacts,
    PublicationResult,
    PublisherError,
)
from autoshorts.multiplatform.onboarding import (
    branding_batch,
    complete_step,
    export_branding,
    export_publication,
    start_onboarding,
)
from autoshorts.multiplatform.repository import Repository, safe_json
from autoshorts.multiplatform.schema import installed, migrate, stable_id
from autoshorts.state_store import StateStore

EVIDENCE = {
    "tests": True,
    "connector": True,
    "accounts": True,
    "history": True,
    "no_critical_blocks": True,
    "note": "Synthetic validation, no external side effects",
}
FACTS = MediaFacts(
    "mov,mp4", "h264", "aac", 1080, 1920, 30, 30, 1024, 2_000_000, 128000, 48000
)


def configuration():
    identities = tuple(
        GoogleIdentity(f"google-{n}", f"Google {n}", f"synthetic-{n}@example.test")
        for n in range(4)
    )
    themes = []
    for index in range(20):
        channels = tuple(
            PublishingChannel(
                f"channel-{index}-{slot}",
                f"Brand {index} {slot}",
                slot,
                google_identity_id=identities[(index * 3 + slot - 1) % 4].identity_id,
                youtube_channel_id=f"UC{index * 3 + slot:022d}",
                brand_plan_id=stable_id("plan", f"{index}:{slot}"),
            )
            for slot in (1, 2, 3)
        )
        themes.append(
            ThemeProfile(
                f"Theme {index}",
                "Editorial prompt",
                (),
                f"theme-{index}",
                channels=channels,
            )
        )
    return AutomationConfig(tuple(themes), identities)


@pytest.fixture
def repo(tmp_path):
    with StateStore(tmp_path / "state.db") as state:
        migrate(state, configuration(), confirm=True)
        yield Repository(state)


def enable(repo, platform, stage=1, real=False):
    for n in range(1, stage + 1):
        repo.approve_stage(
            platform, n, evidence=EVIDENCE, confirm=True, real_publish=real
        )


def master(repo, tmp_path, brand_id=None):
    brand_id = brand_id or repo.rows("brands")[0]["id"]
    path = tmp_path / (brand_id + ".mp4")
    path.write_bytes(brand_id.encode())
    manager = PublicationManager(repo, probe=lambda p: FACTS)
    identifier = manager.register_asset(
        brand_id,
        path,
        {
            "title": "Approved title",
            "caption": "Caption",
            "has_promotional_branding": False,
        },
        ownership_confirmed=True,
    )
    return manager, identifier, path


def test_migration_preview_backup_idempotency_and_legacy_preserved(tmp_path):
    with StateStore(tmp_path / "db") as state:
        config = configuration()
        before = state.connection.execute(
            "SELECT count(*) FROM publications"
        ).fetchone()[0]
        report = migrate(state, config)
        assert len(report["brands"]) == 60
        assert not installed(state)
        report = migrate(state, config, confirm=True)
        assert Path(report["backup"]).is_file()
        assert Path(report["backup"]).stat().st_mode & 0o077 == 0
        assert state.schema_version == 31
        repo = Repository(state)
        identifiers = [b["id"] for b in repo.rows("brands")]
        migrate(state, config, confirm=True)
        assert [b["id"] for b in repo.rows("brands")] == identifiers
        assert len(repo.rows("accounts")) == 60
        assert len(repo.rows("groups")) == 4
        assert all(
            sum(b["group_id"] == g["id"] for b in repo.rows("brands")) == 15
            for g in repo.rows("groups")
        )
        assert state.connection.execute("PRAGMA foreign_key_check").fetchall() == []
        assert (
            state.connection.execute("SELECT count(*) FROM publications").fetchone()[0]
            == before
        )


def test_unknown_group_requires_manual_classification(tmp_path):
    from dataclasses import replace

    config = configuration()
    config = AutomationConfig(
        tuple(
            replace(
                t,
                channels=tuple(replace(c, google_identity_id=None) for c in t.channels),
            )
            for t in config.themes
        ),
        (),
    )
    with StateStore(tmp_path / "db") as state:
        report = migrate(state, config, confirm=True)
        assert all(b["group_review_required"] for b in report["brands"])
        assert all(b["group_id"] is None for b in Repository(state).rows("brands"))


@pytest.mark.parametrize("stage,maximum", [(1, 1), (2, 4), (3, 8), (4, 60)])
def test_rollout_account_caps_and_four_group_isolation(repo, stage, maximum):
    enable(repo, "instagram", stage)
    groups = repo.rows("groups")
    brands = repo.rows("brands")
    ordered = [
        b
        for i in range(15)
        for g in groups
        for b in [x for x in brands if x["group_id"] == g["id"]][i : i + 1]
    ]
    for index, brand in enumerate(ordered[:maximum]):
        repo.add_account(
            brand["id"], "instagram", external_id=f"ig-{index}", enabled=True
        )
    assert (
        len([a for a in repo.rows("accounts") if a["platform"] == "instagram"])
        == maximum
    )
    if maximum < 60:
        with pytest.raises(sqlite3.IntegrityError):
            repo.add_account(
                ordered[maximum]["id"],
                "instagram",
                external_id="over-cap",
                enabled=True,
            )


def test_disabled_rollout_and_skipping_stages_rejected(repo):
    with pytest.raises(sqlite3.IntegrityError):
        repo.add_account(repo.rows("brands")[0]["id"], "instagram", enabled=True)
    with pytest.raises(ValueError):
        repo.approve_stage("instagram", 4, evidence=EVIDENCE, confirm=True)
    with pytest.raises(ValueError):
        repo.approve_stage("instagram", 1, evidence={}, confirm=True)
    with pytest.raises(ValueError):
        repo.approve_stage(
            "tiktok", 1, evidence=EVIDENCE, confirm=True, real_publish=True
        )


def test_active_uniqueness_and_external_id_isolation(repo):
    enable(repo, "instagram", 2)
    brand = repo.rows("brands")[0]
    repo.add_account(brand["id"], "instagram", external_id="first", enabled=True)
    with pytest.raises(sqlite3.IntegrityError):
        repo.add_account(brand["id"], "instagram", external_id="second", enabled=True)
    other = repo.rows("brands")[1]
    with pytest.raises(ValueError):
        repo.add_account(other["id"], "instagram", external_id="first")


def test_master_same_bytes_multiple_platforms_and_cross_brand_blocked(repo, tmp_path):
    manager, asset_id, path = master(repo, tmp_path)
    brand = repo.rows("brands")[0]
    original = checksum(path)
    jobs = []
    for platform in ("instagram", "tiktok", "kwai", "bilibili"):
        account = repo.add_account(brand["id"], platform, username=platform)
        job = manager.prepare(asset_id, account)
        assert manager.prepare(asset_id, account) == job
        jobs.append(job)
    assert len(set(jobs)) == 4
    assert checksum(path) == original
    assert master_is_pinned(repo.state, path.resolve())
    other = repo.rows("brands")[1]
    account = repo.add_account(other["id"], "kwai", username="other")
    with pytest.raises(ValueError, match="Cross-brand"):
        manager.prepare(asset_id, account)
    with pytest.raises(ValueError, match="another brand"):
        manager.register_asset(other["id"], path, {}, ownership_confirmed=True)


def test_media_incompatibility_blocks_only_destination(repo, tmp_path):
    manager, asset_id, path = master(repo, tmp_path)
    brand = repo.rows("brands")[0]
    account = repo.add_account(brand["id"], "instagram", username="ig")
    from dataclasses import replace

    manager.probe = lambda p: replace(FACTS, audio_bitrate=192000)
    job = manager.prepare(asset_id, account)
    assert repo.get("jobs", job)["state"] == "BLOCKED"
    assert path.is_file()
    assert validate_media(FACTS, "instagram", {}).valid
    assert validate_media(FACTS, "kwai", {}).valid


class Publisher:
    def __init__(self, error=None):
        self.calls = 0
        self.error = error

    def verify(self, account):
        return {"external_id": account["external_id"]}

    def publish(self, job, account, asset, checkpoint):
        self.calls += 1
        if self.error:
            if self.error.uncertain:
                checkpoint(mutation_started=1)
            raise self.error
        checkpoint(remote_id="remote", mutation_started=0)
        return PublicationResult(
            JobState.PUBLISHED, "remote", "https://example.com/video"
        )

    def check_status(self, job, account):
        return PublicationResult(
            JobState.PUBLISHED, "remote", "https://example.com/video"
        )


def publish_job(repo, tmp_path, publisher):
    manager, asset_id, path = master(repo, tmp_path)
    enable(repo, "instagram", real=True)
    account = repo.add_account(
        repo.rows("brands")[0]["id"], "instagram", external_id="ig", enabled=True
    )
    manager.publishers["instagram"] = publisher
    return (
        manager,
        manager.prepare(
            asset_id,
            account,
            overrides={
                "privacy_status": "public",
                "rights_confirmed": True,
                "music_rights_confirmed": True,
                "branding_reviewed": True,
            },
        ),
        path,
    )


def test_real_publish_requires_explicit_confirmation_and_never_duplicates(
    repo, tmp_path
):
    publisher = Publisher()
    manager, job, path = publish_job(repo, tmp_path, publisher)
    manager.execute(job)
    assert publisher.calls == 0
    assert manager.execute(job, confirm=True)["state"] == "PUBLISHED"
    with pytest.raises(ValueError):
        manager.execute(job, confirm=True)
    assert publisher.calls == 1
    assert len(repo.rows("attempts")) == 1


@pytest.mark.parametrize(
    "category,uncertain,state",
    [
        ("AUTHENTICATION_ERROR", False, "AUTH_REQUIRED"),
        ("RATE_LIMITED", False, "FAILED_RETRYABLE"),
        ("NETWORK_ERROR", True, "UNKNOWN_REMOTE_STATE"),
        ("MEDIA_INVALID", False, "BLOCKED"),
    ],
)
def test_error_categories_and_ambiguous_uploads(
    repo, tmp_path, category, uncertain, state
):
    publisher = Publisher(
        PublisherError(category, uncertain=uncertain, retry_after=120)
    )
    manager, job, path = publish_job(repo, tmp_path, publisher)
    result = manager.execute(job, confirm=True)
    assert result["state"] == state
    with pytest.raises(ValueError):
        manager.execute(job, confirm=True)
    assert publisher.calls == 1
    assert len(repo.rows("attempts")) == 1


def test_crash_recovery_preserves_checkpoint_and_blocks_reupload(repo, tmp_path):
    manager, job, path = publish_job(repo, tmp_path, Publisher())
    repo.reserve(job)
    repo.checkpoint(job, mutation_started=1, remote_container_id="container")
    with pytest.raises(ValueError):
        repo.reserve(job)
    assert repo.recover() == 1
    assert repo.get("jobs", job)["state"] == "UNKNOWN_REMOTE_STATE"
    assert repo.get("jobs", job)["remote_container_id"] == "container"
    assert manager.reconcile(job)["state"] == "PUBLISHED"


def test_export_and_onboarding_never_expose_credentials_or_claim_published(
    repo, tmp_path
):
    manager, asset_id, path = master(repo, tmp_path)
    brand = repo.rows("brands")[0]
    account = repo.add_account(brand["id"], "kwai", username="test")
    session = start_onboarding(repo, brand["id"], "kwai")
    complete_step(repo, session["id"], "CREATED", confirmed=True)
    assert repo.get("accounts", account)["connection_status"] == "NEEDS_CONFIGURATION"
    with pytest.raises(ValueError):
        complete_step(repo, session["id"], "READY", confirmed=True)
    setup = export_branding(repo, brand["id"], "kwai", tmp_path / "branding")
    assert (
        json.loads((setup / "setup.json").read_text())["username_availability"]
        == "UNVERIFIED"
    )
    job = manager.prepare(asset_id, account)
    package = export_publication(repo, job, tmp_path / "exports")
    assert checksum(package / "master.mp4") == checksum(path)
    assert repo.get("jobs", job)["state"] == "MANUAL_ACTION_REQUIRED"
    assert "credentials_ref" not in (package / "publication.json").read_text()
    with pytest.raises(ValueError):
        manager.release_asset(asset_id, confirm=True)
    manager.confirm_manual(job, "id", "https://kwai.com/video/test", confirm=True)
    manager.release_asset(asset_id, confirm=True)
    assert not master_is_pinned(repo.state, path.resolve())


def test_branding_batch_is_gated(repo, tmp_path):
    group = repo.rows("groups")[0]
    with pytest.raises(ValueError):
        branding_batch(repo, "kwai", group["id"], tmp_path)
    enable(repo, "kwai", 4)
    assert len(branding_batch(repo, "kwai", group["id"], tmp_path)["results"]) == 15


def test_file_credentials_explicit_atomic_and_0600(tmp_path):
    with pytest.raises(ValueError):
        AccountCredentials(backend="file")
    store = AccountCredentials(backend="file", root=tmp_path / "secrets")
    ref = store.write("account-1", {"access_token": "secret"})
    assert store.read(ref)["access_token"] == "secret"
    assert (tmp_path / "secrets" / "account-1.json").stat().st_mode & 0o077 == 0
    with pytest.raises(ValueError):
        safe_json({"nested": {"access_token": "secret"}})


def test_60_brands_300_destinations_persist_independently(repo, tmp_path):
    for platform in ("instagram", "tiktok", "kwai", "bilibili"):
        enable(repo, platform, 4)
    manager = PublicationManager(repo, probe=lambda p: FACTS)
    for index, brand in enumerate(repo.rows("brands")):
        path = tmp_path / f"{index}.mp4"
        path.write_bytes(f"master {index}".encode())
        asset = manager.register_asset(
            brand["id"],
            path,
            {"title": str(index), "has_promotional_branding": False},
            ownership_confirmed=True,
        )
        for platform in ("instagram", "tiktok", "kwai", "bilibili"):
            repo.add_account(
                brand["id"], platform, external_id=f"{platform}-{index}", enabled=True
            )
        for account in repo.rows("accounts"):
            if account["brand_id"] == brand["id"]:
                manager.prepare(asset, account["id"])
    assert len(repo.rows("accounts")) == 300
    assert len(repo.rows("jobs")) == 300
    assert len(repo.rows("assets")) == 60
    assert repo.db.execute("PRAGMA foreign_key_check").fetchall() == []

import sqlite3
import threading

import pytest
from test_multiplatform import FACTS, Publisher, configuration, master, publish_job
from test_render_integration import synthetic_video  # noqa: F401

from autoshorts.multiplatform.delivery import resolve_request, signed_url
from autoshorts.multiplatform.manager import PublicationManager
from autoshorts.multiplatform.media import inspect_media
from autoshorts.multiplatform.repository import Repository
from autoshorts.multiplatform.schema import migrate
from autoshorts.state_store import StateStore


@pytest.fixture
def repo(tmp_path):
    with StateStore(tmp_path / "state.db") as state:
        migrate(state, configuration(), confirm=True)
        yield Repository(state)


def test_delivery_is_expiring_scoped_revocable_and_has_no_directory_browsing(
    repo, tmp_path, monkeypatch
):
    from urllib.parse import urlparse

    manager, asset, path = master(repo, tmp_path)
    account = repo.add_account(repo.rows("brands")[0]["id"], "instagram", username="ig")
    job = manager.prepare(asset, account)
    monkeypatch.setenv("AUTOSHORTS_MP_DELIVERY_SECRET", "x" * 40)
    url = signed_url(job, "https://media.example.test")
    assert resolve_request(repo.state.path, urlparse(url).path) == path.resolve()
    with pytest.raises(ValueError):
        resolve_request(repo.state.path, "/../../etc/passwd")
    with pytest.raises(ValueError):
        resolve_request(repo.state.path, urlparse(url).path[:-1] + "z")
    repo.checkpoint(job, state="PUBLISHED")
    with pytest.raises(ValueError):
        resolve_request(repo.state.path, urlparse(url).path)
    assert path.is_file()


def test_missing_or_modified_master_blocks_all_network(repo, tmp_path):
    publisher = Publisher()
    manager, job, path = publish_job(repo, tmp_path, publisher)
    path.write_bytes(b"tampered")
    with pytest.raises(ValueError):
        manager.execute(job, confirm=True)
    path.unlink()
    with pytest.raises(ValueError):
        manager.execute(job, confirm=True)
    assert publisher.calls == 0


def test_cancel_before_upload_has_no_remote_side_effect(repo, tmp_path):
    publisher = Publisher()
    manager, job, path = publish_job(repo, tmp_path, publisher)
    event = threading.Event()
    event.set()
    with pytest.raises(ValueError):
        manager.execute(job, confirm=True, cancel=event)
    assert publisher.calls == 0
    assert repo.rows("attempts") == []


def test_database_lock_cannot_partially_create_account(repo):
    before = len(repo.rows("accounts"))
    repo.db.execute("PRAGMA busy_timeout=1")
    with sqlite3.connect(repo.state.path) as other:
        other.execute("BEGIN IMMEDIATE")
        with pytest.raises(sqlite3.OperationalError):
            repo.add_account(repo.rows("brands")[0]["id"], "kwai", username="test")
        other.rollback()
    assert len(repo.rows("accounts")) == before


def test_unknown_remote_state_cannot_be_revised_or_enqueued(repo, tmp_path):
    manager, job, path = publish_job(repo, tmp_path, Publisher())
    repo.checkpoint(job, state="UNKNOWN_REMOTE_STATE", mutation_started=1)
    with pytest.raises(ValueError):
        manager.revise_metadata(job, {"caption": "changed"}, confirm=True)
    with pytest.raises(ValueError):
        manager.enqueue(job, confirm=True)
    from autoshorts.multiplatform.onboarding import export_publication

    with pytest.raises(ValueError):
        export_publication(repo, job, tmp_path / "exports")


def test_non_youtube_runner_is_opt_in(monkeypatch):
    from autoshorts.scheduler_cli import run_multiplatform_opt_in

    monkeypatch.delenv("AUTOSHORTS_MP_RUNNER_ENABLED", raising=False)
    run_multiplatform_opt_in(object(), object())


def test_account_lock_prevents_parallel_uploads_of_different_jobs(repo, tmp_path):
    manager, job, path = publish_job(repo, tmp_path, Publisher())
    account_id = repo.get("jobs", job)["account_id"]
    brand_id = repo.get("accounts", account_id)["brand_id"]
    another = tmp_path / "another.mp4"
    another.write_bytes(b"second master")
    asset = manager.register_asset(brand_id, another, {}, ownership_confirmed=True)
    second = manager.prepare(asset, account_id)
    repo.reserve(job)
    with pytest.raises(ValueError):
        repo.reserve(second)


def test_profile_urls_do_not_accept_secrets_or_unofficial_hosts(repo):
    brand_id = repo.rows("brands")[0]["id"]
    for url in (
        "https://instagram.com/profile?access_token=secret",
        "https://evil.test/profile",
    ):
        with pytest.raises(ValueError):
            repo.add_account(brand_id, "instagram", username="test", profile_url=url)


def test_legacy_youtube_adapter_does_not_upload_again_and_preserves_brand_plan(
    tmp_path,
):
    from test_media_retention import _publication

    from autoshorts.media_retention import PublishedMediaRetention
    from autoshorts.multiplatform.publishers import YouTubePublisher

    service, state, path, publication_id = _publication(tmp_path)
    try:
        plan_id = state.publication(publication_id).brand_plan_id
        migrate(state, service.config, confirm=True)
        repo = Repository(state)
        brand = repo.rows("brands")[0]
        assert brand["id"] == plan_id
        manager = PublicationManager(repo, probe=lambda p: FACTS)
        asset = manager.register_asset(
            brand["id"], path, {"title": "Retention test"}, ownership_confirmed=True
        )
        account = repo.rows("accounts")[0]
        job = manager.prepare(asset, account["id"])
        service.upload_approved(publication_id)
        manager.publishers["youtube"] = YouTubePublisher(service, None)
        assert manager.reconcile(job)["state"] == "PUBLISHED"
        assert len(state.publication_attempts(publication_id)) == 1
        assert (
            PublishedMediaRetention(state, tmp_path).cleanup(publication_id).removed
            == ()
        )
        manager.release_asset(asset, confirm=True)
        assert PublishedMediaRetention(state, tmp_path).cleanup(
            publication_id
        ).removed == (path.resolve(),)
    finally:
        state.close()


def test_real_ffprobe_reads_existing_master_without_reencoding(synthetic_video):  # noqa: F811
    from autoshorts.multiplatform.media import checksum

    before = checksum(synthetic_video)
    facts = inspect_media(synthetic_video)
    assert facts.video_codec == "h264"
    assert facts.audio_codec == "aac"
    assert facts.audio_sample_rate == 48000
    assert checksum(synthetic_video) == before


def test_one_account_failure_does_not_block_another_brand(repo, tmp_path):
    from test_multiplatform import enable

    from autoshorts.multiplatform.models import PublisherError

    enable(repo, "instagram", 2, real=True)
    manager = PublicationManager(repo, probe=lambda p: FACTS)
    brands = repo.rows("brands")[:2]
    jobs = []
    for index, brand in enumerate(brands):
        path = tmp_path / f"master-{index}.mp4"
        path.write_bytes(str(index).encode())
        asset = manager.register_asset(
            brand["id"], path, {"title": "Test"}, ownership_confirmed=True
        )
        account = repo.add_account(
            brand["id"], "instagram", external_id=str(index), enabled=True
        )
        jobs.append(
            manager.prepare(
                asset,
                account,
                overrides={
                    "privacy_status": "public",
                    "rights_confirmed": True,
                    "music_rights_confirmed": True,
                    "branding_reviewed": True,
                },
            )
        )
    manager.publishers["instagram"] = Publisher(PublisherError("AUTHENTICATION_ERROR"))
    assert manager.execute(jobs[0], confirm=True)["state"] == "AUTH_REQUIRED"
    manager.publishers["instagram"] = Publisher()
    assert manager.execute(jobs[1], confirm=True)["state"] == "PUBLISHED"

import json

import pytest
from test_worker_delivery import bundle
from test_youtube_publishing import configured_service

from autoshorts.creative_publishing import publish_delivery


class PublicUploader:
    def __init__(self, failure=None):
        self.calls = 0
        self.failure = failure

    def upload(self, credentials, path, metadata):
        self.calls += 1
        assert metadata.privacy_status == "public"
        if self.failure:
            raise self.failure
        return "public-test-id"


def verified(service, publication):
    assert publication.youtube_channel_id == "UC-A"
    return dict(privacy_status=publication.privacy_status, youtube_channel_id="UC-A")


def test_default_only_imports_for_review(tmp_path):
    service, state, channel, _, video, uploader, _ = configured_service(tmp_path)
    try:
        path, _ = bundle(tmp_path, video, channel)
        result = publish_delivery(path, service)
        assert result["status"] == "READY_FOR_REVIEW"
        assert (
            uploader.calls == 0 and state.publications()[0].privacy_status == "private"
        )
    finally:
        state.close()


def test_explicit_public_upload_is_idempotent_after_metadata_revision(tmp_path):
    uploader = PublicUploader()
    service, state, channel, _, video, _, _ = configured_service(
        tmp_path, uploader=uploader
    )
    try:
        path, _ = bundle(tmp_path, video, channel)
        first = publish_delivery(path, service, publish_public=True, verifier=verified)
        second = publish_delivery(path, service, publish_public=True, verifier=verified)
        assert first["publication_id"] == second["publication_id"]
        assert first["publication_confirmed"] and first["privacy_status"] == "public"
        assert len(state.publications()) == uploader.calls == 1
        assert state.scheduler_jobs() == ()
    finally:
        state.close()


def test_verification_disconnect_does_not_repeat_upload(tmp_path):
    uploader = PublicUploader()
    service, state, channel, _, video, _, _ = configured_service(
        tmp_path, uploader=uploader
    )
    try:
        path, _ = bundle(tmp_path, video, channel)

        def disconnected(*a):
            raise TimeoutError("verification connection lost")

        with pytest.raises(TimeoutError):
            publish_delivery(path, service, publish_public=True, verifier=disconnected)
        receipt = json.loads((path.parent / "publishing-receipt.json").read_text())
        assert receipt["remote_video_id"] == "public-test-id"
        assert publish_delivery(path, service, publish_public=True, verifier=verified)[
            "publication_confirmed"
        ]
        assert uploader.calls == 1
    finally:
        state.close()


def test_uncertain_upload_is_not_retried(tmp_path):
    uploader = PublicUploader(RuntimeError("connection lost during upload"))
    service, state, channel, _, video, _, _ = configured_service(
        tmp_path, uploader=uploader
    )
    try:
        path, _ = bundle(tmp_path, video, channel)
        with pytest.raises(RuntimeError):
            publish_delivery(path, service, publish_public=True, verifier=verified)
        with pytest.raises(RuntimeError, match="uncertain"):
            publish_delivery(path, service, publish_public=True, verifier=verified)
        assert uploader.calls == 1
        assert state.publications()[0].status.value == "UPLOAD_UNCERTAIN"
    finally:
        state.close()


def test_forced_private_is_not_reported_as_public_or_uploaded_twice(tmp_path):
    uploader = PublicUploader()
    service, state, channel, _, video, _, _ = configured_service(
        tmp_path, uploader=uploader
    )
    try:
        path, _ = bundle(tmp_path, video, channel)
        for _ in range(2):
            with pytest.raises(RuntimeError, match="privacy differs"):
                publish_delivery(
                    path,
                    service,
                    publish_public=True,
                    verifier=lambda *a: dict(privacy_status="private"),
                )
        assert uploader.calls == 1
        receipt = json.loads((path.parent / "publishing-receipt.json").read_text())
        assert (
            not receipt["publication_confirmed"]
            and receipt["privacy_status"] == "private"
        )
    finally:
        state.close()


def test_private_and_public_are_mutually_exclusive(tmp_path):
    with pytest.raises(ValueError):
        publish_delivery(
            tmp_path / "missing", None, upload_private=True, publish_public=True
        )


def posting_config(service, state, channel):
    from autoshorts.editorial_sources import TimingPolicy

    market = state.theme_market_profile(
        service.config.themes[0].output_subdirectory, "youtube", "BR", "pt-BR"
    )
    posting = state.save_theme_posting_profile(
        theme_market_profile_id=market.profile_id,
        timezone="America/Sao_Paulo",
        timing_policy=TimingPolicy.SCHEDULED,
    )
    state.replace_posting_windows(
        posting.posting_profile_id,
        (
            (
                1,
                "20:00",
                "21:00",
                ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"),
                False,
                True,
            ),
        ),
    )


def test_schedule_uses_existing_cadence_without_upload_and_is_idempotent(tmp_path):
    service, state, channel, _, video, uploader, _ = configured_service(tmp_path)
    try:
        posting_config(service, state, channel)
        path, _ = bundle(tmp_path, video, channel)
        first = publish_delivery(path, service, schedule=True)
        second = publish_delivery(path, service, schedule=True)
        assert first["scheduler_job_id"] == second["scheduler_job_id"]
        assert len(state.scheduler_jobs()) == 1 and uploader.calls == 0
        assert first["status"] == "SCHEDULED"
        assert first["scheduler_timezone"] == "America/Sao_Paulo"
        assert state.publication(first["publication_id"]).privacy_status == "public"
        assert state.scheduler_jobs()[0].publishing_channel_id == channel.channel_id
        with pytest.raises(ValueError, match="scheduler"):
            publish_delivery(path, service, publish_public=True)
        assert uploader.calls == 0
    finally:
        state.close()


def test_missing_schedule_does_not_approve_or_upload(tmp_path):
    service, state, channel, _, video, uploader, _ = configured_service(tmp_path)
    try:
        path, _ = bundle(tmp_path, video, channel)
        with pytest.raises(KeyError):
            publish_delivery(path, service, schedule=True)
        assert len(state.publications()) == 1
        assert state.publications()[0].status.value == "READY_FOR_REVIEW"
        assert not state.scheduler_jobs() and uploader.calls == 0
    finally:
        state.close()


def test_schedule_rejects_upload_intent_conflict(tmp_path):
    with pytest.raises(ValueError):
        publish_delivery(tmp_path / "absent", None, schedule=True, publish_public=True)


def test_schedule_recovers_after_receipt_write_failure_without_duplicate(
    tmp_path, monkeypatch
):
    from autoshorts import creative_publishing as module

    service, state, channel, _, video, uploader, _ = configured_service(tmp_path)
    try:
        posting_config(service, state, channel)
        path, _ = bundle(tmp_path, video, channel)
        real_atomic = module.atomic

        def disconnected(path, value):
            if value.get("scheduler_job_id"):
                raise OSError("receipt connection lost")
            real_atomic(path, value)

        monkeypatch.setattr(module, "atomic", disconnected)
        with pytest.raises(OSError):
            module.publish_delivery(path, service, schedule=True)
        monkeypatch.setattr(module, "atomic", real_atomic)
        recovered = module.publish_delivery(path, service, schedule=True)
        assert recovered["status"] == "SCHEDULED"
        assert len(state.publications()) == len(state.scheduler_jobs()) == 1
        assert uploader.calls == 0
    finally:
        state.close()

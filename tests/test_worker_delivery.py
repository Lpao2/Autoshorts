import json
from dataclasses import asdict
from pathlib import Path

import pytest
from test_youtube_publishing import configured_service

from autoshorts.state_store import PublicationStatus
from autoshorts.worker_delivery import checksum, import_delivery, load_manifest
from autoshorts.youtube_publishing import PublicationMetadata


def bundle(tmp_path, video, channel, youtube="UC-A"):
    root = tmp_path / "bundle"
    root.mkdir()
    (root / "video.mp4").write_bytes(video.read_bytes())
    (root / "capa.png").write_bytes(b"\x89PNG\r\n\x1a\n" + b"cover")
    metadata = asdict(
        PublicationMetadata(
            "Engrenagens teste", category_id="28", category_name="Science & Technology"
        )
    )
    metadata = json.loads(json.dumps(metadata))
    files = {
        "video": "video.mp4",
        "cover": "capa.png",
        "metadata": "metadata.json",
        "timeline": "timeline.json",
        "quality": "qa-video.json",
        "speech_quality": "qa-narracao.json",
    }
    quality = {
        "passed": True,
        "checks": {"decode": True},
        "sha256": checksum(root / "video.mp4"),
        "duration": 30.0,
    }
    for name, data in [
        ("metadata.json", metadata),
        ("timeline.json", {"frases": []}),
        ("qa-video.json", quality),
        ("qa-narracao.json", {"passed": True}),
    ]:
        (root / name).write_text(json.dumps(data))
    manifest = dict(
        schema_version=1,
        job_id="episode-1",
        channel_id=channel.channel_id,
        youtube_channel_id=youtube,
        pipeline="maquina-preguica-3d",
        topic_id="gears",
        status="validated",
        attempt=1,
        worker_id="LpaoLINUX",
        started_at="2026-11-04T12:00:00Z",
        completed_at="2026-11-04T12:01:00Z",
        output_files=files,
        checksums={role: checksum(root / name) for role, name in files.items()},
        metadata=metadata,
        quality_result=quality,
        error=None,
    )
    path = root / "manifest.json"
    path.write_text(json.dumps(manifest))
    return path, manifest


def test_import_is_review_only_idempotent_and_recovers_receipt(tmp_path):
    service, state, channel, _, video, uploader, connection = configured_service(
        tmp_path
    )
    try:
        path, manifest = bundle(tmp_path, video, channel)
        receipt = import_delivery(path, service)
        assert receipt["status"] == PublicationStatus.READY_FOR_REVIEW.value
        assert receipt["upload_performed"] is False
        assert len(state.publications()) == 1
        staged = Path(receipt["delivery_dir"])
        assert (staged / "capa.png").is_file()
        (
            staged / "receipt.json"
        ).unlink()  # Simulate crash after publication DB commit.
        repeated = import_delivery(path, service)
        assert repeated["publication_id"] == receipt["publication_id"]
        assert len(state.publications()) == 1
        assert (staged / "receipt.json").is_file()
        assert uploader.calls == 0 and connection.verify_calls == 0
        assert state.scheduler_jobs() == ()
        manifest["job_id"] = "episode-2"
        path.write_text(json.dumps(manifest))
        assert (
            import_delivery(path, service)["publication_id"]
            == receipt["publication_id"]
        )
        assert len(state.publications()) == 1
    finally:
        state.close()


def test_rejects_job_identity_reuse_even_when_file_checksums_match(tmp_path):
    service, state, channel, _, video, _, _ = configured_service(tmp_path)
    try:
        path, manifest = bundle(tmp_path, video, channel)
        import_delivery(path, service)
        manifest["attempt"] = 2
        path.write_text(json.dumps(manifest))
        with pytest.raises(ValueError, match="different immutable delivery"):
            import_delivery(path, service)
        assert len(state.publications()) == 1
    finally:
        state.close()


def test_invalid_payload_does_not_create_a_review_or_upload(tmp_path):
    service, state, channel, _, video, uploader, _ = configured_service(tmp_path)
    try:
        path, manifest = bundle(tmp_path, video, channel)
        (path.parent / "video.mp4").write_bytes(b"incomplete")
        with pytest.raises(ValueError, match="checksum"):
            import_delivery(path, service)
        assert state.publications() == () and uploader.calls == 0
        (path.parent / "video.mp4").write_bytes(video.read_bytes())
        manifest["youtube_channel_id"] = "UC-WRONG"
        path.write_text(json.dumps(manifest))
        with pytest.raises(ValueError, match="different YouTube channel"):
            import_delivery(path, service)
        assert state.publications() == ()
    finally:
        state.close()


@pytest.mark.parametrize(
    "mutation",
    [
        lambda m: m.update(schema_version=2),
        lambda m: m["output_files"].update(video="../video.mp4"),
        lambda m: m["quality_result"].update(passed=False),
    ],
)
def test_manifest_validation_rejects_unsafe_or_unqualified_outputs(tmp_path, mutation):
    service, state, channel, _, video, _, _ = configured_service(tmp_path)
    try:
        path, manifest = bundle(tmp_path, video, channel)
        mutation(manifest)
        path.write_text(json.dumps(manifest))
        with pytest.raises(ValueError):
            load_manifest(path)
    finally:
        state.close()

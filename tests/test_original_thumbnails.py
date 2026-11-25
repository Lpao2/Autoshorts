import json
from types import SimpleNamespace
from unittest.mock import Mock

from autoshorts.original_thumbnails import apply_cover


IDENTITY = {"publication_id": 1, "video_id": "example0001", "youtube_channel_id": "UC1", "cover_sha256": "a" * 64}
THUMBNAIL = {"shortsAspectRatio": {"url": "https://i.ytimg.com/vi/example0001/shorts.jpg", "width": 576, "height": 1024}}


def video(processing, thumbnails=None):
    return {
        "id": IDENTITY["video_id"],
        "snippet": {"channelId": "UC1", "thumbnails": thumbnails or {}},
        "processingDetails": {"processingStatus": processing},
    }


def test_wait_for_processing_then_apply_once_and_confirm(tmp_path):
    receipt = tmp_path / "thumbnail.json"
    read = Mock(side_effect=[video("processing"), video("succeeded"), video("succeeded", THUMBNAIL)])
    upload = Mock(return_value={"items": [THUMBNAIL]})
    assert apply_cover(receipt, IDENTITY, read, upload, now=0) == "WAITING_PROCESSING"
    upload.assert_not_called()
    assert apply_cover(receipt, IDENTITY, read, upload, now=90) == "WAITING_CONFIRMATION"
    assert apply_cover(receipt, IDENTITY, read, upload, now=120) == "VERIFIED"
    assert apply_cover(receipt, IDENTITY, read, upload, now=210) == "VERIFIED"
    upload.assert_called_once()
    assert json.loads(receipt.read_text())["url"] == THUMBNAIL["shortsAspectRatio"]["url"]


def test_do_not_replace_manually_selected_cover_or_write_to_another_channel(tmp_path):
    upload = Mock()
    for i, (item, status) in enumerate([
        (video("succeeded", THUMBNAIL), "EXISTING_CUSTOM_COVER"),
        ({**video("succeeded"), "contentDetails": {"hasCustomThumbnail": True}}, "EXISTING_CUSTOM_COVER"),
        ({**video("succeeded"), "snippet": {"channelId": "other"}}, "WRONG_REMOTE_IDENTITY"),
    ]):
        assert apply_cover(tmp_path / f"{i}.json", IDENTITY, Mock(return_value=item), upload, now=0) == status
    upload.assert_not_called()


def test_uncertain_commit_is_never_replayed(tmp_path):
    receipt = tmp_path / "thumbnail.json"
    read = Mock(return_value=video("succeeded"))
    upload = Mock(side_effect=TimeoutError)
    assert apply_cover(receipt, IDENTITY, read, upload, now=0) == "NEEDS_RECONCILIATION"
    assert apply_cover(receipt, IDENTITY, read, upload, now=100) == "NEEDS_RECONCILIATION"
    upload.assert_called_once()


def test_permission_rejection_is_recorded_and_retried_only_on_request(tmp_path):
    receipt = tmp_path / "thumbnail.json"
    read = Mock(return_value=video("succeeded"))
    denial = RuntimeError("raw provider error")
    denial.resp = SimpleNamespace(status=403)
    denial.content = json.dumps({"error": {
        "message": "The authenticated user does not have permissions to upload custom thumbnails.",
        "errors": [{"reason": "forbidden"}],
    }})
    upload = Mock(side_effect=[denial, {"items": [THUMBNAIL]}])

    assert apply_cover(receipt, IDENTITY, read, upload, now=0) == "REJECTED"
    state = json.loads(receipt.read_text())
    assert state["http_status"] == 403
    assert state["error_reason"] == "forbidden"
    assert state["error_category"] == "CUSTOM_THUMBNAIL_PERMISSION"
    assert "message" not in state
    assert apply_cover(receipt, IDENTITY, read, upload, now=60) == "REJECTED"
    upload.assert_called_once()
    assert apply_cover(receipt, IDENTITY, read, upload, now=120, retry_rejected=True) == "WAITING_CONFIRMATION"
    assert upload.call_count == 2
    assert "http_status" not in json.loads(receipt.read_text())

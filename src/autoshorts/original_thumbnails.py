"""Apply future AutoShorts covers after YouTube confirms video processing."""
import argparse
import json
import re
import time
from pathlib import Path
from urllib.parse import urlsplit

from autoshorts.automation_store import AutomationStore
from autoshorts.creative.remote.common import atomic_write, file_lock, json_bytes
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.library_cover import inspect
from autoshorts.original_publisher import targets
from autoshorts.state_store import StateStore
from autoshorts.worker_delivery import load_manifest
from autoshorts.youtube_oauth import YouTubeConnectionService

DATA = Path("/srv/autoshorts/data")
DELIVERIES = DATA / "worker-deliveries"
RECEIPT = "thumbnail-receipt.json"
PENDING = {"WAITING_PROCESSING", "WAITING_CONFIRMATION"}


def vertical(thumbnails):
    value = thumbnails.get("shortsAspectRatio", {})
    url = value.get("url") if isinstance(value, dict) else None
    return url if isinstance(url, str) and urlsplit(url).scheme == "https" else None


def rejection_detail(error):
    """Record provider codes without retaining the raw API error or request."""
    content = getattr(error, "content", None)
    if not isinstance(content, (bytes, str)) or len(content) > 32768:
        return {}
    try:
        payload = json.loads(content)["error"]
        reason = payload["errors"][0]["reason"]
    except (ValueError, KeyError, IndexError, TypeError):
        return {}
    if not isinstance(reason, str) or not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]{0,63}", reason):
        return {}
    detail = {"error_reason": reason}
    message = payload.get("message", "")
    if reason == "forbidden" and isinstance(message, str) and (
        "does not have permissions to upload" in message.casefold()
        or "doesn't have permissions to upload" in message.casefold()
    ):
        detail["error_category"] = "CUSTOM_THUMBNAIL_PERMISSION"
    return detail


def apply_cover(receipt, identity, read_video, upload, *, now, retry_rejected=False):
    """Journal one write, then confirm the 9:16 entry via videos.list."""
    state = json.loads(receipt.read_text()) if receipt.is_file() else identity.copy()
    if any(state.get(key) != value for key, value in identity.items()):
        raise ValueError("Thumbnail receipt identity changed")

    def save(status, **details):
        state.update(status=status, **details)
        atomic_write(receipt, json_bytes(state))
        return status

    status = state.get("status")
    if status == "UPLOAD_STARTED":
        return save("NEEDS_RECONCILIATION")
    retry = retry_rejected and status == "REJECTED" and state.get("http_status") in (403, 429)
    if status is not None and status not in PENDING and not retry:
        return status
    if state.get("next_poll", 0) > now and not retry:
        return status

    polls = state.get("polls", 0) + 1
    waiting = "WAITING_CONFIRMATION" if status == "WAITING_CONFIRMATION" else "WAITING_PROCESSING"

    def wait():
        if retry:
            return status
        return save(waiting if polls < 40 else "NEEDS_REVIEW", polls=polls, next_poll=now + 90)

    try:
        item = read_video()
    except Exception:
        return wait()
    if item is None:
        return wait()
    snippet = item.get("snippet", {})
    if item.get("id") != identity["video_id"] or snippet.get("channelId") != identity["youtube_channel_id"]:
        return save("WRONG_REMOTE_IDENTITY")
    remote_url = vertical(snippet.get("thumbnails", {}))
    if status == "WAITING_CONFIRMATION":
        if remote_url:
            expected_url = state.get("uploaded_url")
            if not expected_url or urlsplit(expected_url).path == urlsplit(remote_url).path:
                return save("VERIFIED", url=remote_url)
        return wait()

    processing = item.get("processingDetails", {}).get("processingStatus")
    if processing in ("failed", "terminated"):
        return save("PROCESSING_FAILED")
    if processing != "succeeded":
        return wait()
    if remote_url:
        return save("EXISTING_CUSTOM_COVER", url=remote_url)
    if item.get("contentDetails", {}).get("hasCustomThumbnail") is True:
        return save("EXISTING_CUSTOM_COVER")
    if retry:
        state["retried_at"] = now
        for key in ("http_status", "error_reason", "error_category"):
            state.pop(key, None)
    save("UPLOAD_STARTED")
    try:
        response = upload()
        uploaded_url = next((url for item in response.get("items", []) if (url := vertical(item))), None)
    except Exception as error:
        code = getattr(getattr(error, "resp", None), "status", None)
        if code in (400, 401, 403, 404, 429):
            return save("REJECTED", http_status=code, **rejection_detail(error))
        return save("NEEDS_RECONCILIATION")
    return save("WAITING_CONFIRMATION", uploaded_url=uploaded_url, polls=0, next_poll=now + 30)


def eligible_cover(publication):
    root = publication.video_path.parent
    if root.parent != DELIVERIES or not re.fullmatch(r"original-[a-f0-9]{24}", root.name) or root.is_symlink():
        return None
    path = root / "manifest.json"
    if not path.is_file():
        return None
    manifest = json.loads(path.read_text())
    proof = manifest.get("quality_result", {}).get("cover_delivery")
    if not proof or proof.get("version") != 1:
        return None
    manifest = load_manifest(path)
    cover = root / manifest["output_files"]["cover"]
    if (
        manifest["channel_id"] != publication.publishing_channel_id
        or manifest["youtube_channel_id"] != publication.youtube_channel_id
        or manifest["checksums"]["video"] != publication.video_checksum
        or root / manifest["output_files"]["video"] != publication.video_path
        or proof != {"version": 1, **inspect(cover)}
    ):
        raise ValueError("Cover delivery is stale or belongs to another publication")
    return cover, proof["sha256"]


def main():
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--retry-rejected", type=int, metavar="PUBLICATION_ID",
                        help="Retry a confirmed HTTP 403 or 429 for one publication")
    arguments = parser.parse_args()
    retry = arguments.retry_rejected is not None
    config = AutomationStore(Path("/srv/autoshorts/config/automation.local.json")).load()
    with file_lock(DATA / ".original-thumbnails.lock"), StateStore(DATA / "autoshorts.db") as state:
        if state.scheduler_settings().global_paused:
            print("Original thumbnail delivery paused")
            return
        channels = targets(config)
        connection = YouTubeConnectionService(config, state, FilesystemCredentialStore())
        attempted = 0
        for publication in state.publications():
            if retry and publication.publication_id != arguments.retry_rejected:
                continue
            remote_id = publication.remote_video_id
            if (publication.status.value != "PUBLISHED" or publication.publishing_channel_id not in channels
                    or not remote_id or not re.fullmatch(r"[\w-]{11}", remote_id, re.ASCII)):
                continue
            receipt = publication.video_path.parent / RECEIPT
            try:
                now = time.time()
                if receipt.is_file():
                    previous = json.loads(receipt.read_text())
                    status = previous.get("status")
                    if retry and (status != "REJECTED" or previous.get("http_status") not in (403, 429)):
                        continue
                    if not retry and status != "UPLOAD_STARTED" and (status not in PENDING or previous.get("next_poll", 0) > now):
                        continue
                elif retry:
                    continue
                candidate = eligible_cover(publication)
                if not candidate:
                    continue
                cover, checksum = candidate
                identity = {"publication_id": publication.publication_id, "video_id": remote_id,
                            "youtube_channel_id": publication.youtube_channel_id, "cover_sha256": checksum}
                attempted += 1

                def read_video():
                    credentials = connection.load_verified_credentials(publication.publishing_channel_id)
                    nonlocal youtube
                    youtube = build("youtube", "v3", credentials=credentials, cache_discovery=False)
                    items = youtube.videos().list(
                        id=remote_id, part="snippet,processingDetails,contentDetails",
                        fields="items(id,snippet(channelId,thumbnails),processingDetails(processingStatus),contentDetails(hasCustomThumbnail))",
                    ).execute(num_retries=0).get("items", [])
                    return items[0] if items else None

                def upload():
                    media = MediaFileUpload(str(cover), mimetype="image/png", resumable=False)
                    return youtube.thumbnails().set(videoId=remote_id, media_body=media).execute(num_retries=0)

                youtube = None
                status = apply_cover(receipt, identity, read_video, upload, now=now, retry_rejected=retry)
                details = json.loads(receipt.read_text()) if status == "REJECTED" else {}
                suffix = " ".join(str(details[key]) for key in ("http_status", "error_reason", "error_category") if details.get(key))
                print(f"Original thumbnail {publication.publication_id}: {status} {suffix}".rstrip(), flush=True)
            except (OSError, ValueError, KeyError, TypeError) as error:
                print(f"Original thumbnail {publication.publication_id}: {type(error).__name__}", flush=True)
            if attempted >= 4:
                break
        if retry and not attempted:
            print("No eligible rejected cover for the requested publication", flush=True)


if __name__ == "__main__":
    main()

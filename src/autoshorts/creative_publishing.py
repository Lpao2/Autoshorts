"""Explicit one-job publishing through the existing service, with durable intent."""

from __future__ import annotations

import hashlib
import json
from dataclasses import replace
from pathlib import Path

from autoshorts.creative.remote.common import file_lock
from autoshorts.remote_worker import atomic
from autoshorts.worker_delivery import canonical, import_delivery, load_manifest
from autoshorts.youtube_publishing import PublicationMetadata


def verify_remote(service, publication):
    from googleapiclient.discovery import build

    credentials = service.connection_service.load_verified_credentials(
        publication.publishing_channel_id
    )
    response = (
        build("youtube", "v3", credentials=credentials, cache_discovery=False)
        .videos()
        .list(part="snippet,status", id=publication.remote_video_id)
        .execute()
    )
    items = response.get("items", [])
    if len(items) != 1 or items[0]["id"] != publication.remote_video_id:
        raise RuntimeError("YouTube did not return the uploaded video")
    item = items[0]
    if item["status"].get("uploadStatus") in {"failed", "rejected", "deleted"}:
        raise RuntimeError("YouTube rejected or removed the uploaded video")
    if item["snippet"]["channelId"] != publication.youtube_channel_id:
        raise RuntimeError("YouTube returned a different destination channel")
    return dict(
        privacy_status=item["status"]["privacyStatus"],
        upload_status=item["status"].get("uploadStatus"),
        youtube_channel_id=item["snippet"]["channelId"],
    )


def publish_delivery(
    manifest_path: Path,
    service,
    *,
    upload_private=False,
    publish_public=False,
    schedule=False,
    verifier=verify_remote,
):
    if any(type(v) is not bool for v in (upload_private, publish_public, schedule)):
        raise ValueError("Publishing intent must be boolean")
    if sum((upload_private, publish_public, schedule)) > 1:
        raise ValueError("Choose private upload or public publication")
    manifest = load_manifest(manifest_path)
    digest = hashlib.sha256(canonical(manifest)).hexdigest()
    receipt_path = manifest_path.parent / "publishing-receipt.json"
    requested = "public" if publish_public else "private" if upload_private else None
    with file_lock(manifest_path.parent / ".publish.lock"):
        if receipt_path.exists():
            receipt = json.loads(receipt_path.read_text())
            if receipt.get("manifest_sha256") != digest:
                raise ValueError("Job already has a different immutable delivery")
        else:
            receipt = import_delivery(manifest_path, service)
            atomic(receipt_path, receipt)
        publication = service.state_store.publication(receipt["publication_id"])
        if (
            publication is None
            or publication.video_checksum != manifest["checksums"]["video"]
            or publication.publishing_channel_id != manifest["channel_id"]
            or publication.youtube_channel_id != manifest["youtube_channel_id"]
        ):
            raise ValueError("Receipt publication does not match this delivery")
        if schedule:
            return schedule_delivery(manifest_path, manifest, receipt, service)
        if receipt.get("schedule_requested") and requested is not None:
            raise ValueError(
                "Delivery already belongs to the scheduler; do not upload directly"
            )
        if requested is None:
            return receipt
        previous_intent = receipt.get("requested_privacy")
        if previous_intent and previous_intent != requested:
            raise ValueError("Cannot change the intent of an upload already started")
        receipt.update(requested_privacy=requested)
        atomic(receipt_path, receipt)  # Persist before changing metadata or uploading.
        status = publication.status.value
        if status == "PUBLISHED":
            if publication.privacy_status != requested:
                raise ValueError(
                    "Existing upload has a different privacy; no second upload"
                )
        elif status in {"READY_FOR_REVIEW", "APPROVED_FOR_PUBLISH"}:
            if publication.privacy_status != requested:
                service.revise(
                    publication.publication_id,
                    replace(
                        PublicationMetadata(**manifest["metadata"]),
                        privacy_status=requested,
                        publish_at=None,
                    ),
                )
                publication = service.state_store.publication(
                    publication.publication_id
                )
            if publication.status.value == "READY_FOR_REVIEW":
                service.approve(publication.publication_id)
            publication = service.upload_approved(publication.publication_id)
        else:
            raise RuntimeError(
                "Upload failed, is active or uncertain; reconcile before retry"
            )
        receipt.update(
            status=publication.status.value,
            remote_video_id=publication.remote_video_id,
            upload_performed=True,
            privacy_status=publication.privacy_status,
            url="https://www.youtube.com/watch?v=" + publication.remote_video_id,
        )
        atomic(
            receipt_path, receipt
        )  # A verification failure must never repeat upload.
        verification = verifier(service, publication)
        receipt["youtube_verification"] = verification
        receipt["privacy_status"] = verification["privacy_status"]
        receipt["publication_confirmed"] = requested == verification["privacy_status"]
        atomic(receipt_path, receipt)
        if not receipt["publication_confirmed"]:
            raise RuntimeError(
                "YouTube privacy differs from requested publication; "
                "video saved, not uploaded twice"
            )
        return receipt


def schedule_delivery(manifest_path, manifest, receipt, service):
    """Called under the delivery lock; crash recovery uses the DB job uniqueness."""
    from datetime import UTC, datetime

    from autoshorts.scheduler import SchedulerService
    from autoshorts.scheduler_cli import YouTubeSchedulerExecutor

    publication = service.state_store.publication(receipt["publication_id"])
    existing = [
        j
        for j in service.state_store.scheduler_jobs()
        if j.publication_id == publication.publication_id
    ]
    if receipt.get("requested_privacy"):
        raise ValueError("Delivery already has an immediate-upload intent")
    if existing:
        job = existing[0]
        if job.state.value == "QUEUED":
            scheduler = SchedulerService(
                service.config, service.state_store, YouTubeSchedulerExecutor(service)
            )
            job = scheduler.enqueue(publication.publication_id, datetime.now(UTC))
    else:
        if (
            publication.status.value not in {"READY_FOR_REVIEW", "APPROVED_FOR_PUBLISH"}
            or publication.remote_video_id
        ):
            raise ValueError("Only validated unpublished videos can be scheduled")
        scheduler = SchedulerService(
            service.config, service.state_store, YouTubeSchedulerExecutor(service)
        )
        # Fail before approval when the channel has no usable posting configuration.
        scheduler.plan_channel(publication.publishing_channel_id, datetime.now(UTC))
        receipt["schedule_requested"] = True
        atomic(manifest_path.parent / "publishing-receipt.json", receipt)
        if publication.privacy_status != "public":
            service.revise(
                publication.publication_id,
                replace(
                    PublicationMetadata(**manifest["metadata"]),
                    privacy_status="public",
                    publish_at=None,
                ),
            )
        publication = service.state_store.publication(publication.publication_id)
        if publication.status.value == "READY_FOR_REVIEW":
            service.approve(publication.publication_id)
        job = scheduler.enqueue(publication.publication_id, datetime.now(UTC))
    receipt.update(
        schedule_requested=True,
        status=job.state.value,
        scheduler_job_id=job.job_id,
        scheduled_at=job.resolved_publish_at,
        scheduler_timezone=job.timezone,
        upload_performed=bool(publication.remote_video_id),
        scheduler_paused=service.state_store.scheduler_settings().global_paused
        or service.state_store.scheduler_channel_paused(
            publication.publishing_channel_id
        ),
    )
    channel = next(
        c
        for t in service.config.themes
        for c in t.channels
        if c.channel_id == publication.publishing_channel_id
    )
    if (
        "original-3d" in channel.production_profile.recipes
        and channel.production_profile.review_policy == "automatic_after_validation"
        and channel.posting_policy.enabled
    ):
        receipt["publisher_route"] = "original-3d-user"
        receipt["legacy_scheduler_isolated"] = receipt["scheduler_paused"]
        receipt["scheduler_paused"] = (
            service.state_store.scheduler_settings().global_paused
        )
    if publication.remote_video_id:
        receipt.update(
            status=publication.status.value,
            remote_video_id=publication.remote_video_id,
            url="https://www.youtube.com/watch?v=" + publication.remote_video_id,
            privacy_status=publication.privacy_status,
        )
    atomic(manifest_path.parent / "publishing-receipt.json", receipt)
    return receipt

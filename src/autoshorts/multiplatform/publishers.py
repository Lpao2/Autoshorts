from __future__ import annotations

from typing import Protocol

from autoshorts.multiplatform.models import (
    JobState,
    Platform,
    PlatformCapability,
    PublicationResult,
    PublisherError,
    Support,
)

CAPABILITIES = {
    "youtube": PlatformCapability(
        Platform.YOUTUBE,
        Support.SUPPORTED,
        Support.SUPPORTED,
        Support.SUPPORTED,
        notes="Existing channel OAuth and scheduler retained.",
    ),
    "instagram": PlatformCapability(
        Platform.INSTAGRAM,
        Support.RESTRICTED,
        Support.RESTRICTED,
        Support.RESTRICTED,
        requires_public_video_url=True,
        requires_professional_account=True,
        notes="Professional account, Meta app access and HTTPS origin required.",
    ),
    "tiktok": PlatformCapability(
        Platform.TIKTOK,
        Support.UNAVAILABLE,
        Support.RESTRICTED,
        Support.RESTRICTED,
        notes="Direct Post ineligible for private utilities. Assisted export enabled.",
    ),
    "kwai": PlatformCapability(
        Platform.KWAI,
        Support.UNVERIFIED,
        Support.UNVERIFIED,
        Support.UNVERIFIED,
        notes="Kuaishou China APIs are not confirmed for Kwai BR/international.",
    ),
    "bilibili": PlatformCapability(
        Platform.BILIBILI,
        Support.UNVERIFIED,
        Support.UNVERIFIED,
        Support.UNVERIFIED,
        notes="bilibili.com and bilibili.tv are separate; manual workflow only.",
    ),
}

OFFICIAL_URLS = {
    "youtube": "https://studio.youtube.com/",
    "instagram": "https://www.instagram.com/accounts/emailsignup/",
    "tiktok": "https://www.tiktok.com/tiktokstudio/upload",
    "kwai": "https://www.kwai.com/",
    "bilibili": "https://member.bilibili.com/platform/upload/video/frame",
}


def uploader_url(platform: str, profile_url: str = "") -> str:
    from urllib.parse import urlparse

    host = urlparse(profile_url).hostname or ""
    if platform == "bilibili" and (
        host == "bilibili.tv" or host.endswith(".bilibili.tv")
    ):
        return "https://www.bilibili.tv/"
    return OFFICIAL_URLS[platform]


class PlatformPublisher(Protocol):
    def verify(self, account: dict) -> dict: ...
    def publish(
        self, job: dict, account: dict, asset: dict, checkpoint
    ) -> PublicationResult: ...
    def check_status(self, job: dict, account: dict) -> PublicationResult: ...


class ManualPublisher:
    def verify(self, account: dict) -> dict:
        return {
            "external_id": account["external_id"],
            "status": "MANUAL_ONLY",
            "verified": False,
        }

    def publish(self, job, account, asset, checkpoint) -> PublicationResult:
        return PublicationResult(JobState.MANUAL_ACTION_REQUIRED)

    def check_status(self, job, account) -> PublicationResult:
        return PublicationResult(JobState.MANUAL_ACTION_REQUIRED)


class YouTubePublisher:
    """Delegate to the legacy queue; never start a second upload implementation."""

    def __init__(self, service, scheduler):
        self.service = service
        self.scheduler = scheduler

    def verify(self, account):
        brand = account["legacy_channel_ref"]
        binding = self.service.connection_service.verify_binding(brand)
        if binding.youtube_channel_id != account["external_id"]:
            raise PublisherError("AUTHENTICATION_ERROR")
        return {"external_id": binding.youtube_channel_id, "status": "AUTHORIZED"}

    def publish(self, job, account, asset, checkpoint):
        import json
        from pathlib import Path

        from autoshorts.youtube_publishing import PublicationMetadata

        self.verify(account)
        if job["legacy_publication_id"]:
            return self.check_status(job, account)
        raw = json.loads(job["metadata_json"])
        fields = PublicationMetadata.__dataclass_fields__
        metadata = PublicationMetadata(**{k: v for k, v in raw.items() if k in fields})
        publication = self.service.create_for_review(
            account["legacy_channel_ref"], Path(asset["master_path"]), metadata
        )
        checkpoint(legacy_publication_id=publication.publication_id)
        return PublicationResult(JobState.AWAITING_CONFIRMATION)

    def check_status(self, job, account):
        if not job["legacy_publication_id"]:
            row = self.service.state_store.connection.execute(
                "SELECT p.id FROM mp_jobs j JOIN mp_assets a ON a.id=j.asset_id "
                "JOIN mp_brands b ON b.id=a.brand_id JOIN publications p "
                "ON p.publishing_channel_id=b.channel_ref "
                "AND p.video_checksum=a.checksum "
                "WHERE j.id=?",
                (job["id"],),
            ).fetchone()
            job = {**job, "legacy_publication_id": row[0] if row else None}
        publication = self.service.state_store.publication(job["legacy_publication_id"])
        if (
            publication
            and publication.remote_video_id
            and publication.status.value == "PUBLISHED"
        ):
            return PublicationResult(
                JobState.PUBLISHED,
                publication.remote_video_id,
                "https://youtu.be/" + publication.remote_video_id,
            )
        return PublicationResult(JobState.AWAITING_CONFIRMATION)


def registry(*, instagram=None, youtube=None) -> dict[str, PlatformPublisher]:
    values = {p.value: ManualPublisher() for p in Platform}
    if instagram is None:
        from autoshorts.multiplatform.credentials import AccountCredentials
        from autoshorts.multiplatform.instagram import InstagramPublisher

        instagram = InstagramPublisher(AccountCredentials.configured())
    if instagram:
        values["instagram"] = instagram
    if youtube:
        values["youtube"] = youtube
    return values

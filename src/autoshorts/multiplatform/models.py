from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any


class Platform(StrEnum):
    YOUTUBE = "youtube"
    INSTAGRAM = "instagram"
    TIKTOK = "tiktok"
    KWAI = "kwai"
    BILIBILI = "bilibili"


class Support(StrEnum):
    SUPPORTED = "SUPPORTED"
    RESTRICTED = "SUPPORTED_WITH_RESTRICTIONS"
    MANUAL = "MANUAL_ONLY"
    UNVERIFIED = "UNVERIFIED"
    UNAVAILABLE = "UNAVAILABLE"


class JobState(StrEnum):
    DRAFT = "DRAFT"
    READY = "READY"
    QUEUED = "QUEUED"
    PREPARING = "PREPARING"
    PROCESSING = "PROCESSING"
    AWAITING_CONFIRMATION = "AWAITING_CONFIRMATION"
    PUBLISHED = "PUBLISHED"
    MANUAL_ACTION_REQUIRED = "MANUAL_ACTION_REQUIRED"
    AUTH_REQUIRED = "AUTH_REQUIRED"
    BLOCKED = "BLOCKED"
    FAILED_RETRYABLE = "FAILED_RETRYABLE"
    FAILED_PERMANENT = "FAILED_PERMANENT"
    UNKNOWN_REMOTE_STATE = "UNKNOWN_REMOTE_STATE"
    CANCELLED = "CANCELLED"


@dataclass(frozen=True)
class PlatformCapability:
    platform: Platform
    direct_publish: Support
    official_auth: Support
    status_polling: Support
    profile_update: Support = Support.MANUAL
    avatar_update: Support = Support.MANUAL
    bio_update: Support = Support.MANUAL
    requires_public_video_url: bool = False
    requires_professional_account: bool = False
    requires_creator_consent: bool = True
    requires_manual_approval: bool = True
    notes: str = ""


@dataclass(frozen=True)
class PublicationResult:
    state: JobState
    remote_id: str | None = None
    url: str | None = None


@dataclass(frozen=True)
class MediaFacts:
    container: str
    video_codec: str
    audio_codec: str
    width: int
    height: int
    fps: float
    duration: float
    size: int
    video_bitrate: int
    audio_bitrate: int
    audio_sample_rate: int


@dataclass(frozen=True)
class ValidationResult:
    errors: tuple[str, ...] = ()
    warnings: tuple[str, ...] = ()

    @property
    def valid(self) -> bool:
        return not self.errors


@dataclass(frozen=True)
class PublisherError(Exception):
    category: str
    uncertain: bool = False
    retry_after: int = 0

    def __str__(self) -> str:
        return self.category


@dataclass(frozen=True)
class BrandingProfile:
    brand_id: str
    name: str
    username: str
    bio: str
    assets: dict[str, str] = field(default_factory=dict)
    pending_actions: tuple[str, ...] = ()


Record = dict[str, Any]

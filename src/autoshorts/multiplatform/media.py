from __future__ import annotations

import hashlib
import json
import subprocess
from pathlib import Path

from autoshorts.multiplatform.models import MediaFacts, ValidationResult


def checksum(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def inspect_media(path: Path, ffprobe: str = "ffprobe") -> MediaFacts:
    path = path.resolve(strict=True)
    response = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_format",
            "-show_streams",
            "-of",
            "json",
            str(path),
        ],
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    raw = json.loads(response.stdout)
    video = next(s for s in raw["streams"] if s["codec_type"] == "video")
    audio = next((s for s in raw["streams"] if s["codec_type"] == "audio"), {})
    from fractions import Fraction

    return MediaFacts(
        raw["format"]["format_name"],
        video["codec_name"],
        audio.get("codec_name", ""),
        int(video["width"]),
        int(video["height"]),
        float(Fraction(video.get("avg_frame_rate", "0/1"))),
        float(raw["format"]["duration"]),
        path.stat().st_size,
        int(video.get("bit_rate") or raw["format"].get("bit_rate") or 0),
        int(audio.get("bit_rate") or 0),
        int(audio.get("sample_rate") or 0),
    )


def validate_media(
    facts: MediaFacts, platform: str, metadata: dict
) -> ValidationResult:
    errors, warnings = [], []
    if "mp4" not in facts.container and "mov" not in facts.container:
        errors.append("Expected MP4/MOV container; master will not be transcoded.")
    if facts.video_codec not in {"h264", "hevc"}:
        errors.append("Unsupported video codec; requires separate adaptation.")
    if not facts.audio_codec or facts.audio_codec != "aac":
        errors.append("AAC audio is required by the selected compatibility profile.")
    if facts.width <= 0 or facts.height <= 0 or not 0 < facts.duration:
        errors.append("Invalid dimensions or duration.")
    if facts.width >= facts.height:
        warnings.append("Master is not vertical; no automatic crop will be applied.")
    if platform == "instagram":
        if (
            not 3 <= facts.duration <= 900
            or facts.width > 1920
            or not 23 <= facts.fps <= 60
        ):
            errors.append("Instagram Reels: 3–900 s, width<=1920, 23–60 FPS.")
        if facts.size > 1_000_000_000 or facts.video_bitrate > 25_000_000:
            errors.append("Instagram: maximum 1 GB and 25 Mbps video.")
        if facts.audio_sample_rate != 48000 or facts.audio_bitrate > 128000:
            errors.append("Instagram compatibility profile: AAC 48 kHz, <=128 kbps.")
        if len(str(metadata.get("caption") or metadata.get("description", ""))) > 2200:
            errors.append("Instagram caption exceeds 2200 characters.")
    elif platform == "tiktok":
        if metadata.get("has_promotional_branding") is not False:
            errors.append("TikTok requires explicit branding/watermark review.")
        warnings.append(
            "Direct Post is unavailable for this private utility; manual review."
        )
    elif platform in {"kwai", "bilibili"}:
        warnings.append(
            "Regional upload limits unverified; review in official uploader."
        )
    return ValidationResult(tuple(errors), tuple(warnings))

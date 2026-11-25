"""Versioned, local worker delivery into the existing publication review flow.

This module never approves, schedules, verifies OAuth over the network, or uploads.
The inbox is stored beside the coordinator's existing database, not on the worker."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import shutil
import sqlite3
import tempfile
from datetime import datetime
from pathlib import Path, PurePosixPath

from autoshorts.automation_store import AutomationStore, default_automation_config_path
from autoshorts.creative.remote.common import atomic_write, file_lock, json_bytes
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.state_store import SCHEMA_VERSION, StateStore, default_state_db_path
from autoshorts.youtube_publishing import PublicationMetadata, YouTubePublicationService

ROLES = frozenset(
    {"video", "cover", "metadata", "timeline", "quality", "speech_quality"}
)
SAFE_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,127}\Z")
SHA256 = re.compile(r"[a-f0-9]{64}\Z")


def checksum(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def canonical(data: dict) -> bytes:
    return json.dumps(
        data, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False
    ).encode("utf-8")


def load_manifest(path: Path) -> dict:
    path = path.resolve(strict=True)
    if path.stat().st_size > 1024 * 1024:
        raise ValueError("Manifest exceeds 1 MiB")
    manifest = json.loads(path.read_text(encoding="utf-8"))
    if (
        not isinstance(manifest, dict)
        or type(manifest.get("schema_version")) is not int
        or manifest["schema_version"] != 1
    ):
        raise ValueError("Unsupported production manifest version")
    if (
        manifest.get("pipeline") != "maquina-preguica-3d"
        or manifest.get("status") != "validated"
        or manifest.get("error") is not None
    ):
        raise ValueError("Worker output is not a validated 3D production")
    for key in ("job_id", "channel_id", "youtube_channel_id", "topic_id", "worker_id"):
        if not isinstance(manifest.get(key), str) or not SAFE_ID.fullmatch(
            manifest[key]
        ):
            raise ValueError(f"Invalid {key}")
    if type(manifest.get("attempt")) is not int or manifest["attempt"] < 1:
        raise ValueError("Invalid attempt")
    times = []
    for key in ("started_at", "completed_at"):
        if not isinstance(manifest.get(key), str):
            raise ValueError("Production timestamps must be ISO 8601 strings")
        value = datetime.fromisoformat(manifest[key].replace("Z", "+00:00"))
        if value.tzinfo is None:
            raise ValueError("Production timestamps require timezone")
        times.append(value)
    if times[1] < times[0]:
        raise ValueError("Production completed before starting")
    outputs, checksums = manifest.get("output_files"), manifest.get("checksums")
    if (
        not isinstance(outputs, dict)
        or set(outputs) != ROLES
        or not isinstance(checksums, dict)
        or set(checksums) != ROLES
    ):
        raise ValueError("All version 1 artifact roles are required")
    names = []
    for role, name in outputs.items():
        # Flat bundles travel safely over SSH without trusting arbitrary worker paths.
        if (
            not isinstance(name, str)
            or PurePosixPath(name).name != name
            or not SAFE_ID.fullmatch(name)
            or name in ("manifest.json", "receipt.json")
        ):
            raise ValueError("Artifact paths must be safe flat file names")
        if not isinstance(checksums[role], str) or not SHA256.fullmatch(
            checksums[role]
        ):
            raise ValueError("Invalid SHA-256")
        artifact = path.parent / name
        if (
            artifact.is_symlink()
            or not artifact.is_file()
            or checksum(artifact) != checksums[role]
        ):
            raise ValueError(f"Artifact checksum mismatch: {role}")
        names.append(name)
    if len(set(names)) != len(names):
        raise ValueError("Artifact roles must refer to distinct files")
    metadata = json.loads(
        (path.parent / outputs["metadata"]).read_text(encoding="utf-8")
    )
    if not isinstance(metadata, dict) or metadata != manifest.get("metadata"):
        raise ValueError("Manifest and metadata file disagree")
    for field in (
        "made_for_kids",
        "contains_synthetic_media",
        "has_paid_product_placement",
    ):
        if type(metadata.get(field)) is not bool:
            raise ValueError("Publication declarations must be explicit booleans")
    if not isinstance(metadata.get("tags"), list) or not all(
        isinstance(tag, str) for tag in metadata["tags"]
    ):
        raise ValueError("Metadata tags must be a list of strings")
    clean = PublicationMetadata(**metadata).validated(require_category=False)
    if clean.privacy_status != "private" or clean.publish_at:
        raise ValueError("Initial worker deliveries must be private and unscheduled")
    quality = json.loads((path.parent / outputs["quality"]).read_text(encoding="utf-8"))
    speech = json.loads(
        (path.parent / outputs["speech_quality"]).read_text(encoding="utf-8")
    )
    if not isinstance(quality, dict) or not isinstance(speech, dict):
        raise ValueError("Quality evidence must be JSON objects")
    advisory = False
    if (re.fullmatch(r"mp3d-recipe-[a-f0-9]{32}",manifest["job_id"])
            and manifest["channel_id"] == "80ccd65e-05e3-5b4d-b9af-52978a32d1d8"
            and manifest["youtube_channel_id"] == "UCBQp-H6k8qxvtQOwMIWizYg"
            and manifest["worker_id"] == "principal"
            and manifest["topic_id"] == manifest["job_id"]
            and isinstance(manifest.get("recipe_sha256"),str) and SHA256.fullmatch(manifest["recipe_sha256"])):
        from autoshorts.recipe_speech_policy import decision, POLICY, REQUIRED_CHECKS
        advisory = (quality.get("speech_policy") == POLICY and quality.get("manual_review_required") is True
                    and decision(speech) and isinstance(quality.get("checks"),dict)
                    and set(quality["checks"])==REQUIRED_CHECKS and quality["checks"].get("speech_content") is speech.get("passed"))
    from autoshorts.library_speech_policy import worker_advisory, DIAGNOSTIC_CHECKS
    library_advisory = worker_advisory(manifest, quality, speech)
    if (
        quality != manifest.get("quality_result")
        or quality.get("passed") is not True
        or not isinstance(quality.get("checks"), dict)
        or not quality["checks"]
        or not all(value is True for key, value in quality["checks"].items() if not ((advisory and key == "speech_content") or (library_advisory and key in DIAGNOSTIC_CHECKS)))
        or quality.get("sha256") != checksums["video"]
        or (speech.get("passed") is not True and not advisory and not library_advisory)
    ):
        raise ValueError("Quality evidence failed or is stale for this video")
    duration = quality.get("duration")
    if (
        isinstance(duration, bool)
        or not isinstance(duration, (int, float))
        or not math.isfinite(duration)
        or not 0 < duration <= 180
    ):
        raise ValueError("Invalid quality duration")
    # The media probe checks real streams below.
    if (
        Path(outputs["video"]).suffix != ".mp4"
        or (path.parent / outputs["cover"]).read_bytes()[:8] != b"\x89PNG\r\n\x1a\n"
    ):
        raise ValueError("Expected MP4 video and PNG cover")
    return manifest


def import_delivery(
    manifest_path: Path,
    service: YouTubePublicationService,
    inbox: Path | None = None,
    *,
    allow_unconnected_review: bool = False,
) -> dict:
    "Durably stage immutable artifacts, then call create_for_review idempotently."
    manifest_path = Path(manifest_path).resolve(strict=True)
    manifest = load_manifest(manifest_path)
    binding = service.state_store.get_channel_binding(manifest["channel_id"])
    if binding is None or binding.youtube_channel_id != manifest["youtube_channel_id"]:
        raise ValueError(
            "Manifest targets a different YouTube channel than the saved binding"
        )
    root = (inbox or service.state_store.path.parent / "worker-deliveries").resolve()
    root.mkdir(parents=True, exist_ok=True)
    destination = root / manifest["job_id"]
    digest = hashlib.sha256(canonical(manifest)).hexdigest()
    with file_lock(root / ".delivery.lock"):
        if destination.is_symlink():
            raise ValueError("Delivery destination must not be a symlink")
        if destination.exists():
            existing = load_manifest(destination / "manifest.json")
            if canonical(existing) != canonical(manifest):
                raise ValueError(
                    "Job ID already exists with a different immutable delivery"
                )
        else:
            temporary = Path(tempfile.mkdtemp(prefix=".delivery-", dir=root))
            try:
                for name in manifest["output_files"].values():
                    with (manifest_path.parent / name).open("rb") as source:
                        atomic_write(temporary / name, source.read())
                atomic_write(temporary / "manifest.json", json_bytes(manifest))
                load_manifest(
                    temporary / "manifest.json"
                )  # Detect changes during transfer.
                temporary.rename(destination)
            finally:
                if temporary.exists():
                    shutil.rmtree(temporary)
        video = destination / manifest["output_files"]["video"]
        media = service.media_probe(video)
        if (
            not media.has_audio
            or (media.width, media.height) != (1080, 1920)
            or abs(
                media.duration_seconds - float(manifest["quality_result"]["duration"])
            )
            > 0.1
        ):
            raise ValueError(
                "Actual media streams disagree with worker quality evidence"
            )
        metadata = PublicationMetadata(**manifest["metadata"])
        publication = service.create_for_review(
            manifest["channel_id"],
            video,
            metadata,
            **({"allow_unconnected_review": True} if allow_unconnected_review else {}),
        )
        # Publication commits before the receipt. After interruption the same checksum
        # resolves to the same publication; retry simply repairs the missing receipt.
        receipt = dict(
            schema_version=1,
            job_id=manifest["job_id"],
            manifest_sha256=digest,
            publication_id=publication.publication_id,
            status=publication.status.value,
            channel_id=publication.publishing_channel_id,
            youtube_channel_id=publication.youtube_channel_id,
            video_checksum=publication.video_checksum,
            delivery_dir=str(destination),
            upload_performed=False,
            remote_video_id=publication.remote_video_id,
        )
        atomic_write(destination / "receipt.json", json_bytes(receipt))
        return receipt


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Receive a validated 3D worker bundle for review only."
    )
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--config", type=Path, default=default_automation_config_path())
    parser.add_argument("--state-db", type=Path, default=default_state_db_path())
    parser.add_argument("--inbox", type=Path)
    args = parser.parse_args(argv)
    try:
        # Never create/migrate a coordinator database implicitly during import.
        database = args.state_db.resolve(strict=True)
        with sqlite3.connect(database.as_uri() + "?mode=ro", uri=True) as connection:
            if (
                connection.execute("PRAGMA user_version").fetchone()[0]
                != SCHEMA_VERSION
            ):
                raise ValueError(
                    "Audit the existing database schema before importing deliveries"
                )
        config = AutomationStore(args.config).load()
        with StateStore(database) as state:
            service = YouTubePublicationService(
                config, state, FilesystemCredentialStore()
            )
            receipt = import_delivery(args.manifest, service, args.inbox)
        print(json.dumps(receipt, ensure_ascii=False, indent=2))
        return 0
    except (
        OSError,
        ValueError,
        KeyError,
        TypeError,
        RuntimeError,
        sqlite3.Error,
    ) as error:
        parser.exit(2, f"Worker delivery failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())

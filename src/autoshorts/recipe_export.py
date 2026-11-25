"""Package one validated worker episode as a portable immutable version 1 bundle."""

import argparse
import hashlib
import json
import os
import shutil
import tempfile
from datetime import UTC, datetime, timedelta
from pathlib import Path


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def export_speech_allowed(quality, speech):
    from autoshorts.recipe_speech_policy import decision, POLICY, REQUIRED_CHECKS
    checks=quality.get("checks",{})
    return (quality.get("speech_policy")==POLICY and quality.get("manual_review_required") is True
            and set(checks)==REQUIRED_CHECKS and decision(speech) and checks.get("speech_content") is speech.get("passed")
            and all(v is True for k,v in checks.items() if k!="speech_content"))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("episode", type=Path)
    p.add_argument("--job-id", required=True)
    p.add_argument("--channel-id", required=True)
    p.add_argument("--youtube-channel-id", required=True)
    p.add_argument("--topic-id", required=True)
    p.add_argument("--worker-id", default="LpaoLINUX")
    args = p.parse_args()
    root = args.episode.resolve()
    files = {
        "video": root / "video.mp4",
        "cover": root / "capa.png",
        "metadata": root / "metadata.json",
        "timeline": root / "timeline.json",
        "quality": root / "testes/qa-video.json",
        "speech_quality": root / "testes/qa-narracao.json",
    }
    quality = json.loads(files["quality"].read_text())
    speech = json.loads(files["speech_quality"].read_text())
    metadata = json.loads(files["metadata"].read_text())
    narration = json.loads((root / "narracao-relatorio.json").read_text())
    if (
        quality.get("passed") is not True
        or quality["sha256"] != digest(files["video"])
        or not export_speech_allowed(quality, speech)
    ):
        raise ValueError("Quality gate failed or does not match current video")
    if metadata["privacy_status"] != "private" or metadata.get("publish_at"):
        raise ValueError("Initial delivery must remain private and unscheduled")
    starts = [
        datetime.fromisoformat(r["metadata"]["generated_at"].replace("Z", "+00:00"))
        - timedelta(seconds=r["metadata"]["elapsed_seconds"])
        for r in narration["frases"]
    ]
    names = {role: path.name for role, path in files.items()}
    manifest = dict(
        schema_version=1,
        job_id=args.job_id,
        channel_id=args.channel_id,
        youtube_channel_id=args.youtube_channel_id,
        pipeline="maquina-preguica-3d",
        topic_id=args.topic_id,
        status="validated",
        attempt=1,
        worker_id=args.worker_id,
        started_at=min(starts).isoformat(),
        completed_at=datetime.fromtimestamp(
            files["video"].stat().st_mtime, UTC
        ).isoformat(),
        output_files=names,
        checksums={role: digest(path) for role, path in files.items()},
        metadata=metadata,
        quality_result=quality,
        error=None,
    )
    from autoshorts.recipe_handoff import job_id, metadata as recipe_metadata, digest as recipe_digest, validate_envelope
    x = validate_envelope(json.loads((root / "recipe-input.json").read_text()))
    if job_id(x) != args.job_id or args.topic_id != args.job_id or recipe_metadata(x) != metadata:
        raise ValueError("Manifest recipe mismatch")
    from autoshorts.recipe_handoff import CHANNEL, YOUTUBE
    if (args.channel_id, args.youtube_channel_id, args.worker_id) != (CHANNEL, YOUTUBE, "principal"):
        raise ValueError("Manifest destination mismatch")
    manifest["recipe_sha256"] = recipe_digest(x)
    script_input = root / "script-input.json"
    if script_input.is_file():
        package = json.loads(script_input.read_text())
        manifest["script_id"] = package["script_id"]
        manifest["script_sha256"] = digest(script_input)
    metrics = root / "testes/producao-metricas.json"
    if metrics.is_file():
        manifest["metrics"] = json.loads(metrics.read_text())
    target = root / "entrega"
    if target.exists():
        if json.loads((target / "manifest.json").read_text()) != manifest:
            raise ValueError(
                "Existing delivery differs; keep immutable job or choose an explicit new revision"
            )
        if any(
            digest(target / names[role]) != manifest["checksums"][role]
            for role in files
        ):
            raise ValueError("Existing delivery is corrupted")
        print(target / "manifest.json")
        return
    stage = Path(tempfile.mkdtemp(prefix=".entrega-", dir=root))
    try:
        for role, source in files.items():
            destination = stage / names[role]
            shutil.copy2(source, destination)
            with destination.open("rb") as stream:
                os.fsync(stream.fileno())
            if digest(destination) != manifest["checksums"][role]:
                raise ValueError("Artifact changed during packaging")
        with (stage / "manifest.json").open("w") as stream:
            json.dump(manifest, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        stage.rename(target)
    finally:
        if stage.exists():
            shutil.rmtree(stage)
    print(target / "manifest.json")


if __name__ == "__main__":
    main()

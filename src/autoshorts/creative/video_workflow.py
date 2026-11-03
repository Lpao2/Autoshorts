"""Resumable single-clip video delivery; never retries queue POSTs."""

import base64
import hashlib
import json
import subprocess
import time

import requests

from autoshorts.creative.durations import (
    PROVIDER_DURATIONS,
    duration_bounds,
    duration_plan,
)

# Compatibility for preset callers; aliases are normalized by duration_bounds.
RANGES = {f"{seconds}s": duration_bounds(seconds) for seconds in PROVIDER_DURATIONS}


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def probe_video(path, duration):
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_format",
            "-show_streams",
            "-of",
            "json",
            str(path),
        ],
        check=True,
        capture_output=True,
        text=True,
        timeout=30,
    )
    probe = json.loads(result.stdout)
    if not any(s["codec_type"] == "video" for s in probe["streams"]):
        raise ValueError("MP4 sem stream de vídeo.")
    low, high = duration_bounds(duration)
    if not low <= float(probe["format"]["duration"]) <= high:
        raise ValueError(f"Duração inesperada: esperado {duration} ({low}–{high}s).")
    return probe


def media_command(arguments):
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", *arguments],
        check=True,
        capture_output=True,
        timeout=120,
    )


AUDIO_DIRECTION = (
    ". Audio: only quiet diegetic ambience of the place, natural room tone at low "
    "volume, no music, no voice-over, no narration."
)


class VideoWorkflow:
    def __init__(self, adapter, data, folder):
        self.adapter, self.data, self.folder = adapter, data, folder
        self.stage = data["steps"]["venice_video"]
        self.duration, self.parts = duration_plan(adapter.config)

    def save(self):
        self.adapter.save(self.folder / "manifest.json", self.data)

    def valid(self, artifact):
        path = self.folder / artifact["name"]
        if not path.is_file() or sha(path) != artifact["sha256"]:
            raise ValueError("Clipe/resultado persistido ausente ou alterado.")
        return path

    def poll(self, remote):
        client = self.adapter.client
        for attempt in range(self.adapter.max_polls):
            response = client.request(
                "/video/retrieve",
                {
                    "model": remote["model"],
                    "queue_id": remote["queue_id"],
                    "delete_media_on_completion": False,
                },
            )
            if response.headers.get("Content-Type", "").startswith("video/"):
                return response.content
            status = response.json()["status"]
            if status == "COMPLETED" and remote.get("download_url"):
                url = remote["download_url"]
                if not url.startswith("https://"):
                    raise ValueError("URL de download inválida.")
                result = requests.get(url, timeout=(15, 300))
                result.raise_for_status()
                return result.content
            if status not in ("PROCESSING", "COMPLETED"):
                raise ValueError("Falha de processamento remoto.")
            if attempt + 1 < self.adapter.max_polls:
                time.sleep(self.adapter.poll_seconds)
        raise TimeoutError("Vídeo pendente; retome somente a consulta.")

    def migrate(self):
        """Fold a legacy single-clip job into the flat stage shape."""
        from autoshorts.creative.venice import write_private

        stage = self.stage
        clips = stage.get("clips")
        if clips:
            if len(clips) != 1:
                raise ValueError("Job antigo com vários clipes; refaça com um preset.")
            (clip,) = clips.values()
            stage.pop("clips")
            stage["state"] = clip.get("state")
            stage["remote"] = clip.get("remote")
            stage["streams"] = clip.get("streams")
            artifact = clip.get("artifact")
            if artifact and artifact["name"] != "video-original.mp4":
                source = self.folder / artifact["name"]
                if source.is_file():
                    target = self.folder / "video-original.mp4"
                    write_private(target, source.read_bytes())
                    artifact = {"name": target.name, "sha256": sha(target)}
            if artifact:
                stage["artifact"] = artifact
        stage.pop("frames", None)
        stage.pop("frame", None)
        plan = stage.setdefault("plan", self.parts)
        if plan != self.parts:
            raise ValueError("Plano persistido difere da duração solicitada.")

    def deliver(self):
        from autoshorts.creative.venice import VIDEO_MODEL, write_private

        state = self.stage
        if state.get("state") == "DONE":
            return self.valid(state["artifact"])
        if not state.get("remote"):
            # Intent persisted without queue identity: resubmitting is the only way out.
            state["state"] = "RUNNING"
            self.save()  # Persist intent BEFORE submission, including process crashes.
            payload = {
                "model": VIDEO_MODEL,
                "duration": self.duration,
                "resolution": self.adapter.config.get("resolution", "768P"),
                "prompt": self.adapter.prompts(self.data)["motion_prompt"]
                + (AUDIO_DIRECTION if self.adapter.config.get("audio", True) else ""),
                "image_url": "data:image/png;base64,"
                + base64.b64encode((self.folder / "image.png").read_bytes()).decode(),
            }
            try:
                response = self.adapter.client.json("/video/queue", payload)
                if not response.get("queue_id") or response.get("model") != VIDEO_MODEL:
                    raise ValueError("Resposta da fila inválida.")
                state["remote"] = response
                state["state"] = "QUEUED"
                self.save()  # Queue identity survives polling/download failures.
            except Exception as exc:
                # Definitive admission rejection may be retried manually on next run.
                rejected = getattr(exc, "status_code", None) in (
                    400,
                    401,
                    402,
                    403,
                    409,
                    413,
                    422,
                    429,
                )
                state["state"] = "REJECTED" if rejected else "UNCERTAIN"
                self.save()
                raise
        raw = self.poll(state["remote"])
        if len(raw) < 12 or raw[4:8] != b"ftyp":
            raise ValueError("O download não contém MP4 válido.")
        target = self.folder / "video-original.mp4"
        write_private(target, raw)
        probe = probe_video(target, self.duration)
        state["artifact"] = {"name": target.name, "sha256": sha(target)}
        state["streams"] = [
            {
                key: stream.get(key)
                for key in (
                    "codec_type",
                    "codec_name",
                    "width",
                    "height",
                    "pix_fmt",
                    "sample_rate",
                    "channels",
                )
            }
            for stream in probe["streams"]
        ]
        state["state"] = "DONE"
        self.save()
        return target

    def run(self):
        assembled = self.stage.get("assembled")
        if assembled:
            for item in assembled["artifacts"]:
                self.valid(item)
            self.cleanup()
            return self.result(assembled["files"])
        self.migrate()
        self.save()
        original = self.deliver()
        files = [original.name]
        if not self.adapter.config.get("audio", True):
            silent = self.folder / "video-silent.part.mp4"
            media_command(["-i", str(original), "-c:v", "copy", "-an", str(silent)])
            silent.chmod(0o600)
            silent.replace(self.folder / "video.mp4")
            files.append("video.mp4")
        measured = probe_video(self.folder / files[-1], self.duration)
        self.stage["measured_seconds"] = float(measured["format"]["duration"])
        self.stage["assembled"] = {
            "files": files,
            "artifacts": [
                {"name": name, "sha256": sha(self.folder / name)} for name in files
            ],
        }
        self.save()  # Durable final output BEFORE deleting intermediates.
        self.cleanup()
        return self.result(files)

    def result(self, files):
        from autoshorts.creative.venice import VIDEO_MODEL

        return {
            "files": files,
            "usage": {
                "model": VIDEO_MODEL,
                "duration": self.duration,
                "measured_seconds": self.stage.get("measured_seconds"),
                "queue_ids": {"A": self.stage["remote"]["queue_id"]},
            },
        }

    def cleanup(self):
        # Delete historical multi-clip leftovers only; no stitching is executed.
        # Retain image.png, prompts, manifest and final outputs only.
        names = {
            "frame.jpg",
            "concat.txt",
            "video-assembled.part.mp4",
            "video-silent.part.mp4",
        }
        for label in "ABCDE":
            names.update({f"clip-{label}.mp4", f"frame-{label}.jpg"})
        for name in names:
            (self.folder / name).unlink(missing_ok=True)

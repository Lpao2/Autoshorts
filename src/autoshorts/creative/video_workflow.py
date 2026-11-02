"""Resumable single-clip and two-clip video delivery; never retries queue POSTs."""

import base64
import hashlib
import json
import subprocess
import time

import requests

from autoshorts.creative.durations import (
    duration_bounds,
    duration_plan,
)

# Kept for existing callers/tests; covers every accepted integer, not just presets.
RANGES = {f"{seconds}s": (seconds - 1, seconds + 1) for seconds in range(5, 71)}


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

    def clip(self, label, duration, frame, prompt):
        from autoshorts.creative.venice import VIDEO_MODEL, write_private

        clips = self.stage.setdefault("clips", {})
        clip = clips.setdefault(label, {"state": "PLANNED", "duration": duration})
        if clip.get("duration") != duration:
            raise ValueError("O plano do clipe mudou; não reenviar geração.")
        if clip["state"] == "DONE":
            return self.valid(clip["artifact"])
        if not clip.get("remote"):
            if clip["state"] in ("RUNNING", "UNCERTAIN"):
                raise ValueError(
                    f"Clipe {label} incerto sem queue_id; revisão necessária."
                )
            clip["state"] = "RUNNING"
            self.save()  # Persist intent BEFORE submission, including process crashes.
            mime = "image/jpeg" if frame.suffix == ".jpg" else "image/png"
            payload = {
                "model": VIDEO_MODEL,
                "duration": duration,
                "resolution": "768P",
                "prompt": prompt,
                "image_url": "data:"
                + mime
                + ";base64,"
                + base64.b64encode(frame.read_bytes()).decode(),
            }
            try:
                response = self.adapter.client.json("/video/queue", payload)
                if not response.get("queue_id") or response.get("model") != VIDEO_MODEL:
                    raise ValueError("Resposta da fila inválida.")
                clip["remote"] = response
                clip["state"] = "QUEUED"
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
                clip["state"] = "REJECTED" if rejected else "UNCERTAIN"
                self.save()
                raise
        raw = self.poll(clip["remote"])
        if len(raw) < 12 or raw[4:8] != b"ftyp":
            raise ValueError("O download não contém MP4 válido.")
        target = self.folder / ("clip-" + label + ".mp4")
        write_private(target, raw)
        probe = probe_video(target, duration)
        clip["artifact"] = {"name": target.name, "sha256": sha(target)}
        clip["streams"] = [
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
        clip["state"] = "DONE"
        self.save()
        return target

    def run(self):
        from autoshorts.creative.venice import write_private

        assembled = self.stage.get("assembled")
        if assembled:
            for item in assembled["artifacts"]:
                self.valid(item)
            self.cleanup()
            return self.result(assembled["files"])
        # Existing one-clip jobs with persisted remote queue remain resumable.
        if self.stage.get("remote") and not self.stage.get("clips"):
            if len(self.parts) != 1:
                raise ValueError("Fila antiga não corresponde ao plano atual.")
            self.stage["clips"] = {
                "A": {
                    "state": "QUEUED",
                    "duration": self.parts[0],
                    "remote": self.stage["remote"],
                }
            }
            self.save()
        plan = self.stage.setdefault("plan", self.parts)
        if plan != self.parts:
            raise ValueError("Plano persistido difere da duração solicitada.")
        self.save()
        prompt = self.adapter.prompts(self.data)["motion_prompt"]
        paths = []
        frames = self.stage.setdefault("frames", {})
        if self.stage.get("frame") and "A" not in frames:
            frames["A"] = self.stage["frame"]  # Legacy A→B checkpoints.
        for index, part in enumerate(self.parts):
            label = chr(ord("A") + index)
            frame = self.folder / "image.png"
            if index:
                previous_label = chr(ord("A") + index - 1)
                frame = self.folder / (
                    "frame.jpg" if index == 1 else f"frame-{previous_label}.jpg"
                )
                if frames.get(previous_label):
                    frame = self.valid(frames[previous_label])
                else:
                    media_command(
                        [
                            "-sseof",
                            "-0.1",
                            "-i",
                            str(paths[-1]),
                            "-frames:v",
                            "1",
                            "-q:v",
                            "2",
                            str(frame),
                        ]
                    )
                    if not frame.is_file():
                        media_command(
                            [
                                "-sseof",
                                "-1",
                                "-i",
                                str(paths[-1]),
                                "-update",
                                "1",
                                "-q:v",
                                "2",
                                str(frame),
                            ]
                        )
                    frame.chmod(0o600)
                    frames[previous_label] = {"name": frame.name, "sha256": sha(frame)}
                    self.save()
            motion = (
                prompt
                if not index
                else prompt
                + (
                    ". Continue seamlessly from the supplied last frame. Preserve "
                    "the same subject, scene, lighting and ongoing camera movement. "
                    "Do not introduce a cut, new shot or transition."
                )
            )
            paths.append(self.clip(label, part, frame, motion))
            if index and (
                self.stage["clips"]["A"]["streams"]
                != self.stage["clips"][label]["streams"]
            ):
                raise ValueError("Clipes incompatíveis com concatenação sem reencode.")
        temporary = self.folder / "video-assembled.part.mp4"
        if len(paths) > 1:
            listing = self.folder / "concat.txt"
            content = "".join(f"file '{path.name}'\n" for path in paths)
            write_private(listing, content.encode())
            media_command(
                [
                    "-f",
                    "concat",
                    "-safe",
                    "1",
                    "-i",
                    str(listing),
                    "-c",
                    "copy",
                    str(temporary),
                ]
            )
            probe_video(temporary, self.duration)
        else:
            write_private(temporary, paths[0].read_bytes())
        temporary.chmod(0o600)
        original = self.folder / "video-original.mp4"
        temporary.replace(original)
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
                "queue_ids": {
                    label: clip["remote"]["queue_id"]
                    for label, clip in self.stage["clips"].items()
                },
            },
        }

    def cleanup(self):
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

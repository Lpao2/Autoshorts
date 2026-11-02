import json
import shutil
import subprocess
from types import SimpleNamespace

import pytest

from autoshorts.creative.desktop_commands import prompt
from autoshorts.creative.pipeline import CreativePipeline, ReviewRequired
from autoshorts.creative.venice import (
    TEXT_MODEL,
    VIDEO_MODEL,
    VeniceAdapters,
    VeniceHTTPError,
    preflight,
    validate_config,
)
from autoshorts.creative.video_workflow import probe_video


def config(duration):
    return {
        "prompt_inicial": "A fictional landscape",
        "diretrizes": "Realistic",
        "duration": duration,
    }


@pytest.mark.parametrize("duration", ["5s", "10s", "15s", "30s"])
def test_valid_durations(duration):
    assert validate_config(config(duration))["duration"] == duration


@pytest.mark.parametrize("duration", ["4s", "0s", "71s", "5.5s"])
def test_invalid_durations_rejected_before_api(duration):
    with pytest.raises(ValueError, match="5 a 70"):
        validate_config(config(duration))


def test_prompt_duration_validates_before_ssh(monkeypatch):
    calls = []
    monkeypatch.setattr(
        "autoshorts.creative.desktop_commands.subprocess.run",
        lambda args, **kw: calls.append(kw) or SimpleNamespace(returncode=0),
    )
    assert prompt(["--campo", "duration", "30s"]) == 0
    assert json.loads(calls[0]["input"]) == {"field": "duration", "text": "30s"}
    with pytest.raises(SystemExit):
        prompt(["--campo", "duration", "71s"])
    assert len(calls) == 1


@pytest.mark.parametrize(
    "duration,parts",
    [("5s", ["5s"]), ("10s", ["10s"]), ("15s", ["15s"]), ("30s", ["15s", "15s"])],
)
def test_quote_sums_all_clips(duration, parts):
    calls = []

    class Client:
        def json(self, endpoint, payload=None, **kw):
            if endpoint == "/video/quote":
                calls.append(payload["duration"])
                return {
                    "quote": {"5s": 0.31, "10s": 0.62, "15s": 0.93}[payload["duration"]]
                }
            text = {"pricing": {"input": {"usd": 0.1}, "output": {"usd": 0.3}}}
            image = {"pricing": {"generation": {"usd": 0.01}}}
            video = {
                "constraints": {
                    "durations": ["5s", "10s", "15s"],
                    "resolutions": ["768P"],
                }
            }
            kind = endpoint.split("=")[1]
            return {
                "data": [
                    {
                        "id": {
                            "text": TEXT_MODEL,
                            "image": "chroma",
                            "video": VIDEO_MODEL,
                        }[kind],
                        "model_spec": {"text": text, "image": image, "video": video}[
                            kind
                        ],
                    }
                ]
            }

    quote = preflight(Client(), config(duration))
    assert calls == parts
    expected = {"5s": 0.31, "10s": 0.62, "15s": 0.93, "30s": 1.86}[duration]
    assert quote["video_usd"] == pytest.approx(expected)
    assert quote["estimated_total_usd"] > expected + 0.01
    assert quote["duration"] == duration


def job(tmp_path, duration="30s"):
    pipeline = CreativePipeline(tmp_path)
    folder = pipeline.create("landscape", "realistic", config=config(duration))
    data = json.loads((folder / "manifest.json").read_text())
    (folder / "image.png").write_bytes(b"fixture image")
    data["steps"] = {
        "venice_rewrite": {
            "state": "DONE",
            "files": [],
            "text": json.dumps({"motion_prompt": "slow camera"}),
        },
        "venice_images": {"state": "DONE", "files": []},
    }
    pipeline.save(folder / "manifest.json", data)
    return pipeline, folder


def fake_probe_and_ffmpeg(monkeypatch):
    from pathlib import Path

    def run(command, **kw):
        if command[0] == "ffmpeg":
            Path(command[-1]).write_bytes(b"\x00\x00\x00\x18ftyp" + b"fixture")
            return SimpleNamespace(returncode=0)
        name = Path(command[-1]).name
        duration = "30" if name.startswith("video-") else "15"
        return SimpleNamespace(
            stdout=json.dumps(
                {
                    "streams": [
                        {
                            "codec_type": "video",
                            "codec_name": "h264",
                            "width": 768,
                            "height": 1024,
                        }
                    ],
                    "format": {"duration": duration},
                }
            )
        )

    monkeypatch.setattr("autoshorts.creative.video_workflow.subprocess.run", run)


class FakeClient:
    def __init__(self, reject_b=False, ambiguous_b=False, pending_b=False):
        self.queues = []
        self.reject_b, self.ambiguous_b, self.pending_b = (
            reject_b,
            ambiguous_b,
            pending_b,
        )

    def json(self, endpoint, payload):
        assert endpoint == "/video/queue"
        assert payload["duration"] == "15s"  # Never submit 30s upstream.
        self.queues.append(payload)
        label = "A" if payload["image_url"].startswith("data:image/png") else "B"
        if label == "B" and self.reject_b:
            self.reject_b = False
            raise VeniceHTTPError(402)
        if label == "B" and self.ambiguous_b:
            raise TimeoutError()
        return {"model": VIDEO_MODEL, "queue_id": label}

    def request(self, endpoint, payload):
        if payload["queue_id"] == "B" and self.pending_b:
            self.pending_b = False
            raise TimeoutError()
        return SimpleNamespace(
            headers={"Content-Type": "video/mp4"},
            content=b"\x00\x00\x00\x18ftyp" + b"fixture",
        )


@pytest.mark.parametrize("failure", ["reject_b", "pending_b"])
def test_resume_b_preserves_a_and_cleans_intermediates(tmp_path, monkeypatch, failure):
    fake_probe_and_ffmpeg(monkeypatch)
    pipeline, folder = job(tmp_path)
    client = FakeClient(**{failure: True})
    adapters = VeniceAdapters(client, config("30s"), pipeline.save).mapping()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, adapters)
    state = json.loads((folder / "manifest.json").read_text())
    assert state["steps"]["venice_video"]["clips"]["A"]["state"] == "DONE"
    assert (folder / "clip-A.mp4").exists()  # Kept for safe resume, not deleted early.
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    state = json.loads((folder / "manifest.json").read_text())
    assert state["duration"] == "30s"
    assert state["steps"]["venice_video"]["usage"]["queue_ids"] == {"A": "A", "B": "B"}
    assert sum(p["image_url"].startswith("data:image/png") for p in client.queues) == 1
    assert len(client.queues) == (3 if failure == "reject_b" else 2)
    assert set(p.name for p in folder.iterdir()) == {
        "manifest.json",
        "image.png",
        "video-original.mp4",
    }
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"


def test_ambiguous_b_is_never_requeued(tmp_path, monkeypatch):
    fake_probe_and_ffmpeg(monkeypatch)
    pipeline, folder = job(tmp_path)
    client = FakeClient(ambiguous_b=True)
    adapters = VeniceAdapters(client, config("30s"), pipeline.save).mapping()
    for _ in range(2):
        with pytest.raises(ReviewRequired):
            pipeline.run(folder, adapters)
    assert len(client.queues) == 2


@pytest.mark.parametrize(
    "requested,actual,valid",
    [
        ("10s", 9, True),
        ("10s", 11, True),
        ("10s", 12, False),
        ("5s", 4, True),
        ("5s", 6, True),
        ("5s", 7, False),
        ("15s", 14, True),
        ("15s", 16, True),
        ("15s", 13, False),
        ("30s", 29, True),
        ("30s", 31, True),
        ("30s", 32, False),
    ],
)
def test_probe_duration_ranges(monkeypatch, requested, actual, valid):
    monkeypatch.setattr(
        "autoshorts.creative.video_workflow.subprocess.run",
        lambda *a, **kw: SimpleNamespace(
            stdout=json.dumps(
                {
                    "streams": [{"codec_type": "video"}],
                    "format": {"duration": actual},
                }
            )
        ),
    )
    if valid:
        probe_video("test.mp4", requested)
    else:
        with pytest.raises(ValueError):
            probe_video("test.mp4", requested)


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="ffmpeg not available")
def test_real_ffmpeg_two_clips_concat_and_cleanup(tmp_path):
    # Synthetic, non-user media; no provider calls or private content involved.

    clip = tmp_path / "fixture.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "color=c=blue:s=64x96:r=5",
            "-t",
            "15",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            str(clip),
        ],
        check=True,
        timeout=30,
    )
    raw = clip.read_bytes()
    pipeline, folder = job(tmp_path / "jobs")

    class Client(FakeClient):
        def request(self, endpoint, payload):
            return SimpleNamespace(headers={"Content-Type": "video/mp4"}, content=raw)

    client = Client()
    adapters = VeniceAdapters(client, config("30s"), pipeline.save).mapping()
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert probe_video(folder / "video-original.mp4", "30s")
    assert not (folder / "clip-A.mp4").exists()
    assert not (folder / "clip-B.mp4").exists()
    assert not (folder / "frame.jpg").exists()


def test_optional_budget_checks_whole_plan_before_generating(tmp_path, monkeypatch):
    from autoshorts.creative.__main__ import main

    path = tmp_path / "config.json"
    path.write_text(json.dumps(config("30s")))
    monkeypatch.setattr(
        "sys.argv",
        [
            "creative",
            "--config",
            str(path),
            "--output",
            str(tmp_path / "jobs"),
            "--run",
            "--confirm-plan",
            "1.20",
        ],
    )
    monkeypatch.setattr("autoshorts.creative.__main__.prepare_config", lambda c, m: c)
    monkeypatch.setattr(
        "autoshorts.creative.__main__.preflight",
        lambda *a: {"estimated_total_usd": 1.87},
    )

    def forbidden(*args):
        raise AssertionError("Budget rejected before authentication/generation")

    monkeypatch.setattr("autoshorts.creative.__main__.load_key", forbidden)
    assert main() == 2


def test_assembled_output_resumes_even_after_intermediate_cleanup(
    tmp_path, monkeypatch
):
    fake_probe_and_ffmpeg(monkeypatch)
    pipeline, folder = job(tmp_path)
    client = FakeClient()
    adapters = VeniceAdapters(client, config("30s"), pipeline.save).mapping()
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    original_count = len(client.queues)
    state = json.loads((folder / "manifest.json").read_text())
    state["steps"]["venice_video"]["state"] = "UNCERTAIN"
    state["status"] = "NEEDS_HUMAN"
    pipeline.save(folder / "manifest.json", state)
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == original_count


def test_ten_seconds_uses_one_queue_and_validates_final(tmp_path, monkeypatch):
    pipeline, folder = job(tmp_path, duration="10s")
    client = FakeClient()

    def queue(endpoint, payload):
        assert payload["duration"] == "10s"
        client.queues.append(payload)
        return {"model": VIDEO_MODEL, "queue_id": "A"}

    client.json = queue
    monkeypatch.setattr(
        "autoshorts.creative.video_workflow.subprocess.run",
        lambda *a, **kw: SimpleNamespace(
            stdout=json.dumps(
                {
                    "streams": [{"codec_type": "video"}],
                    "format": {"duration": "10"},
                }
            )
        ),
    )
    adapters = VeniceAdapters(client, config("10s"), pipeline.save).mapping()
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 1
    assert (folder / "video-original.mp4").exists()
    assert not (folder / "clip-A.mp4").exists()

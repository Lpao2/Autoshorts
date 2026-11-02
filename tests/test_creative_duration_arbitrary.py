import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from autoshorts.creative import desktop_commands as desktop
from autoshorts.creative import video_workflow as workflow
from autoshorts.creative.durations import duration_plan, normalize_duration
from autoshorts.creative.pipeline import CreativePipeline, ReviewRequired
from autoshorts.creative.venice import VIDEO_MODEL, VeniceAdapters


@pytest.mark.parametrize("seconds", range(5, 71))
def test_all_integer_durations_plan_exact_sum_with_provider_limit(seconds):
    duration, parts = duration_plan({"duration": f"{seconds}s"})
    assert duration == f"{seconds}s"
    assert sum(int(part[:-1]) for part in parts) == seconds
    assert all(5 <= int(part[:-1]) <= 15 for part in parts)
    assert len(parts) == (seconds + 14) // 15


@pytest.mark.parametrize("value", ["4s", "71s", "-8s", "5.5s", "8ss", True, None])
def test_invalid_duration_rejected(value):
    with pytest.raises(ValueError, match="5 a 70"):
        normalize_duration(value)


@pytest.mark.parametrize(
    "base,spread", [("10s", 4), ("15s", 4), ("30s", 4), ("60s", 10)]
)
@pytest.mark.parametrize("end", [-1, 1])
def test_jitter_is_inclusive_and_clamped(monkeypatch, base, spread, end):
    calls = []
    monkeypatch.setattr(
        desktop.random,
        "randint",
        lambda low, high: calls.append((low, high)) or end * spread,
    )
    actual = desktop.sortear_duracao(base)
    assert calls == [(-spread, spread)]
    assert int(actual[:-1]) == max(5, min(70, int(base[:-1]) + end * spread))


def setup_job(tmp_path, duration):
    cfg = {
        "prompt_inicial": "A boat on a lake",
        "diretrizes": "Realistic",
        "duration": duration,
    }
    pipeline = CreativePipeline(tmp_path)
    folder = pipeline.create(cfg["prompt_inicial"], cfg["diretrizes"], config=cfg)
    (folder / "image.png").write_bytes(b"fixture")
    state = json.loads((folder / "manifest.json").read_text())
    state["steps"] = {
        "venice_rewrite": {
            "state": "DONE",
            "files": [],
            "text": json.dumps({"motion_prompt": "slow camera"}),
        },
        "venice_images": {"state": "DONE", "files": []},
    }
    pipeline.save(folder / "manifest.json", state)
    return cfg, pipeline, folder


class Client:
    def __init__(self, pending=None, ambiguous=None):
        self.queues = []
        self.pending, self.ambiguous = pending, ambiguous

    def json(self, endpoint, payload):
        assert endpoint == "/video/queue"
        assert 5 <= int(payload["duration"][:-1]) <= 15
        self.queues.append(payload)
        label = chr(64 + len(self.queues))
        if self.ambiguous == label:
            raise TimeoutError()
        return {"model": VIDEO_MODEL, "queue_id": label}

    def request(self, endpoint, payload):
        if self.pending == payload["queue_id"]:
            self.pending = None
            raise TimeoutError()
        return SimpleNamespace(
            headers={"Content-Type": "video/mp4"},
            content=b"\x00\x00\x00\x18ftyp" + b"fixture",
        )


def mock_media(monkeypatch):
    monkeypatch.setattr(
        workflow,
        "probe_video",
        lambda path, duration: {
            "streams": [
                {"codec_type": "video", "codec_name": "h264", "width": 64, "height": 96}
            ],
            "format": {"duration": int(duration[:-1])},
        },
    )
    monkeypatch.setattr(
        workflow,
        "media_command",
        lambda args: Path(args[-1]).write_bytes(b"\x00\x00\x00\x18ftypfixture"),
    )


@pytest.mark.parametrize(
    "duration,parts",
    [
        ("8s", ["8s"]),
        ("11s", ["11s"]),
        ("31s", ["11s", "10s", "10s"]),
        ("60s", ["15s"] * 4),
        ("70s", ["14s"] * 5),
    ],
)
def test_chain_plans_manifest_and_cleanup(tmp_path, monkeypatch, duration, parts):
    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, duration)
    client = Client()
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    result = pipeline.run(folder, adapters)
    assert result["status"] == "VIDEO_READY"
    assert [request["duration"] for request in client.queues] == parts
    usage = result["steps"]["venice_video"]["usage"]
    assert usage["duration"] == duration
    assert usage["measured_seconds"] == int(duration[:-1])
    assert len(usage["queue_ids"]) == len(parts)
    assert not list(folder.glob("clip-*.mp4"))
    assert not list(folder.glob("frame*.jpg"))
    assert not (folder / "concat.txt").exists()
    pipeline.run(folder, adapters)
    assert len(client.queues) == len(parts)


def test_resume_third_clip_does_not_regenerate_first_two(tmp_path, monkeypatch):
    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, "60s")
    client = Client(pending="C")
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, adapters)
    assert len(client.queues) == 3
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 4


def test_unknown_third_queue_never_repeated(tmp_path, monkeypatch):
    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, "60s")
    client = Client(ambiguous="C")
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    for _ in range(2):
        with pytest.raises(ReviewRequired):
            pipeline.run(folder, adapters)
    assert len(client.queues) == 3


def test_real_ffmpeg_four_segment_chain(tmp_path):
    import shutil
    import subprocess

    if not shutil.which("ffmpeg"):
        pytest.skip("FFmpeg unavailable")
    fixture = tmp_path / "source.mp4"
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
            str(fixture),
        ],
        check=True,
        timeout=30,
    )
    raw = fixture.read_bytes()
    cfg, pipeline, folder = setup_job(tmp_path / "jobs", "60s")

    class MediaClient(Client):
        def request(self, endpoint, payload):
            return SimpleNamespace(headers={"Content-Type": "video/mp4"}, content=raw)

    client = MediaClient()
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 4
    actual = workflow.probe_video(folder / "video-original.mp4", "60s")
    assert 59 <= float(actual["format"]["duration"]) <= 61
    assert not list(folder.glob("frame*.jpg"))
    assert not list(folder.glob("clip-*.mp4"))

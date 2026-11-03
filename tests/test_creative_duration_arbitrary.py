import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from autoshorts.creative import durations
from autoshorts.creative import video_workflow as workflow
from autoshorts.creative.durations import duration_plan, normalize_duration
from autoshorts.creative.pipeline import CreativePipeline, ReviewRequired
from autoshorts.creative.venice import VIDEO_MODEL, VeniceAdapters


@pytest.mark.parametrize(
    "value,expected",
    [
        (10, "10s"),
        ("10", "10s"),
        ("10s", "10s"),
        ("v10", "10s"),
        ("V10", "10s"),
        (" 10s ", "10s"),
        (20, "20s"),
        ("v20", "20s"),
        (30, "30s"),
        ("v30", "30s"),
    ],
)
def test_normalize_returns_the_preset(value, expected):
    assert normalize_duration(value) == expected


@pytest.mark.parametrize(
    "value,expected",
    [
        ("1s", "10s"),
        ("5s", "10s"),
        ("9s", "10s"),
        ("11s", "15s"),
        ("15s", "15s"),
        ("19s", "20s"),
        ("21s", "30s"),
        ("25s", "30s"),
        ("29s", "30s"),
        ("31s", "30s"),
        ("45s", "30s"),
        ("70s", "30s"),
    ],
)
def test_out_of_range_values_clamp_into_the_grid(value, expected):
    assert normalize_duration(value) == expected


@pytest.mark.parametrize("value", ["", "abc", "1.5s", "8ss", None, True])
def test_invalid_duration_rejected(value):
    with pytest.raises(ValueError, match="v10, v15, v20 ou v30"):
        normalize_duration(value)


@pytest.mark.parametrize("value", list(range(1, 71)))
def test_every_duration_plans_exactly_one_provider_clip(value):
    duration, parts = duration_plan({"duration": f"{value}s"})
    assert parts == [duration]
    assert int(duration[:-1]) in durations.PROVIDER_DURATIONS
    assert durations.MIN_SECONDS <= int(duration[:-1]) <= durations.MAX_SECONDS


@pytest.mark.parametrize("value", ["v10", "8s", "v20", "17s", "v30", "40s"])
def test_duracao_efetiva_matches_normalize(value):
    assert durations.duracao_efetiva(value) == normalize_duration(value)


def test_duracao_efetiva_is_deterministic():
    assert durations.duracao_efetiva("8s") == durations.duracao_efetiva("8s")


@pytest.mark.parametrize(
    "value,low,high", [("v10", 9, 11), ("15s", 14, 16), ("v30", 29, 31)]
)
def test_bounds_wrap_the_planned_clip(value, low, high):
    assert durations.duration_bounds(value) == (low, high)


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
        seconds = int(payload["duration"][:-1])
        assert seconds in durations.PROVIDER_DURATIONS
        assert 10 <= seconds <= durations.PROVIDER_MAX_SECONDS
        self.queues.append(payload)
        label = chr(64 + len(self.queues))
        if self.ambiguous:
            self.ambiguous = False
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


@pytest.mark.parametrize("duration", ["10s", "20s", "30s"])
def test_chain_queues_one_clip_and_cleans_up(tmp_path, monkeypatch, duration):
    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, duration)
    client = Client()
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    result = pipeline.run(folder, adapters)
    assert result["status"] == "VIDEO_READY"
    assert [request["duration"] for request in client.queues] == [duration]
    usage = result["steps"]["venice_video"]["usage"]
    assert usage["duration"] == duration
    assert usage["measured_seconds"] == int(duration[:-1])
    assert len(usage["queue_ids"]) == 1
    assert not list(folder.glob("frame*.jpg"))
    pipeline.run(folder, adapters)
    assert len(client.queues) == 1


def test_resume_after_pending_does_not_queue_again(tmp_path, monkeypatch):
    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, "30s")
    client = Client(pending="A")
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, adapters)
    assert len(client.queues) == 1
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 1


def test_lost_queue_response_is_resubmitted_once(tmp_path, monkeypatch):
    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, "30s")
    client = Client(ambiguous=True)
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, adapters)
    assert len(client.queues) == 1
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 2


def test_real_ffmpeg_single_clip(tmp_path):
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
            "30",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            str(fixture),
        ],
        check=True,
        timeout=60,
    )
    raw = fixture.read_bytes()
    cfg, pipeline, folder = setup_job(tmp_path / "jobs", "30s")

    class MediaClient(Client):
        def request(self, endpoint, payload):
            return SimpleNamespace(headers={"Content-Type": "video/mp4"}, content=raw)

    client = MediaClient()
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 1
    actual = workflow.probe_video(folder / "video-original.mp4", "30s")
    assert 29 <= float(actual["format"]["duration"]) <= 31
    assert not list(folder.glob("frame*.jpg"))


@pytest.mark.parametrize("status", [400, 401, 402, 403, 409, 413, 422, 429])
def test_definitive_rejection_can_be_retried_but_intent_is_saved(
    tmp_path, monkeypatch, status
):
    from autoshorts.creative.venice import VeniceHTTPError

    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, "20s")
    client = Client()
    original = client.json
    calls = []

    def queue(endpoint, payload):
        persisted = json.loads((folder / "manifest.json").read_text())["steps"][
            "venice_video"
        ]
        assert persisted["state"] == "RUNNING"
        assert persisted["plan"] == ["20s"]
        calls.append(endpoint)
        if len(calls) == 1:
            raise VeniceHTTPError(status)
        return original(endpoint, payload)

    client.json = queue
    adapters = VeniceAdapters(client, cfg, pipeline.save).mapping()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, adapters)
    saved = json.loads((folder / "manifest.json").read_text())
    assert saved["steps"]["venice_video"]["state"] == "REJECTED"
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(calls) == 2


def test_multiple_legacy_clips_remain_intact_and_never_queue(tmp_path):
    cfg, pipeline, folder = setup_job(tmp_path, "30s")
    saved = json.loads((folder / "manifest.json").read_text())
    clips = {"A": {"state": "QUEUED"}, "B": {"state": "QUEUED"}}
    saved["steps"]["venice_video"] = {"clips": clips}
    pipeline.save(folder / "manifest.json", saved)
    client = Client()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, VeniceAdapters(client, cfg, pipeline.save).mapping())
    assert not client.queues
    after = json.loads((folder / "manifest.json").read_text())
    assert after["steps"]["venice_video"]["clips"] == clips


def test_silent_output_retains_original_and_removes_partial(tmp_path, monkeypatch):
    mock_media(monkeypatch)
    cfg, pipeline, folder = setup_job(tmp_path, "10s")
    cfg["audio"] = False
    client = Client()
    result = pipeline.run(folder, VeniceAdapters(client, cfg, pipeline.save).mapping())
    assert result["status"] == "VIDEO_READY"
    assert (folder / "video-original.mp4").is_file()
    assert (folder / "video.mp4").is_file()
    assert not (folder / "video-silent.part.mp4").exists()
    assert result["steps"]["venice_video"]["usage"]["queue_ids"] == {"A": "A"}


def test_probe_rejects_audio_only_mp4(monkeypatch):
    monkeypatch.setattr(
        workflow.subprocess,
        "run",
        lambda *a, **k: SimpleNamespace(
            stdout=json.dumps(
                {"streams": [{"codec_type": "audio"}], "format": {"duration": 10}}
            )
        ),
    )
    with pytest.raises(ValueError, match="sem stream de vídeo"):
        workflow.probe_video("fixture.mp4", "10s")

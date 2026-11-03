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


@pytest.mark.parametrize("duration", ["5.5s", "abc", "", None, True])
def test_invalid_durations_rejected_before_api(duration):
    with pytest.raises(ValueError, match="v10, v15, v20 ou v30"):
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
        prompt(["--campo", "duration", "5.5s"])
    assert len(calls) == 1
    assert prompt(["--campo", "duration", "71s"]) == 0
    assert json.loads(calls[-1]["input"])["text"] == "30s"


@pytest.mark.parametrize(
    "requested,expected", [("0s", "10s"), ("4s", "10s"), ("71s", "30s")]
)
def test_numeric_durations_are_snapped_before_api(requested, expected):
    from autoshorts.creative.durations import duration_plan

    assert validate_config(config(requested))
    assert duration_plan(config(requested)) == (expected, [expected])


QUOTES = {"15s": 0.93, "10s": 0.62, "20s": 1.24, "30s": 1.86}


@pytest.mark.parametrize(
    "requested,quoted",
    [("5s", "10s"), ("10s", "10s"), ("15s", "15s"), ("20s", "20s"), ("30s", "30s")],
)
def test_quote_covers_the_single_planned_clip(requested, quoted):
    calls = []

    class Client:
        def json(self, endpoint, payload=None, **kw):
            if endpoint == "/video/quote":
                calls.append(payload["duration"])
                return {"quote": {quoted: QUOTES[quoted]}}
            text = {"pricing": {"input": {"usd": 0.1}, "output": {"usd": 0.3}}}
            image = {"pricing": {"generation": {"usd": 0.01}}}
            video = {
                "constraints": {
                    "durations": ["10s", "15s", "20s", "30s"],
                    "resolutions": ["720p"],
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

    quote = preflight(Client(), config(requested))
    assert calls == [quoted]
    assert quote["video_usd"] == pytest.approx(QUOTES[quoted])
    assert quote["estimated_total_usd"] > QUOTES[quoted] + 0.01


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
                    "format": {"duration": "30"},
                }
            )
        )

    monkeypatch.setattr("autoshorts.creative.video_workflow.subprocess.run", run)


class FakeClient:
    def __init__(self, reject=False, ambiguous=False, pending=False):
        self.queues = []
        self.reject, self.ambiguous, self.pending = reject, ambiguous, pending

    def json(self, endpoint, payload):
        assert endpoint == "/video/queue"
        assert payload["duration"] in ("10s", "20s", "30s")
        self.queues.append(payload)
        if self.reject:
            self.reject = False
            raise VeniceHTTPError(402)
        if self.ambiguous:
            self.ambiguous = False
            raise TimeoutError()
        return {"model": VIDEO_MODEL, "queue_id": "A"}

    def request(self, endpoint, payload):
        if self.pending:
            self.pending = False
            raise TimeoutError()
        return SimpleNamespace(
            headers={"Content-Type": "video/mp4"},
            content=b"\x00\x00\x00\x18ftyp" + b"fixture",
        )


@pytest.mark.parametrize("failure", ["reject", "pending"])
def test_resume_preserves_queue_and_cleans_intermediates(
    tmp_path, monkeypatch, failure
):
    fake_probe_and_ffmpeg(monkeypatch)
    pipeline, folder = job(tmp_path)
    client = FakeClient(**{failure: True})
    adapters = VeniceAdapters(client, config("30s"), pipeline.save).mapping()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, adapters)
    state = json.loads((folder / "manifest.json").read_text())
    assert state["steps"]["venice_video"]["state"] in ("REJECTED", "UNCERTAIN")
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    state = json.loads((folder / "manifest.json").read_text())
    assert state["duration"] == "30s"
    assert state["steps"]["venice_video"]["usage"]["queue_ids"] == {"A": "A"}
    assert len(client.queues) == (2 if failure == "reject" else 1)
    assert set(p.name for p in folder.iterdir()) == {
        "manifest.json",
        "image.png",
        "video-original.mp4",
    }
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"


def test_lost_queue_response_is_resubmitted_once(tmp_path, monkeypatch):
    fake_probe_and_ffmpeg(monkeypatch)
    pipeline, folder = job(tmp_path)
    client = FakeClient(ambiguous=True)
    adapters = VeniceAdapters(client, config("30s"), pipeline.save).mapping()
    with pytest.raises(ReviewRequired):
        pipeline.run(folder, adapters)
    assert len(client.queues) == 1
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 2


@pytest.mark.parametrize(
    "requested,actual,valid",
    [
        ("10s", 9, True),
        ("10s", 11, True),
        ("10s", 12, False),
        ("15s", 15, True),
        ("20s", 21, True),
        ("20s", 22, False),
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
def test_real_ffmpeg_single_clip_and_cleanup(tmp_path):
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
            "30",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            str(clip),
        ],
        check=True,
        timeout=60,
    )
    raw = clip.read_bytes()
    pipeline, folder = job(tmp_path / "jobs")

    class Client(FakeClient):
        def request(self, endpoint, payload):
            return SimpleNamespace(headers={"Content-Type": "video/mp4"}, content=raw)

    client = Client()
    adapters = VeniceAdapters(client, config("30s"), pipeline.save).mapping()
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert len(client.queues) == 1
    assert probe_video(folder / "video-original.mp4", "30s")
    assert not (folder / "clip-A.mp4").exists()
    assert not (folder / "concat.txt").exists()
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


def test_missing_duration_defaults_to_v15_for_validation_and_text():
    from autoshorts.creative.durations import duration_plan
    from autoshorts.creative.venice import text_messages

    cfg = {"prompt_inicial": "A fictional landscape", "diretrizes": "Realistic"}
    assert "duration" not in cfg
    assert duration_plan(cfg) == ("15s", ["15s"])
    assert validate_config(cfg) is cfg
    payload = json.loads(text_messages(cfg)[1]["content"])
    assert payload["duration"] == payload["clip_duration"] == "15s"
    assert "duration" not in cfg  # Planning does not silently mutate the caller.


@pytest.mark.parametrize("invalid", ["", None])
def test_explicit_empty_duration_never_uses_default(invalid):
    from autoshorts.creative.durations import duration_plan

    with pytest.raises(ValueError):
        duration_plan({"duration": invalid})

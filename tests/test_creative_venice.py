import json

import pytest

from autoshorts.creative.pipeline import CreativePipeline, ReviewRequired
from autoshorts.creative.venice import (
    VIDEO_MODEL,
    VeniceAdapters,
    validate_config,
)


def config():
    return {
        "prompt_inicial": "Um barco",
        "diretrizes": "Realista",
        "audio": True,
        "duration": "5s",
    }


def test_parameters_are_validated_before_paid_request():
    assert validate_config(config())["audio"] is True
    assert validate_config({**config(), "duration": "71s"})["duration"] == "71s"  # clamps in duration_plan
    with pytest.raises(ValueError):
        validate_config({**config(), "aspect_ratio": "arbitrary"})


def test_generation_configuration_is_part_of_identity(tmp_path):
    pipeline = CreativePipeline(tmp_path)
    assert pipeline.create(
        "a", "b", config={"audio": True, "duration": "5s"}
    ) != pipeline.create("a", "b", config={"audio": False})


def test_known_queue_is_resumed_without_submitting_again(tmp_path):
    pipeline = CreativePipeline(tmp_path)
    folder = pipeline.create("a", "b")
    manifest = json.loads((folder / "manifest.json").read_text())
    manifest["steps"] = {
        "venice_rewrite": {"state": "DONE", "text": "{}", "files": []},
        "venice_images": {"state": "DONE", "files": []},
        "venice_video": {"state": "UNCERTAIN", "remote": {"queue_id": "existing"}},
    }
    pipeline.save(folder / "manifest.json", manifest)
    calls = []

    def pending(data, folder):
        calls.append(data["steps"]["venice_video"]["remote"]["queue_id"])
        raise TimeoutError()

    for _ in range(2):
        with pytest.raises(ReviewRequired):
            pipeline.run(folder, {"venice_video": pending})
    assert calls == ["existing", "existing"]
    persisted = json.loads((folder / "manifest.json").read_text())
    assert persisted["steps"]["venice_video"]["remote"]["queue_id"] == "existing"


def test_queue_response_is_saved_before_polling(tmp_path):
    calls = []

    class Client:
        def json(self, endpoint, payload):
            assert "audio" not in payload  # Model cannot configure audio.
            assert "aspect_ratio" not in payload  # Inherits source frame.
            assert payload["duration"] == "10s"  # 5s clamps up
            assert payload["resolution"] == "768P"
            calls.append("queue")
            return {"model": VIDEO_MODEL, "queue_id": "q"}

        def request(self, endpoint, payload):
            calls.append("retrieve")
            raise TimeoutError()

    (tmp_path / "image.png").write_bytes(b"image fixture")
    data = {
        "steps": {
            "venice_rewrite": {"text": json.dumps({"motion_prompt": "Boat moves"})},
            "venice_video": {"state": "RUNNING"},
        }
    }
    adapter = VeniceAdapters(Client(), config(), lambda *a: calls.append("save"))
    with pytest.raises(TimeoutError):
        adapter.video(data, tmp_path)
    assert calls == ["save", "save", "queue", "save", "retrieve"]
    assert data["steps"]["venice_video"]["remote"]["queue_id"] == "q"


def test_image_uses_exact_ratio_and_preserves_png(tmp_path):
    import base64

    raw = b"\x89PNG\r\n\x1a\n" + b"fixture"
    calls = []

    class Client:
        def json(self, endpoint, payload):
            calls.append(payload)
            return {"images": [base64.b64encode(raw).decode()]}

    data = {"steps": {"venice_rewrite": {"text": json.dumps({"image_prompt": "Lake"})}}}
    adapter = VeniceAdapters(Client(), {**config(), "aspect_ratio": "9:16"}, None)
    assert adapter.image(data, tmp_path)["files"] == ["image.png"]
    assert (tmp_path / "image.png").read_bytes() == raw
    assert calls[0]["width"] == 576 and calls[0]["height"] == 1024
    assert calls[0]["variants"] == 1


def test_complete_mocked_pipeline_preserves_audio_and_is_idempotent(
    tmp_path,
    monkeypatch,
):
    import base64
    from types import SimpleNamespace

    calls = []

    class Client:
        def json(self, endpoint, payload):
            calls.append(endpoint)
            if endpoint == "/chat/completions":
                return {
                    "choices": [
                        {
                            "message": {
                                "content": json.dumps(
                                    {
                                        "image_prompt": "A boat",
                                        "motion_prompt": "Boat moves",
                                    }
                                )
                            }
                        }
                    ],
                    "usage": {"total_tokens": 100},
                }
            if endpoint == "/image/generate":
                return {
                    "images": [base64.b64encode(b"\x89PNG\r\n\x1a\nfixture").decode()]
                }
            assert endpoint == "/video/queue"
            return {"model": VIDEO_MODEL, "queue_id": "q"}

        def request(self, endpoint, payload):
            calls.append(endpoint)
            return SimpleNamespace(
                headers={"Content-Type": "video/mp4"},
                content=b"\x00\x00\x00\x18ftyp" + b"fixture",
            )

    def probe(command, **kwargs):
        assert command[0] == "ffprobe"  # audio=true never invokes ffmpeg.
        return SimpleNamespace(
            stdout=json.dumps(
                {
                    "streams": [{"codec_type": "video"}, {"codec_type": "audio"}],
                    "format": {"duration": "10.0"},
                }
            )
        )

    monkeypatch.setattr("autoshorts.creative.venice.subprocess.run", probe)
    pipeline = CreativePipeline(tmp_path)
    folder = pipeline.create("Boat", "Realistic", config=config())
    adapters = VeniceAdapters(Client(), config(), pipeline.save).mapping()
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert calls == [
        "/chat/completions",
        "/image/generate",
        "/video/queue",
        "/video/retrieve",
    ]
    assert (folder / "video-original.mp4").is_file()

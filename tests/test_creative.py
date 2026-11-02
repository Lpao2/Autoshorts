import json

import pytest

from autoshorts.creative.pipeline import STEPS, CreativePipeline, ReviewRequired


def test_resume_and_completed_job_do_not_generate_again(tmp_path):
    pipeline = CreativePipeline(tmp_path)
    folder = pipeline.create("Paisagem", "Luz suave")
    assert pipeline.create("Paisagem", "Luz suave") == folder
    assert pipeline.run(folder, {})["status"] == "NEEDS_CONFIGURATION"
    calls = []

    def adapter(data, folder):
        step = data["status"]
        calls.append(step)
        if step in ("venice_images", "venice_video"):
            name = step + ".test"
            (folder / name).write_bytes(b"fixture")
            return {"files": [name]}
        return {"text": "prompt"}

    adapters = dict.fromkeys(STEPS, adapter)
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert pipeline.run(folder, adapters)["status"] == "VIDEO_READY"
    assert calls == list(STEPS)


def test_uncertain_request_is_not_repeated(tmp_path):
    pipeline = CreativePipeline(tmp_path)
    folder = pipeline.create("Cena", "Diretrizes")
    calls = []

    def fail(*args):
        calls.append(1)
        raise TimeoutError()

    for _ in range(2):
        with pytest.raises(ReviewRequired):
            pipeline.run(folder, {"venice_rewrite": fail})
    assert len(calls) == 1
    assert json.loads((folder / "manifest.json").read_text())["status"] == "NEEDS_HUMAN"


def test_invalid_or_outside_job_rejected(tmp_path):
    pipeline = CreativePipeline(tmp_path)
    with pytest.raises(ValueError):
        pipeline.create("", "a")
    with pytest.raises(ValueError):
        pipeline.run(tmp_path.parent, {})

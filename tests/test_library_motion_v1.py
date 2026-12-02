import json
import re

import pytest

from autoshorts import library_motion_v1 as motion


def test_apply_appends_look_and_motion_with_event_words():
    shots = [
        {"id": "cena_01", "events": [{"word": "fechou", "label": "X"}]},
        {"id": "cena_02", "events": []},
    ]
    out = motion.apply("const base = 1;", shots)
    assert out.startswith("const base = 1;")
    assert "ACESFilmicToneMapping" in out
    assert "__LIBRARY_MOTION__" not in out
    config = json.loads(re.search(r"const CFG = (\{.*?\});", out).group(1))
    assert config["shots"] == [{"events": ["fechou"]}, {"events": []}]
    assert config["push"] == motion.TUNING["push"]


def test_prepare_opts_in_only_before_writer(tmp_path):
    fresh = tmp_path / "fresh"
    fresh.mkdir()
    assert motion.prepare(fresh) and motion.enabled(fresh)
    started = tmp_path / "started"
    started.mkdir()
    (started / "writer-response.json").write_text("{}")
    assert not motion.prepare(started) and not motion.enabled(started)
    (fresh / motion.MARKER).write_text(json.dumps({"version": 7}))
    with pytest.raises(ValueError):
        motion.enabled(fresh)

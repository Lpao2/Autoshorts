import json
import re

import pytest

from autoshorts import library_vfx_v1 as vfx


def test_apply_carries_cut_and_event_data():
    shots = [
        {"id": "cena_01", "camera": "conjunto", "target": "cofre", "events": [{"word": "fecha", "label": "X"}]},
        {"id": "cena_02", "camera": "detalhe", "target": "fechadura", "events": []},
    ]
    out = vfx.apply("const base = 1;", shots)
    assert out.startswith("const base = 1;")
    assert "__LIBRARY_VFX__" not in out
    config = json.loads(re.search(r"const CFG = (\{.*?\});", out).group(1))
    assert config["shots"][0] == {"camera": "conjunto", "target": "cofre", "events": ["fecha"]}
    assert config["shots"][1]["camera"] == "detalhe"
    assert config["cutBlur"] == vfx.TUNING["cutBlur"]


def test_prepare_opts_in_only_before_writer(tmp_path):
    fresh = tmp_path / "fresh"
    fresh.mkdir()
    assert vfx.prepare(fresh) and vfx.enabled(fresh)
    started = tmp_path / "started"
    started.mkdir()
    (started / "plan-written.json").write_text("{}")
    assert not vfx.prepare(started) and not vfx.enabled(started)
    (fresh / vfx.MARKER).write_text(json.dumps({"version": 3}))
    with pytest.raises(ValueError):
        vfx.enabled(fresh)

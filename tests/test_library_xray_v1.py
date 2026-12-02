import json
import re

import pytest

from autoshorts import library_xray_v1 as xray


def test_apply_carries_shot_targets_and_tuning():
    shots = [
        {"id": "cena_01", "camera": "conjunto", "target": "cofre", "events": []},
        {"id": "cena_02", "camera": "detalhe", "target": "fechadura", "events": []},
    ]
    out = xray.apply("const base = 1;", shots)
    assert out.startswith("const base = 1;")
    assert "__LIBRARY_XRAY__" not in out
    config = json.loads(re.search(r"const CFG = (\{.*?\});", out).group(1))
    assert config["shots"] == [
        {"id": "cena_01", "camera": "conjunto", "target": "cofre"},
        {"id": "cena_02", "camera": "detalhe", "target": "fechadura"},
    ]
    assert config["opacity"] == xray.TUNING["opacity"]


def test_prepare_opts_in_only_before_writer(tmp_path):
    fresh = tmp_path / "fresh"
    fresh.mkdir()
    assert xray.prepare(fresh) and xray.enabled(fresh)
    started = tmp_path / "started"
    started.mkdir()
    (started / "writer-started.json").write_text("{}")
    assert not xray.prepare(started) and not xray.enabled(started)
    (fresh / xray.MARKER).write_text(json.dumps({"version": 2}))
    with pytest.raises(ValueError):
        xray.enabled(fresh)

import hashlib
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


V1_ASSET_SHA256 = "0d25931721531249e049d5b2dbc34aca279298991d60d50db1cce482320baca3"


def test_v1_asset_and_output_stay_exactly_as_built():
    """Episodes built with X-ray v1 are rebuilt with v1, and the scene hash must not change."""
    assert hashlib.sha256((xray.ASSETS / "library-xray-v1.js").read_bytes()).hexdigest() == V1_ASSET_SHA256
    shots = [
        {"id": "cena_01", "camera": "conjunto", "target": "cofre", "closed": True},
        {"id": "cena_02", "camera": "fechado", "target": "fechadura"},
    ]
    expected = {"shots": [{"id": s["id"], "camera": s["camera"], "target": s["target"]} for s in shots], **xray.TUNING}
    built = (xray.ASSETS / "library-xray-v1.js").read_text().replace(
        "__LIBRARY_XRAY__", json.dumps(expected, ensure_ascii=True, separators=(",", ":"))
    )
    assert xray.apply("const base = 1;", shots, 1) == "const base = 1;" + "\n;\n" + built


def test_v2_marks_closed_shots_and_carries_its_tuning():
    shots = [
        {"id": "cena_01", "camera": "detalhe", "target": "pistao"},
        {"id": "cena_02", "camera": "conjunto", "target": "carcaca", "closed": True},
    ]
    out = xray.apply("const base = 1;", shots)
    assert xray.VERSION == 2 and "X-ray v2" in out and "__LIBRARY_XRAY__" not in out
    config = json.loads(re.search(r"const CFG = (\{.*?\});", out).group(1))
    assert config["shots"] == [
        {"id": "cena_01", "camera": "detalhe", "target": "pistao"},
        {"id": "cena_02", "camera": "conjunto", "target": "carcaca", "closed": True},
    ]
    assert all(config[k] == v for k, v in {**xray.TUNING, **xray.TUNING_V2}.items())
    with pytest.raises(ValueError):
        xray.apply("", shots, 3)


def test_marker_keeps_version_one_for_episodes_in_flight(tmp_path):
    assert xray.prepare(tmp_path)
    assert json.loads((tmp_path / xray.MARKER).read_text()) == {"version": 1}

import json

import pytest

from autoshorts import library_composition_v2 as composition


def test_apply_reframes_machine_shots_and_lowers_caption():
    scene = (
        "rect(camera){return camera === 'detalhe' ? [.06, .22, .91, .66] : [.07, .23, .93, .65]}"
        "plan({rect:[.09,.25,.91,.64],fov:38});hook({rect: [.105, .195, .895, .645]});"
    )
    out, applied = composition.apply(scene)
    assert "[.03, .12, .97, .60]" in out and "rect:[.03,.12,.97,.60]" in out
    assert "[.09,.25,.91,.64]" not in out
    assert ".legenda{top:1335px!important}" in out
    assert [a["count"] for a in applied] == [1, 1, 1]


def test_apply_refuses_scene_without_known_framing():
    with pytest.raises(ValueError):
        composition.apply("const nothing = 1;")


def test_prepare_opts_in_only_before_writer(tmp_path):
    fresh = tmp_path / "fresh"
    fresh.mkdir()
    assert composition.prepare(fresh) and composition.enabled(fresh)
    started = tmp_path / "started"
    started.mkdir()
    (started / "plan-written.json").write_text("{}")
    assert not composition.prepare(started) and not composition.enabled(started)
    (fresh / composition.MARKER).write_text(json.dumps({"version": 9}))
    with pytest.raises(ValueError):
        composition.enabled(fresh)

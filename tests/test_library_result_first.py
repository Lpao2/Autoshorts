"""A result-first channel keeps the build loop's own opening while the build loop is on.

With both, the second scene had to be the director's proof target (result first) and the chain skeleton's first
failure (build loop) at once: motor-aberto's 18h retry on 03/12 failed on that contradiction."""
from autoshorts import library_creative_v1 as creative
from autoshorts import library_runtime_policy as runtime

DESCRIPTOR = {"slug": "motor-aberto", "status": "READY", "targets": [{"id": "mestre", "keys": ["mestre"]}]}


def policy(tmp_path, monkeypatch, build_loop):
    original = runtime.settings
    monkeypatch.setattr(runtime, "settings", lambda: {
        **original(), "result_first_channels": ["motor-aberto"], "build_loop_v1": build_loop})
    monkeypatch.delenv("AUTOSHORTS_BUILD_LOOP", raising=False)
    return creative.policy("motor-aberto", tmp_path, DESCRIPTOR, demonstration=None)


def test_result_first_without_the_build_loop(tmp_path, monkeypatch):
    row = policy(tmp_path, monkeypatch, build_loop=False)
    assert (row["writing_version"], row["hook_version"]) == (5, 7)


def test_build_loop_keeps_its_own_opening_on_a_result_first_channel(tmp_path, monkeypatch):
    row = policy(tmp_path, monkeypatch, build_loop=True)
    assert (row["writing_version"], row["hook_version"]) == (4, 6)
    assert "language_version" not in row


import json

from autoshorts import delivery_tempo, library_long_form_v1 as long_form
from autoshorts.library_runtime_policy import LONG_LENGTH, episode_length


def test_long_format_targets_two_to_three_minutes_after_delivery_tempo(tmp_path):
    assert episode_length(None, "long") == LONG_LENGTH
    assert episode_length({"steps": [1, 2, 3]}, "long", writing_version=5) == LONG_LENGTH
    (tmp_path / "testes").mkdir()
    rows = [{"wav": "a.wav", "metadata": {"delivery_tempo": 1.2}}]
    (tmp_path / "testes/v03-boundaries.json").write_text(json.dumps({"rows": rows}))
    assert delivery_tempo.scaled_duration(LONG_LENGTH.duration, tmp_path) == (100.0, 180.0)
    assert "480 a 560 palavras, nunca mais de 600" in long_form.WRITING
    assert LONG_LENGTH.words[0] <= 480 and LONG_LENGTH.words[1] == 600


def test_switch_turns_every_new_plan_long(tmp_path, monkeypatch):
    from autoshorts import library_creative_v1 as creative
    from autoshorts import library_runtime_policy as runtime

    original = runtime.settings
    monkeypatch.setattr(runtime, "settings", lambda: {**original(), "long_form_v1": True})
    descriptor = {"slug": "eureca-rapida", "status": "READY", "targets": [{"id": "rotor", "keys": ["rotor"]}]}
    policy = creative.policy("eureca-rapida", tmp_path, descriptor, demonstration=None)
    assert policy is None or policy["episode_format"] == "long"

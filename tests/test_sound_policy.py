import pytest

from autoshorts.sound_policy import DEFAULT, LEGACY, select


def test_decorative_effects_are_excluded_without_substituting_other_sounds():
    events = [
        dict(nome=name, em=i * 9, ganho=1)
        for i, name in enumerate(
            [
                "rotulo",
                "etiqueta",
                "whoosh",
                "brilho",
                "errado",
                "certo",
                "trava",
                "clique",
            ]
        )
    ]
    assert select(events, 80, DEFAULT) == []


def test_physical_events_are_sparse_quiet_bounded_and_deterministic():
    events = [
        dict(nome="agua" if i % 2 else "esguicho", em=i * 4, ganho=1, dur=20)
        for i in range(20)
    ]
    result = select(events, 80, LEGACY)
    assert result == select(list(reversed(events)), 80, LEGACY)
    assert len(result) <= 4
    assert all(b["em"] - a["em"] >= 8 for a, b in zip(result, result[1:], strict=False))
    assert all(e["ganho"] <= 0.35 and e["dur"] <= 1.2 for e in result)


def test_unknown_policy_is_not_silently_accepted():
    with pytest.raises(ValueError):
        select([], 80, dict(DEFAULT, version=3))


def test_silence_is_valid_only_with_matching_policy_and_selection():
    import hashlib
    import json

    from autoshorts.sound_policy import verify_mix

    timeline = dict(total=80, sons=[dict(nome="whoosh", em=1, ganho=1)])
    report = dict(
        audio_policy_sha256=hashlib.sha256(
            json.dumps(DEFAULT, sort_keys=True).encode()
        ).hexdigest(),
        effects_selected=[],
        effects_used=0,
        missing_effects=[],
    )
    assert verify_mix(DEFAULT, timeline, report)
    assert not verify_mix(DEFAULT, timeline, dict(report, audio_policy_sha256="wrong"))
    assert not verify_mix(DEFAULT, timeline, dict(report, effects_used=1))
    assert not verify_mix(DEFAULT, timeline, dict(report, missing_effects=["agua"]))

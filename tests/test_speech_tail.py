import numpy as np

from autoshorts.speech_tail import analyze


def test_detached_loud_burst_is_flagged_without_editing():
    sr = 16000
    a = np.zeros(sr * 3)
    a[:sr] = 0.3 * np.sin(np.arange(sr) * 0.2)
    a[2 * sr : 2 * sr + 1600] = 0.5 * np.sin(np.arange(1600) * 0.2)
    before = a.copy()
    result = analyze(a, sr, 1)
    assert not result["passed"] and len(result["regions"]) == 1
    assert result["regions"][0]["start"] == 2
    assert np.array_equal(a, before)


def test_normal_decay_and_silence_are_preserved():
    sr = 16000
    a = np.zeros(sr * 2)
    a[:sr] = 0.2 * np.sin(np.arange(sr) * 0.2)
    a[sr : sr + 4000] = np.linspace(0.1, 0, 4000) * np.sin(np.arange(4000) * 0.2)
    assert analyze(a, sr, 1)["passed"]


def test_short_low_level_click_does_not_fail():
    a = np.zeros(16000 * 3)
    a[32000:32010] = 0.002
    assert analyze(a, 16000, 1)["passed"]


def test_continuing_speech_without_separate_gap_is_not_detached_tail():
    a = 0.2 * np.sin(np.arange(48000) * 0.2)
    assert analyze(a, 16000, 1)["passed"]

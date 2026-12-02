import pytest

from autoshorts import delivery_tempo, ptbr_v03
from tests.test_ptbr_v03 import wav


def test_tempo_shortens_speech_deterministically_and_keeps_identity(tmp_path):
    (tmp_path / "chatterbox").mkdir()
    a = tmp_path / "chatterbox/a.wav"
    b = tmp_path / "chatterbox/b.wav"
    wav(a, tail=0.2)
    wav(b, lead=0.1)
    raw = ptbr_v03.sha(a)
    rows = [dict(wav=str(a)), dict(wav=str(b))]
    natural = delivery_tempo.boundaries(dict(rows=rows, target_ms=550, threshold=-42, tempo=1))
    fast = delivery_tempo.boundaries(dict(rows=rows, target_ms=550, threshold=-42, tempo=1.2))
    again = delivery_tempo.boundaries(dict(rows=rows, target_ms=550, threshold=-42, tempo=1.2))
    assert ptbr_v03.sha(a) == raw
    assert natural[1]["metadata"]["delivery_tempo"] == 1
    assert fast[0]["metadata"]["synthesis_wav"] == str(a)
    assert fast[1]["metadata"]["duration"] == pytest.approx(natural[1]["metadata"]["duration"] / 1.2, rel=0.03)
    assert [ptbr_v03.sha(r["wav"]) for r in fast] == [ptbr_v03.sha(r["wav"]) for r in again]
    with pytest.raises(ValueError):
        delivery_tempo.boundaries(dict(rows=rows, target_ms=550, threshold=-42, tempo=2))

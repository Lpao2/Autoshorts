import hashlib
import json
from types import SimpleNamespace as NS

from autoshorts.original_publisher import targets
from autoshorts.production_quality import accept_mixed_reservations


def test_only_automatic_original_channels_are_owned():
    def channel(key, recipe, policy, enabled=True):
        return NS(
            channel_id=key,
            enabled=True,
            posting_policy=NS(enabled=enabled),
            production_profile=NS(recipes=[recipe], review_policy=policy),
        )

    config = NS(
        themes=[
            NS(
                channels=[
                    channel("yes", "original-3d", "automatic_after_validation"),
                    channel("manual", "original-3d", "human"),
                    channel("cut", "cuts", "automatic_after_validation"),
                    channel(
                        "paused", "original-3d", "automatic_after_validation", False
                    ),
                ]
            )
        ]
    )
    assert targets(config) == {"yes"}


def test_bounded_final_asr_difference_and_source_integrity(tmp_path):
    (tmp_path / "testes").mkdir()
    audio = tmp_path / "voice.wav"
    audio.write_bytes(b"audio")
    video = tmp_path / "video.mp4"
    video.write_bytes(b"video")
    text = "A turbina Francis transforma energia de pressao em movimento de rotacao"
    raw = [
        dict(
            audio="voice.wav",
            sha256=hashlib.sha256(audio.read_bytes()).hexdigest(),
            expected=text,
            passed=True,
            tail_check=dict(passed=True),
        )
        for _ in range(10)
    ]
    rows = [
        dict(frase=i + 1, expected=text, heard=text, coverage=1.0, passed=True)
        for i in range(10)
    ]
    rows[-1].update(
        heard="A Franca transforma energia depressao e movimento de rotacao",
        coverage=0.64,
        passed=False,
    )
    report = dict(
        sha256=hashlib.sha256(video.read_bytes()).hexdigest(),
        global_coverage=0.96,
        phrases=rows,
        passed=False,
    )

    def write(name, value):
        (tmp_path / "testes" / name).write_text(json.dumps(value))

    write("qa-narracao.json", dict(passed=True, frases=raw))
    write("qa-fidelity.json", dict(passed=True))
    (tmp_path / "roteiro.json").write_text(
        json.dumps(dict(frases=[dict(texto=text)] * 10))
    )
    write("qa-fala-mix.json", report)
    assert accept_mixed_reservations(tmp_path)
    result = json.loads((tmp_path / "testes/qa-fala-mix.json").read_text())
    assert result["quality_status"] == "APPROVED_WITH_RESERVATIONS"
    assert result["warnings"][0]["passed"] is False
    rows[-1]["heard"] = "nao " + rows[-1]["heard"]
    write("qa-fala-mix.json", report)
    assert not accept_mixed_reservations(tmp_path)
    rows[-1]["heard"] = text
    audio.write_bytes(b"changed")
    write("qa-fala-mix.json", report)
    assert not accept_mixed_reservations(tmp_path)

import json

import pytest

from autoshorts.creative_speech import repair


def test_technical_word_confusion_is_actionable_and_never_silently_approved(
    tmp_path, monkeypatch
):
    folder = tmp_path / "testes"
    folder.mkdir()
    (tmp_path / "roteiro.json").write_text(
        json.dumps(dict(frases=[dict(texto="O claro é a ulna.", mostra=["ulna"])]))
    )
    (folder / "qa-narracao.json").write_text(
        json.dumps(
            dict(
                frases=[
                    dict(
                        frase=1,
                        expected="O claro é a ulna.",
                        heard="O claro é a unha.",
                        passed=False,
                        sha256="audio-sha",
                        tail_check=dict(passed=True),
                    )
                ]
            )
        )
    )
    monkeypatch.setattr("autoshorts.speech_confirmation.confirm", lambda *a: False)
    monkeypatch.setattr(
        "autoshorts.speech_candidate.restore_best", lambda *a, **k: False
    )
    with pytest.raises(RuntimeError, match="ulna -> unha"):
        repair(tmp_path, [], [], tmp_path, lambda *a: None, max_repairs=0)
    blocker = json.loads((folder / "speech-blocker.json").read_text())
    assert not blocker["automatic_approval"]
    assert blocker["failed"][0]["action"] == "pronunciation_review"
    assert "TECHNICAL_TERM_MISMATCH" in blocker["failed"][0]["reasons"]

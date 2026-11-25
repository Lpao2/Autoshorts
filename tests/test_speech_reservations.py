import hashlib
import json

import pytest

from autoshorts.creative_speech import check, fidelity
from autoshorts.speech_reservations import approve_minor, eligible


def sample():
    return dict(
        frase=1,
        passed=False,
        expected=(
            "De dia, alinhe buscadora e telescópio num alvo terrestre distante. "
            "Nunca aponte pro Sol."
        ),
        heard=(
            "De dia, alinhe buscador e telescópio num alvo terrestre distante. "
            "Nunca ponte para o Sol."
        ),
        tail_check=dict(passed=True),
        audio="voice.wav",
    )


def approve(tmp_path, record):
    (tmp_path / "testes").mkdir()
    wav = tmp_path / "voice.wav"
    wav.write_bytes(b"unchanged audio")
    record["sha256"] = hashlib.sha256(wav.read_bytes()).hexdigest()
    (tmp_path / "roteiro.json").write_text(
        json.dumps(dict(frases=[dict(texto=record["expected"])]))
    )
    qa = tmp_path / "testes/qa-narracao.json"
    qa.write_text(json.dumps(dict(frases=[record], passed=False)))
    evidence = dict(record, verification_model="faster-whisper-medium-int8")
    (tmp_path / "testes" / f"asr-medium-v2-{record['sha256']}.json").write_text(
        json.dumps(evidence)
    )
    assert approve_minor(tmp_path, [1], attempts=3) == [1]
    assert check(tmp_path) == (True, [])
    return json.loads(qa.read_text())


def test_approved_with_reservations_is_audited_and_bound_to_audio(tmp_path):
    report = approve(tmp_path, sample())
    assert report["quality_status"] == "APPROVED_WITH_RESERVATIONS"
    assert report["warnings"]
    record = report["frases"][0]
    assert record["reservation_approval"]["attempts"] == 3
    record["sha256"] = "0" * 64
    assert not fidelity(record)["passed"]


def test_changed_transcript_cannot_reuse_approval(tmp_path):
    record = approve(tmp_path, sample())["frases"][0]
    record["heard"] = record["heard"].replace("Nunca", "")
    assert not fidelity(record)["passed"]


@pytest.mark.parametrize(
    "change", ["negation", "number", "contrast", "tail", "missing", "wrong_term"]
)
def test_major_failures_cannot_be_approved_with_reservations(change):
    record = sample()
    if change == "negation":
        record["heard"] = record["heard"].replace("Nunca", "")
    elif change == "number":
        record["heard"] += " 24"
    elif change == "contrast":
        record["heard"] += " menos"
    elif change == "tail":
        record["tail_check"] = dict(passed=False, reason="DETACHED_ENERGETIC_TAIL")
    elif change == "missing":
        record["heard"] = "De dia, telescópio distante. Nunca."
    else:
        record["heard"] = record["heard"].replace("telescópio", "microscópio")
    assert not eligible(record, fidelity(record))


def test_strict_policy_does_not_use_previous_reservation_approval(tmp_path):
    approve(tmp_path, sample())
    assert check(tmp_path, accept_reservations=False) == (False, [1])
    assert check(tmp_path) == (True, [])


def test_ejection_and_injection_are_not_equivalent_even_with_minor_policy():
    record = dict(
        frase=1,
        expected="O ar faz a ejeção da peça pela saída lateral.",
        heard="O ar faz a injeção da peça pela saída lateral.",
        passed=False,
        tail_check=dict(passed=True),
    )
    assessment = fidelity(record)
    assert "TECHNICAL_TERM_MISMATCH" in assessment["reasons"]
    assert not eligible(record, assessment)

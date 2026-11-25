import hashlib
import json

from autoshorts.speech_confirmation import confirm
from autoshorts.speech_validation import EQUIVALENCE_VERSION


def test_old_asr_evidence_is_rechecked_after_equivalence_upgrade(tmp_path):
    tests = tmp_path / "testes"
    tests.mkdir()
    audio = tmp_path / "voice.wav"
    audio.write_bytes(b"same verified audio")
    sha = hashlib.sha256(audio.read_bytes()).hexdigest()
    expected = (
        "Nele, você distribui três conjuntos de enrolamentos, separados "
        "por cento e vinte graus elétricos."
    )
    current = dict(
        frase=1,
        audio="voice.wav",
        sha256=sha,
        expected=expected,
        heard=expected.replace("Nele", "Mele").replace(
            "cento e vinte", "120"
        ),
        passed=False,
        tail_check={"passed": True},
        critical_terms=[],
    )
    report = tests / "qa-narracao.json"
    report.write_text(json.dumps({"frases": [current], "passed": False}))
    old_evidence = dict(
        current,
        heard=expected.replace("cento e vinte", "120"),
        primary_recognition=current["heard"],
        verification_model="faster-whisper-medium-int8",
        passed=False,
    )
    (tests / f"asr-medium-v4-{sha}.json").write_text(json.dumps(old_evidence))

    assert confirm(tmp_path, [1])
    accepted = json.loads(report.read_text())["frases"][0]
    assert accepted["passed"] is True
    assert accepted["heard"] == old_evidence["heard"]
    assert accepted["equivalence_version"] == EQUIVALENCE_VERSION
    assert (tests / f"asr-medium-v{EQUIVALENCE_VERSION}-{sha}.json").exists()

import hashlib
import json

import pytest

from autoshorts.speech_candidate import restore_best


def prepare(root):
    tests = root / "testes"
    tests.mkdir()
    text = "Quem gira fornece a energia; parte se perde no atrito."
    script = dict(voz={}, frases=[dict(texto=text, seed=45)])
    (root / "roteiro.json").write_text(json.dumps(script))
    (tests / "qa-narracao.json").write_text(
        json.dumps(dict(frases=[dict(sha256="0" * 64)]))
    )
    audio = root / "seed44.wav"
    audio.write_bytes(b"cached real content")
    sha = hashlib.sha256(audio.read_bytes()).hexdigest()
    record = dict(
        frase=1,
        audio="seed44.wav",
        sha256=sha,
        expected=text,
        heard="Quem gira fornece energia, parte se perde no atrito.",
        passed=False,
        tail_check=dict(passed=True),
    )
    folder = root / "versoes/speech-attempt-3"
    folder.mkdir(parents=True)
    (folder / "qa-narracao.json").write_text(json.dumps(dict(frases=[record])))
    script["frases"][0]["seed"] = 44
    (folder / "roteiro.json").write_text(json.dumps(script))
    proof = tests / f"asr-medium-v5-{sha}.json"
    proof.write_text(
        json.dumps(dict(record, verification_model="faster-whisper-medium-int8"))
    )
    return proof, audio


def test_recovers_good_cached_seed_without_reauthoring_or_infinite_reselection(
    tmp_path,
):
    prepare(tmp_path)
    assert not restore_best(tmp_path, [1], allow_reservations=False)
    assert restore_best(tmp_path, [1], allow_reservations=True)
    assert (
        json.loads((tmp_path / "roteiro.json").read_text())["frases"][0]["seed"] == 44
    )
    assert not restore_best(tmp_path, [1], allow_reservations=True)


@pytest.mark.parametrize(
    "problem", ["wrong_expected", "wrong_hash", "changed_audio", "delivered"]
)
def test_never_recovers_unverified_or_delivered_content(tmp_path, problem):
    proof, audio = prepare(tmp_path)
    data = json.loads(proof.read_text())
    if problem == "wrong_expected":
        data["expected"] = "Another narration"
    elif problem == "wrong_hash":
        data["sha256"] = "f" * 64
    elif problem == "changed_audio":
        audio.write_bytes(b"corrupted")
    else:
        (tmp_path / "testes/automation.json").write_text(
            json.dumps(dict(receipt=dict(status="SCHEDULED")))
        )
    proof.write_text(json.dumps(data))
    assert not restore_best(tmp_path, [1], allow_reservations=True)

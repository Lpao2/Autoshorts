import hashlib
import json

import pytest

from autoshorts.creative_speech import fidelity
from autoshorts.speech_alignment import align_caption, write_alignment


def record(expected, heard, **kw):
    return dict(frase=1, expected=expected, heard=heard, passed=True, **kw)


def test_equivalent_contraction_does_not_require_regeneration():
    value = record(
        "Por fora, um tubo no tripé, apontado pro céu.",
        "Por fora um tubo no tripé apontado para o céu.",
    )
    result = fidelity(value)
    assert result["passed"] and result["action"] == "accept"
    assert not result["missing"] and not result["extra"]


def test_spoken_hundred_matches_asr_digit_without_relaxing_number_safety():
    result = fidelity(
        record(
            (
                "Nele, você distribui três conjuntos de enrolamentos, separados "
                "por cento e vinte graus elétricos."
            ),
            (
                "Nele, você distribui três conjuntos de enrolamentos, separados "
                "por 120 graus elétricos."
            ),
        )
    )
    assert result["passed"]
    assert not result["missing"] and not result["extra"]


@pytest.mark.parametrize(
    "expected,heard,reason",
    [
        (
            "Você nunca aponta este telescópio para o Sol durante a observação.",
            "Você aponta este telescópio para o Sol durante a observação.",
            "NEGATION_MISMATCH",
        ),
        (
            "A peça tem doze dentes e se move lentamente durante esta explicação.",
            (
                "A peça tem vinte e quatro dentes e se move lentamente "
                "durante esta explicação."
            ),
            "NUMBER_MISMATCH",
        ),
        (
            (
                "Você observa uma estrela brilhante pela ocular depois de "
                "ajustar tudo cuidadosamente."
            ),
            (
                "Você observa uma estrela brilhante pela colar depois de "
                "ajustar tudo cuidadosamente."
            ),
            "TECHNICAL_TERM_MISMATCH",
        ),
    ],
)
def test_critical_changes_block_even_in_long_sentences(expected, heard, reason):
    result = fidelity(record(expected, heard))
    assert not result["passed"] and reason in result["reasons"]


def test_equivalent_text_does_not_hide_extra_audio():
    value = record(
        "Apontado pro céu",
        "Apontado para o céu",
        tail_check=dict(passed=False, reason="DETACHED_ENERGETIC_TAIL"),
    )
    result = fidelity(value)
    assert not result["passed"] and result["action"] == "regenerate_audio"


def test_contraction_spans_both_observed_words():
    observed = [
        dict(text="para", start=2.24, end=2.38),
        dict(text="o", start=2.38, end=2.44),
        dict(text="céu.", start=2.44, end=2.64),
    ]
    mapped = align_caption("pro céu.", observed, 3)
    assert mapped[0]["text"] == "pro"
    assert mapped[0]["start"] == pytest.approx(2.24)
    assert mapped[0]["end"] == pytest.approx(2.44)
    assert mapped[1]["start"] == pytest.approx(2.44)


def test_reverse_contraction_keeps_caption_tokens_in_order():
    mapped = align_caption(
        "para o céu",
        [dict(text="pro", start=0, end=0.5), dict(text="céu", start=0.5, end=1)],
        1,
    )
    assert [w["text"] for w in mapped] == ["para", "o", "céu"]
    assert mapped[0]["start"] == 0
    assert mapped[1]["end"] == 0.5
    assert all(a["end"] <= b["start"] for a, b in zip(mapped, mapped[1:], strict=False))


def test_spelled_number_uses_complete_interval():
    observed = [
        dict(text="vinte", start=0, end=0.3),
        dict(text="e", start=0.3, end=0.4),
        dict(text="quatro", start=0.4, end=0.7),
        dict(text="dentes", start=0.7, end=1),
    ]
    mapped = align_caption("24 dentes", observed, 1)
    assert mapped[0]["start"] == 0 and mapped[0]["end"] == 0.7


def test_hundred_uses_all_observed_words_without_changing_caption_text():
    observed = [
        dict(text="cento", start=0, end=0.3),
        dict(text="e", start=0.3, end=0.4),
        dict(text="vinte", start=0.4, end=0.8),
        dict(text="graus", start=0.8, end=1.1),
    ]
    mapped = align_caption("120 graus", observed, 1.1)
    assert mapped[0]["text"] == "120"
    assert mapped[0]["start"] == 0 and mapped[0]["end"] == pytest.approx(0.8)
    assert mapped[1]["start"] == pytest.approx(0.8)


def test_rejects_invalid_word_times():
    with pytest.raises(ValueError):
        align_caption("pro céu", [dict(text="para", start=1, end=-1)], 2)


def test_alignment_preserves_raw_qa_and_refuses_stale_audio(tmp_path):
    (tmp_path / "testes").mkdir()
    wav = tmp_path / "voice.wav"
    wav.write_bytes(b"unchanged audio")
    sha = hashlib.sha256(wav.read_bytes()).hexdigest()
    value = record(
        "pro céu",
        "para o céu",
        sha256=sha,
        duration=1,
        words=[
            dict(text="para", start=0, end=0.3),
            dict(text="o", start=0.3, end=0.4),
            dict(text="céu", start=0.4, end=0.8),
        ],
    )
    raw = json.dumps(dict(passed=True, frases=[value]))
    (tmp_path / "testes/qa-narracao.json").write_text(raw)
    (tmp_path / "roteiro.json").write_text(
        json.dumps(dict(frases=[dict(texto="pro céu")]))
    )
    (tmp_path / "narracao-relatorio.json").write_text(
        json.dumps(dict(frases=[dict(wav="voice.wav")]))
    )
    target = write_alignment(tmp_path)
    saved = json.loads((tmp_path / target).read_text())
    assert (tmp_path / "testes/qa-narracao.json").read_text() == raw
    assert saved["frases"][0]["asr_words"] == value["words"]
    assert saved["frases"][0]["words"][0]["end"] == 0.4
    wav.write_bytes(b"changed audio")
    with pytest.raises(ValueError, match="stale"):
        write_alignment(tmp_path)


def test_meaning_contrast_is_not_tolerated_by_percentage():
    result = fidelity(
        record(
            (
                "Você observa este mecanismo durante a demonstração e percebe "
                "que a velocidade aumenta lentamente."
            ),
            (
                "Você observa este mecanismo durante a demonstração e percebe "
                "que a velocidade diminui lentamente."
            ),
        )
    )
    assert not result["passed"] and "MEANING_CRITICAL_MISMATCH" in result["reasons"]


def test_reverse_number_expansion_has_no_overlapping_words():
    mapped = align_caption(
        "vinte e quatro dentes",
        [dict(text="24", start=0, end=0.8), dict(text="dentes", start=0.8, end=1)],
        1,
    )
    assert [w["text"] for w in mapped] == ["vinte", "e", "quatro", "dentes"]
    assert mapped[2]["end"] == pytest.approx(0.8)
    assert all(a["end"] <= b["start"] for a, b in zip(mapped, mapped[1:], strict=False))


def test_number_order_is_protected():
    result = fidelity(
        record(
            (
                "A peça passa de 12 para 24 dentes ao longo desta "
                "demonstração com várias etapas."
            ),
            (
                "A peça passa de 24 para 12 dentes ao longo desta "
                "demonstração com várias etapas."
            ),
        )
    )
    assert "NUMBER_MISMATCH" in result["reasons"]


def test_cached_failed_asr_is_rechecked_without_recognition(tmp_path, monkeypatch):
    import sys

    from autoshorts import speech_qa

    (tmp_path / "testes").mkdir()
    wav = tmp_path / "voice.wav"
    wav.write_bytes(b"identical audio for repeated captions")
    sha = hashlib.sha256(wav.read_bytes()).hexdigest()
    text = "Apontado pro céu."
    cached = record(
        text,
        "Apontado para o céu.",
        sha256=sha,
        words=[dict(text="céu", start=0.5, end=1)],
        tail_check=dict(passed=True),
    )
    cached.update(frase=99, passed=False)
    (tmp_path / "testes/qa-narracao.json").write_text(json.dumps(dict(frases=[cached])))
    (tmp_path / "roteiro.json").write_text(
        json.dumps(dict(frases=[dict(texto=text)] * 2))
    )
    (tmp_path / "narracao-relatorio.json").write_text(
        json.dumps(dict(frases=[dict(wav="voice.wav", metadata=dict(duration=1))] * 2))
    )
    monkeypatch.setattr(speech_qa, "check_record", lambda record, path: record)
    monkeypatch.setattr(sys, "argv", ["speech_qa", str(tmp_path)])
    with pytest.raises(SystemExit) as exit_status:
        speech_qa.main()
    assert exit_status.value.code == 0
    report = json.loads((tmp_path / "testes/qa-narracao.json").read_text())
    assert report["passed"]
    assert [r["frase"] for r in report["frases"]] == [1, 2]
    assert all(r["heard"] == "Apontado para o céu." for r in report["frases"])

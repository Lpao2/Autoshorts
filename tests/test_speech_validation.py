import pytest

from autoshorts.speech_validation import words


@pytest.mark.parametrize(
    "a,b",
    [
        ("doze dentes", "12 dentes"),
        ("vinte e quatro", "24"),
        ("duas engrenagens", "2 engrenagens"),
        ("quarenta e dois", "42"),
        ("cento e vinte", "120"),
        ("cento e vinte e quatro", "124"),
        ("cem", "100"),
        ("duzentas e dez", "210"),
        ("novecentos e noventa e nove", "999"),
        ("tórque", "torque"),
        ("120 RPM", "120 rotações por minuto"),
        ("Por que gira?", "Porque gira?"),
    ],
)
def test_equivalence(a, b):
    assert words(a) == words(b)


def test_different_numbers_still_differ():
    assert words("doze") != words("vinte e quatro")
    assert words("vinte e quatro") != words("24 dentes ausentes")
    assert words("cento e vinte graus") != words("cento e dez graus")
    assert words("cento e vinte graus") != words("mil e vinte graus")


def test_incomplete_hundred_stays_incomplete_instead_of_crashing():
    assert words("cento e") == ["100", "e"]
    assert words("cento e") != words("cento e vinte")


@pytest.mark.parametrize(
    "a,b",
    [
        ("Pra ver a ocular", "Para ver a ocular"),
        ("pro céu", "para o céu"),
        ("pros lados", "para os lados"),
        ("pras estrelas", "para as estrelas"),
        ("num alvo distante", "em um alvo distante"),
        ("numa lente", "em uma lente"),
        ("pela ocular", "por a ocular"),
    ],
)
def test_controlled_portuguese_contractions(a, b):
    assert words(a) == words(b)


def test_normalization_preserves_negation_quantity_and_technical_spelling():
    assert words("Nunca aponte pro Sol") != words("Aponte para o Sol")
    assert words("12 dentes") != words("24 dentes")
    assert words("alinhe a buscadora") != words("a linha buscadora")
    assert words("ocular") != words("colar")
    assert words("120 RPM") != words("60 rotações por minuto")


def test_exact_conter_boundary_keeps_source_timing_and_meaning_guards():
    from autoshorts.speech_validation import units

    assert words("Mas conter ferro não basta") == words("Mas com ter ferro não basta")
    assert words("conter ferro não basta") != words("conter ferro basta")
    assert words("conter 12 grãos") != words("com ter 24 grãos")
    assert words("conter ferro") != words("ter ferro")
    assert units([{"text": "com"}, {"text": "ter"}]) == [
        {"text": "conter", "sources": [0, 1]}
    ]

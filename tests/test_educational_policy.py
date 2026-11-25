import copy

import pytest

from autoshorts.educational_policy import duration_observation, policy


def script(kind="simples"):
    return dict(
        frases=[
            dict(
                texto=(
                    "Imagine apertar as pontas de uma régua fina. "
                    "Ela dobra para o lado."
                )
            ),
            dict(
                texto=(
                    "Um pilar pode se comportar assim. "
                    "Esse comportamento se chama flambagem."
                )
            ),
        ],
        didatica=dict(
            version=1,
            complexidade=kind,
            ideiaCentral="Um desvio aumenta a curvatura.",
            ancoraConcreta="Imagine apertar as pontas de uma régua fina",
            ponteParaMecanismo="Um pilar pode se comportar assim",
            justificativaComplexidade="Uma causa diretamente observável.",
            termosEssenciais=[
                dict(termo="flambagem", explicacaoNaFala="Ela dobra para o lado")
            ],
        ),
    )


def test_measured_duration_and_legacy_compatibility():
    assert policy({}) is None
    assert duration_observation({}, 45) is None
    for kind, bounds in [("simples", [60, 90]), ("complexa", [90, 120])]:
        s = script(kind)
        assert policy(s)["target_seconds"] == bounds
        assert duration_observation(s, bounds[0])["within_target"]
        assert duration_observation(s, bounds[1])["within_target"]
        assert duration_observation(s, bounds[0] - 1)["warning"]


def test_metadata_cannot_claim_missing_explanations():
    s = script()
    original = copy.deepcopy(s)
    policy(s)
    assert s == original
    s["didatica"]["termosEssenciais"][0]["explicacaoNaFala"] = (
        "Uma explicação ausente da fala"
    )
    with pytest.raises(ValueError, match="must occur"):
        policy(s)
    s = script()
    s["didatica"]["ancoraConcreta"] = "Outra analogia nunca narrada"
    with pytest.raises(ValueError, match="actually appear"):
        policy(s)


def test_remove_only_unused_glossary_labels_not_missing_explanations():
    from autoshorts.educational_policy import reconcile_annotations

    s = script()
    speech = copy.deepcopy(s["frases"])
    s["didatica"]["termosEssenciais"].append(
        dict(termo="curvatura lateral", explicacaoNaFala="Ela dobra para o lado")
    )
    reconcile_annotations(s)
    assert s["frases"] == speech
    assert len(s["didatica"]["termosEssenciais"]) == 1
    assert s["didatica"]["annotationCorrections"][0]["termo"] == "curvatura lateral"
    assert policy(s)
    bad = script()
    bad["didatica"]["termosEssenciais"][0]["explicacaoNaFala"] = (
        "Isto nunca foi dito antes"
    )
    with pytest.raises(ValueError, match="must occur"):
        policy(reconcile_annotations(bad))

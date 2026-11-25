import copy

import pytest

from autoshorts.narrative_policy import validate_story


def story():
    roles = [
        "gancho",
        "tentativa",
        "consequencia",
        "descoberta",
        "comparacao",
        "desfecho",
    ]
    return dict(
        narrativa=dict(
            version=1,
            **{
                key: "Uma situação concreta com causa e resultado."
                for key in ("gancho", "problema", "descoberta", "desfecho")
            },
        ),
        frases=[
            dict(
                funcaoNarrativa=role,
                mudancaVisual="A tela desliza para encontrar o novo foco.",
                personagemObrigatorio=i in (0, 1, 5),
                acaoPersonagem="Observa a imagem e aponta para o anteparo.",
                **({"objetoMovel": "anteparo"} if i in (1, 3, 4) else {}),
            )
            for i, role in enumerate(roles)
        ],
    )


def test_new_story_and_legacy_compatibility():
    validate_story(story(), required=True)
    validate_story({"frases": []})
    with pytest.raises(ValueError, match="narrativa"):
        validate_story({"frases": []}, required=True)


def guided():
    value = story()
    value["narrativa"].update(
        version=2,
        estrutura="entrada_transformacao_saida",
        perguntaCentral="Como a entrada se transforma neste resultado?",
        respostaSimples="A peça muda o movimento e produz a saída.",
        papelPersonagem="Guia que observa o mecanismo no início.",
        pendenciasTecnicas=[],
    )
    for phrase, role in zip(
        value["frases"],
        ["gancho", "observacao", "explicacao", "observacao", "descoberta", "conclusao"],
        strict=True,
    ):
        phrase.update(funcaoNarrativa=role, personagemObrigatorio=False)
        phrase.pop("objetoMovel", None)
    value["frases"][0]["personagemObrigatorio"] = True
    value["frases"][1].update(
        mudancaVisual="Sem mudança: observar a posição da peça antes de ligar.",
        hold=True,
    )
    value["frases"][2]["objetoMovel"] = "anteparo"
    return value


def test_v2_demonstration_needs_no_forced_failure_actor_quota_or_motion_quota():
    value = guided()
    validate_story(value, required=True)
    assert sum(p.get("personagemObrigatorio") is True for p in value["frases"]) == 1
    assert sum(bool(p.get("objetoMovel")) for p in value["frases"]) == 1


@pytest.mark.parametrize(
    "problem", ["structure", "technical", "hook", "actor", "object"]
)
def test_v2_keeps_declared_actor_object_and_technical_requirements(problem):
    value = guided()
    if problem == "structure":
        value["narrativa"]["estrutura"] = "qualquer_coisa"
    elif problem == "technical":
        value["narrativa"]["pendenciasTecnicas"] = ["Falta confirmar a relação física."]
    elif problem == "hook":
        value["frases"][0]["funcaoNarrativa"] = "observacao"
    elif problem == "actor":
        value["frases"][0]["acaoPersonagem"] = ""
    else:
        value["frases"][2]["objetoMovel"] = "personagem"
    with pytest.raises(ValueError):
        validate_story(value, required=True)


@pytest.mark.parametrize("missing", ["hook", "actor", "action", "movement", "cause"])
def test_rejects_new_story_without_required_narrative_elements(missing):
    value = copy.deepcopy(story())
    if missing == "hook":
        value["frases"][0]["funcaoNarrativa"] = "comparacao"
    elif missing == "actor":
        value["frases"][0]["personagemObrigatorio"] = False
    elif missing == "action":
        value["frases"][0]["acaoPersonagem"] = ""
    elif missing == "movement":
        for phrase in value["frases"]:
            phrase.pop("objetoMovel", None)
    elif missing == "cause":
        for phrase in value["frases"]:
            phrase["funcaoNarrativa"] = (
                "comparacao"
                if phrase["funcaoNarrativa"] == "tentativa"
                else "problema"
                if phrase["funcaoNarrativa"] == "consequencia"
                else phrase["funcaoNarrativa"]
            )
    with pytest.raises(ValueError):
        validate_story(value, required=True)


def test_multiple_real_moving_parts_supported_without_dropping_any():
    value = guided()
    value["frases"][2]["objetoMovel"] = ["esteira", "pistao"]
    validate_story(value, required=True)
    assert value["frases"][2]["objetoMovel"] == ["esteira", "pistao"]


@pytest.mark.parametrize(
    "target", [[], [""], ["peca", "peca"], ["peca", "personagem"], ["peca", {}], 42]
)
def test_invalid_multiple_moving_parts_remain_blocking(target):
    value = guided()
    value["frases"][2]["objetoMovel"] = target
    with pytest.raises(ValueError):
        validate_story(value, required=True)

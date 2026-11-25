import copy
import subprocess
from pathlib import Path

import pytest

from autoshorts.assembly_policy import GUIDANCE, install, validate


def fixture():
    script = dict(
        frases=[
            dict(plano="goal", texto="Vamos montar algo útil."),
            dict(
                plano="base",
                texto="Uma base sustenta o conjunto. Sem perder a base da conversa!",
            ),
            dict(plano="motor", texto="O motor faz o eixo girar."),
            dict(plano="final", texto="Agora funciona. Segue o canal."),
        ]
    )
    script["montagemGuiada"] = dict(
        version=1,
        mode="construction",
        subject="machine",
        system_object_id="system",
        foundation_ids=["base"],
        mechanism_ids=["motor"],
        goal="Construir um mecanismo compreensível",
        reward="O mecanismo funciona como esperado",
        components=[
            dict(
                id="base",
                object_id="base_real",
                need="Precisamos sustentar o conjunto",
                name="base",
                function="sustenta o conjunto",
                cue=dict(plan="base", word="base"),
                duration=0.8,
                offset=[0, 0.5, 0],
                dependencies=[],
            ),
            dict(
                id="motor",
                object_id="motor_real",
                need="Precisamos movimentar um eixo",
                name="motor",
                function="faz o eixo girar",
                cue=dict(plan="motor", word="motor"),
                duration=0.9,
                offset=[0, 0.6, 0],
                dependencies=["base"],
            ),
        ],
        causalChecks=[dict(id="giro_eixo", object_id="eixo_observavel", observable="rotation", requires=["motor"])],
        narrativeBeat=dict(
            kind="humor",
            plans=["base"],
            text="Sem perder a base da conversa",
            reason="Trocadilho breve ligado à peça apresentada",
        ),
    )
    return script


def test_new_contract_and_legacy():
    assert validate({}) is None
    with pytest.raises(ValueError):
        validate({}, required=True)
    s = fixture()
    original = copy.deepcopy(s)
    assert validate(s, required=True) == s["montagemGuiada"]
    assert s == original
    assert "PADRÃO APROVADO H" in GUIDANCE


@pytest.mark.parametrize(
    "bad", ["name", "function", "cue", "dependencies", "duplicate", "humor", "cta"]
)
def test_reject_cosmetic_or_false_contract(bad):
    s = fixture()
    c = s["montagemGuiada"]["components"][0]
    if bad in {"name", "function"}:
        c[bad] = "Texto que não está na narração"
    if bad == "cue":
        c["cue"]["word"] = "inexistente"
    if bad == "dependencies":
        c["dependencies"] = ["motor"]
    if bad == "duplicate":
        s["montagemGuiada"]["components"][1]["object_id"] = c["object_id"]
    if bad == "humor":
        s["montagemGuiada"]["narrativeBeat"]["text"] = "Piada ausente do vídeo"
    if bad == "cta":
        c["cue"]["plan"] = "final"
    with pytest.raises(ValueError):
        validate(s)


def test_contrast_requires_real_rewind():
    s = fixture()
    s["montagemGuiada"]["narrativeBeat"] = dict(
        kind="contrast_rewind",
        plans=["goal"],
        trial_plan="goal",
        missing_component="motor",
        rewind_event_id="volta",
        reason="Mostrar por que o motor é necessário",
    )
    with pytest.raises(ValueError, match="real causal rewind"):
        validate(s)
    s["rewindDirector"] = dict(
        events=[dict(id="volta", type="causal_branch", at=dict(plano="base"))]
    )
    assert validate(s)


def test_runtime_and_installation(tmp_path):
    target = install(tmp_path)
    assert (
        target.read_bytes()
        == Path("src/autoshorts/assets/assembly-director.js").read_bytes()
    )
    subprocess.run(
        ["node", str(Path(__file__).parent / "js/assembly_director.cjs")],
        check=True,
        capture_output=True,
        text=True,
    )


def test_machine_cannot_be_disguised_as_causal_layers():
    s = fixture()
    s["montagemGuiada"]["mode"] = "causal_layers"
    with pytest.raises(ValueError, match="constructed"):
        validate(s, required=True)


def test_foundation_and_complete_root_required():
    s = fixture()
    del s["montagemGuiada"]["system_object_id"]
    with pytest.raises(ValueError, match="complete mechanism"):
        validate(s, required=True)
    s = fixture()
    s["montagemGuiada"]["foundation_ids"] = ["not_installed"]
    with pytest.raises(ValueError, match="Foundation"):
        validate(s, required=True)


def test_optional_narrative_beat_keeps_structural_checks():
    s = fixture()
    del s["montagemGuiada"]["narrativeBeat"]
    assert validate(s, required=True) == s["montagemGuiada"]
    s["montagemGuiada"]["mode"] = "causal_layers"
    with pytest.raises(ValueError, match="constructed"):
        validate(s, required=True)
    s["montagemGuiada"]["mode"] = "construction"
    s["montagemGuiada"]["narrativeBeat"] = {"kind": "humor"}
    with pytest.raises(ValueError, match="plans and a reason"):
        validate(s, required=True)

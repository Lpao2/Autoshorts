import copy
import json

import pytest

from autoshorts.camera_editing import acceptance, candidate, validated_render_args


@pytest.fixture
def review(tmp_path):
    (tmp_path / "testes").mkdir()
    script = {
        "direcaoVisual": {"version": 1, "editing": "motivated"},
        "frases": [
            {"plano": "first", "objetoMovel": "gear"},
            {"plano": "second", "objetoMovel": "gear"},
        ],
    }
    (tmp_path / "roteiro.json").write_text(json.dumps(script))
    scenes = {
        "cenas": [
            {"plano": "first", "corrigir": []},
            {
                "plano": "second",
                "corrigir": [
                    "mesma câmera da frase 1: mude o plano",
                    "câmera parada: use movimento",
                ],
            },
        ]
    }
    (tmp_path / "testes/cenas.json").write_text(json.dumps(scenes))
    (tmp_path / "testes/revisao.txt").write_text(
        "RESULTADO: CORRIGIR (2 coisas pra corrigir)"
    )
    plans = {
        key: {
            "shot": "same_take",
            "intent": "manter",
            "reason": "O mecanismo em movimento revela a causa da redução.",
        }
        for key in ("first", "second")
    }
    audit = {
        "passed": True,
        "frames": 30,
        "failures": [],
        "errors": [],
        "camera_editing": {"version": 1, "plans": plans},
    }
    return tmp_path, script, scenes, audit


def test_only_declared_continuity_after_dense_validation(review):
    root, _, _, audit = review
    assert candidate(root)
    assert len(acceptance(root, audit)["accepted"]) == 2
    assert "--sem-revisar" not in validated_render_args(root, root, ["node", "render"])


@pytest.mark.parametrize(
    "failure",
    [
        "different_take",
        "missing_reason",
        "no_moving_object",
        "dense_failure",
        "insufficient_samples",
        "no_policy",
        "geometry_failure",
        "global_failure",
        "missing_plan",
    ],
)
def test_never_waives_other_failures_or_missing_evidence(review, failure):
    root, script, scenes, original = review
    audit = copy.deepcopy(original)
    if failure == "different_take":
        audit["camera_editing"]["plans"]["second"]["shot"] = "new_take"
    elif failure == "missing_reason":
        audit["camera_editing"]["plans"]["second"]["reason"] = ""
    elif failure == "no_moving_object":
        script["frases"][1].pop("objetoMovel")
    elif failure == "dense_failure":
        audit["passed"] = False
    elif failure == "insufficient_samples":
        audit["frames"] = 0
    elif failure == "no_policy":
        script["direcaoVisual"] = {}
    elif failure == "geometry_failure":
        scenes["cenas"][1]["corrigir"][1] = "personagem colado na câmera"
    elif failure == "global_failure":
        (root / "testes/revisao.txt").write_text(
            "RESULTADO: CORRIGIR (3 coisas pra corrigir)"
        )
    else:
        audit.pop("camera_editing")
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "testes/cenas.json").write_text(json.dumps(scenes))
    assert acceptance(root, audit) is None


def test_stale_camera_report_cannot_mask_new_command_failure(review):
    from autoshorts.visual_repair import _local_review

    root, _, _, _ = review

    def failed_command(*args):
        raise RuntimeError("Infrastructure failed before native review")

    with pytest.raises(RuntimeError, match="Infrastructure"):
        _local_review(root, root, ["node", "render"], failed_command)


def test_actor_pause_and_measured_motion_are_reconciled_per_plan(review):
    root, script, scenes, audit = review
    script["direcaoVisual"]["acting"] = "beats"
    script["frases"][0]["personagemObrigatorio"] = True
    script["frases"][1]["personagemObrigatorio"] = False
    scenes["cenas"][0]["corrigir"] = ["personagem parado: dê uma ação"]
    scenes["cenas"][1]["corrigir"].append("personagem parado: dê uma ação")
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "testes/cenas.json").write_text(json.dumps(scenes))
    (root / "testes/revisao.txt").write_text(
        "RESULTADO: CORRIGIR (4 coisas pra corrigir)"
    )
    audit["acting"] = [
        dict(
            plan="first",
            required=True,
            passed=True,
            measured_joints=7,
            max_angle_radians=0.4,
        ),
        dict(
            plan="second",
            required=False,
            passed=False,
            measured_joints=7,
            max_angle_radians=0,
        ),
    ]
    assert len(acceptance(root, audit)["accepted"]) == 4
    for invalid in [
        dict(passed=False),
        dict(max_angle_radians=0),
        dict(measured_joints=0),
        dict(required=False),
    ]:
        changed = copy.deepcopy(audit)
        changed["acting"][0].update(invalid)
        assert acceptance(root, changed) is None
    audit.pop("acting")
    assert acceptance(root, audit) is None


def test_only_verified_final_card_may_extend_script(review):
    root, script, scenes, audit = review
    script["direcaoVisual"]["acting"] = "beats"
    scenes["cenas"].append(
        dict(plano="cartao", corrigir=["personagem parado: dê uma ação"])
    )
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "testes/cenas.json").write_text(json.dumps(scenes))
    (root / "testes/revisao.txt").write_text(
        "RESULTADO: CORRIGIR (3 coisas pra corrigir)"
    )
    audit["frames"] = 45
    audit["timeline_plans"] = [
        dict(plan="first", tail=False),
        dict(plan="second", tail=False),
        dict(plan="cartao", tail=True),
    ]
    audit["acting"] = [
        dict(
            plan="cartao",
            required=False,
            passed=False,
            measured_joints=7,
            max_angle_radians=0,
        )
    ]
    assert acceptance(root, audit)
    audit["timeline_plans"][-1]["tail"] = False
    assert acceptance(root, audit) is None
    audit.pop("timeline_plans")
    assert acceptance(root, audit) is None


def test_comparison_hold_needs_explicit_intent_and_real_visibility(review):
    root, script, _, audit = review
    script["frases"][1].pop("objetoMovel")
    script["frases"][1]["mostra"] = ["head", "paper"]
    (root / "roteiro.json").write_text(json.dumps(script))
    audit["camera_editing"]["plans"]["second"]["hold"] = True
    audit["object_visibility"] = [
        dict(plan="second", objects=["head", "paper"], samples=9, all_visible=True)
    ]
    assert acceptance(root, audit)
    for field, value in [("samples", 6), ("all_visible", False), ("objects", ["fake"])]:
        changed = copy.deepcopy(audit)
        changed["object_visibility"][0][field] = value
        assert acceptance(root, changed) is None
    audit["camera_editing"]["plans"]["second"]["hold"] = False
    assert acceptance(root, audit) is None


def test_duplicate_tail_name_cannot_override_spoken_actor_measurement(review):
    root, script, scenes, audit = review
    script["direcaoVisual"]["acting"] = "beats"
    script["frases"][1]["personagemObrigatorio"] = True
    scenes["cenas"][1]["corrigir"] = [ACTOR := "personagem parado: dê uma ação"]
    scenes["cenas"].append(dict(plano="second", corrigir=[ACTOR]))
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "testes/cenas.json").write_text(json.dumps(scenes))
    (root / "testes/revisao.txt").write_text(
        "RESULTADO: CORRIGIR (2 coisas pra corrigir)"
    )
    audit["frames"] = 45
    audit["timeline_plans"] = [
        dict(plan="first", tail=False),
        dict(plan="second", tail=False),
        dict(plan="second", tail=True),
    ]
    audit["acting"] = [
        dict(plan="first", required=False, passed=False),
        dict(
            plan="second",
            required=True,
            passed=True,
            measured_joints=7,
            max_angle_radians=0.3,
        ),
        dict(plan="second", required=False, passed=False),
    ]
    assert acceptance(root, audit)
    audit["acting"][1]["passed"] = False
    assert acceptance(root, audit) is None


def test_similar_image_needs_measured_motion_for_every_declared_target(review):
    root, script, scenes, audit = review
    script["frases"][1]["objetoMovel"] = ["gear", "piston"]
    scenes["cenas"][1]["corrigir"] = [
        "imagem quase igual à da frase 1: mostre outra coisa"
    ]
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "testes/cenas.json").write_text(json.dumps(scenes))
    (root / "testes/revisao.txt").write_text("RESULTADO: CORRIGIR (1 coisa)")
    assert candidate(root)
    assert acceptance(root, audit) is None
    audit["object_motion"] = [
        dict(plan="first", targets={}),
        dict(
            plan="second",
            targets={
                "gear": dict(distinct_transforms=15),
                "piston": dict(distinct_transforms=1),
            },
        ),
    ]
    assert acceptance(root, audit) is None
    audit["object_motion"][1]["targets"]["piston"]["distinct_transforms"] = 12
    assert acceptance(root, audit)
    audit["passed"] = False
    assert acceptance(root, audit) is None


def test_new_anchor_group_requires_explicit_passed_smooth_boundary(review):
    root, _, _, audit = review
    audit["camera_editing"]["plans"]["first"]["shot"] = "anchor_0"
    audit["camera_editing"]["plans"]["second"]["shot"] = "anchor_1"
    assert acceptance(root, audit) is None
    audit["camera_continuity"] = dict(
        anchored=True,
        groups=[dict(start=0), dict(start=5)],
        segments=[dict(mode="smooth", at=5)],
    )
    audit["transition_checks"] = [dict(at=5, passed=True)]
    assert acceptance(root, audit)
    audit["transition_checks"][0]["passed"] = False
    assert acceptance(root, audit) is None
    audit["transition_checks"][0]["passed"] = True
    audit["camera_continuity"]["segments"][0]["mode"] = "cut"
    assert acceptance(root, audit) is None


def test_similar_image_observation_needs_explicit_hold_and_visible_subjects(review):
    root, script, scenes, audit = review
    script["frases"][1].pop("objetoMovel")
    script["frases"][1]["mostra"] = ["gear"]
    scenes["cenas"][1]["corrigir"] = [
        "imagem quase igual à da frase 1: mostre outra coisa"
    ]
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "testes/cenas.json").write_text(json.dumps(scenes))
    (root / "testes/revisao.txt").write_text("RESULTADO: CORRIGIR (1 coisa)")
    assert acceptance(root, audit) is None
    audit["camera_editing"]["plans"]["second"]["hold"] = True
    audit["object_visibility"] = [
        dict(plan="first"),
        dict(plan="second", objects=["gear"], samples=9, all_visible=True),
    ]
    assert acceptance(root, audit)
    audit["object_visibility"][1]["all_visible"] = False
    assert acceptance(root, audit) is None

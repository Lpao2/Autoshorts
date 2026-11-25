import json
import shutil

import pytest

from autoshorts.scene_codex_repair import attempt, patch_source, repair_gate


@pytest.fixture
def scene(tmp_path):
    root = tmp_path / "episode"
    (root / "testes").mkdir(parents=True)
    machine = tmp_path / "machine"
    (machine / "motor").mkdir(parents=True)
    (machine / "motor/kit.js").write_text("K.lugar = x => x;")
    phrases = [
        dict(
            plano=f"scene_{i}",
            texto=(
                "Uma explicação detalhada sobre as peças que trabalham "
                "juntas neste mecanismo para mostrar como ele funciona."
            ),
            mostra=["piece"],
            camera="medio",
            acao="move",
        )
        for i in range(7)
    ]
    source = (
        "const broken = 1; const scenes="
        + json.dumps([p["plano"] for p in phrases])
        + ";"
    )
    value = dict(
        schema_version=1,
        title="Teste",
        description="Teste",
        cover_text="Teste",
        tags=["teste"],
        scene_plan=" ".join(p["plano"] for p in phrases),
        scene_js=source,
        script_json=json.dumps(dict(frases=phrases)),
    )
    (root / "cena.js").write_text(source)
    (root / "roteiro.json").write_text(value["script_json"])
    (root / "testes/model-response.json").write_text(json.dumps(value))
    return root, machine


def provider(*args, **kwargs):
    assert kwargs["model"] == "gpt-6.1-sol"
    assert kwargs["reasoning_effort"] == "high"
    assert kwargs["timeout"] == 600
    return dict(
        explanation="Fix",
        patches=[dict(old="const broken = 1", new="const broken = 2")],
    ), {"usage": {"input_tokens": 123}}


def node():
    value = shutil.which("node")
    if not value:
        pytest.skip("Node unavailable")
    return value


def test_repair_receives_selected_real_contract_and_checks_snapshot(scene, monkeypatch):
    from autoshorts.scene_codex_repair import prompt_for

    root, machine = scene
    manual = root / "actor-manual.md"
    manual.write_text(
        "REAL_PROFILE_CONTRACT: usar action explicar, não alongar braços."
    )
    row = dict(namespace="MPActorV1", manuals=[str(manual)])
    selection = dict(environment=None, shared=dict(actors=[row], actions=[]))
    (root / "testes/visual-selection.json").write_text(json.dumps(selection))
    with (root / "cena.js").open("a") as f:
        f.write("\nconst actor = K.MPActorV1;")
    checked = []
    monkeypatch.setattr(
        "autoshorts.visual_catalog.assert_bundle", lambda s: checked.append(s)
    )
    prompt = prompt_for(root, machine, "visual_review", RuntimeError("outside reach"))
    assert checked == [selection]
    assert "REAL_PROFILE_CONTRACT" in prompt
    assert "selected_resource_contracts" in prompt

    def changed_snapshot(_):
        raise ValueError("Selected runtime checksum changed")

    monkeypatch.setattr("autoshorts.visual_catalog.assert_bundle", changed_snapshot)
    with pytest.raises(ValueError, match="checksum changed"):
        prompt_for(root, machine, "visual_review", RuntimeError("outside reach"))


def test_literal_patches_reject_ambiguous_overlapping_and_large_changes():
    for patches in [
        [dict(old="a", new="b")],
        [dict(old="abc", new="d"), dict(old="bc", new="e")],
        [dict(old="abcabc", new="x" * 16001)],
    ]:
        with pytest.raises(ValueError):
            patch_source("abcabc", dict(explanation="Fix", patches=patches))


def test_known_fix_is_validated_and_does_not_change_narration(scene):
    root, machine = scene
    original = (root / "roteiro.json").read_bytes()

    def validator():
        if "broken = 1" in (root / "cena.js").read_text():
            raise RuntimeError("Runtime scene error")
        return "validated"

    assert (
        repair_gate(
            root, machine, "visual_review", validator, node=node(), provider=provider
        )
        == "validated"
    )
    journal = json.loads((root / "testes/codex-repair/journal.json").read_text())
    assert journal["attempts"][0]["status"] == "VALIDATED"
    assert (root / "roteiro.json").read_bytes() == original
    assert (root / "testes/codex-repair/1/before.js").exists()


def test_two_attempts_shared_across_gates_and_invalid_syntax_rejected(scene):
    root, machine = scene

    def invalid(*a, **kw):
        return dict(
            explanation="Oops",
            patches=[dict(old="const broken = 1", new="const broken = ;")],
        ), {}

    for stage in ["syntax", "visual_review"]:
        with pytest.raises(ValueError, match="syntax rejected"):
            attempt(
                root, machine, stage, RuntimeError("bad"), node=node(), provider=invalid
            )
    with pytest.raises(RuntimeError, match="exhausted"):
        attempt(
            root,
            machine,
            "visual_review_final",
            RuntimeError("bad"),
            node=node(),
            provider=provider,
        )
    assert "broken = 1" in (root / "cena.js").read_text()


def test_timeout_is_journaled_and_never_rebilled(scene):
    root, machine = scene
    calls = []

    def timeout(*a, **kw):
        calls.append(1)
        raise TimeoutError("lost connection")

    with pytest.raises(TimeoutError):
        attempt(root, machine, "visual_review", "bad", node=node(), provider=timeout)
    with pytest.raises(RuntimeError, match="uncertain"):
        attempt(root, machine, "visual_review", "bad", node=node(), provider=timeout)
    assert len(calls) == 1


def test_failed_validation_restores_source_and_keeps_evidence(scene):
    root, machine = scene
    original = (root / "cena.js").read_bytes()

    def validator():
        raise RuntimeError("still broken")

    def next_patch(*a, **kw):
        source = (root / "cena.js").read_text()
        value = "1" if "broken = 1" in source else "2"
        return dict(
            explanation="fix",
            patches=[
                dict(old="broken = " + value, new="broken = " + str(int(value) + 1))
            ],
        ), {}

    with pytest.raises(RuntimeError, match="bounded"):
        repair_gate(
            root, machine, "visual_review", validator, node=node(), provider=next_patch
        )
    assert (root / "cena.js").read_bytes() == original
    entries = json.loads((root / "testes/codex-repair/journal.json").read_text())[
        "attempts"
    ]
    assert len(entries) == 2 and all(
        e["status"] == "VALIDATION_FAILED" for e in entries
    )


def test_published_and_nonvisual_failures_never_call_provider(scene):
    root, machine = scene
    for stage in ["delivery", "speech_qa", "upload"]:
        with pytest.raises(ValueError, match="Only visual"):
            attempt(root, machine, stage, "bad", node=node(), provider=provider)
    (root / "testes/central-receipt.json").write_text("{}")
    with pytest.raises(ValueError, match="Delivered"):
        attempt(root, machine, "visual_review", "bad", node=node(), provider=provider)


def test_network_source_is_rejected_before_apply(scene):
    root, machine = scene

    def network(*a, **kw):
        return dict(
            explanation="bad",
            patches=[dict(old="const broken = 1", new='fetch("https://example.com")')],
        ), {}

    with pytest.raises(ValueError, match="Network"):
        attempt(root, machine, "visual_review", "bad", node=node(), provider=network)
    assert "broken = 1" in (root / "cena.js").read_text()


def test_infrastructure_failure_does_not_spend(scene):
    root, machine = scene

    def forbidden(*args, **kwargs):
        pytest.fail("Must not bill for infrastructure failure")

    with pytest.raises(RuntimeError, match="Infrastructure"):
        attempt(
            root,
            machine,
            "visual_review",
            "Permission denied",
            node=node(),
            provider=forbidden,
        )
    assert not (root / "testes/codex-repair/journal.json").exists()


def test_restart_validates_applied_patch_without_another_call(scene):
    root, machine = scene
    attempt(root, machine, "visual_review", "bad scene", node=node(), provider=provider)

    def forbidden(*args, **kwargs):
        pytest.fail("Applied patch must be validated before another call")

    repair_gate(
        root, machine, "visual_review", lambda: True, node=node(), provider=forbidden
    )
    entry = json.loads((root / "testes/codex-repair/journal.json").read_text())[
        "attempts"
    ][0]
    assert entry["status"] == "VALIDATED"


def test_concurrent_scene_edit_is_preserved(scene):
    root, machine = scene

    def editing(*args, **kwargs):
        (root / "cena.js").write_text("// operator edit")
        return provider(*args, **kwargs)

    with pytest.raises(RuntimeError, match="concurrently"):
        attempt(
            root, machine, "visual_review", "bad scene", node=node(), provider=editing
        )
    assert (root / "cena.js").read_text() == "// operator edit"


def test_new_spatial_and_camera_apis_are_provided_to_repair(scene):
    from autoshorts.scene_codex_repair import prompt_for

    root, machine = scene
    path = root / "roteiro.json"
    script = json.loads(path.read_text())
    script.update(
        espacoSeguro={"version": 1, "required": True}, direcaoVisual={"version": 1}
    )
    path.write_text(json.dumps(script))
    prompt = prompt_for(root, machine, "visual_review", "spatial_uncovered_actor")
    assert "K.espacoSeguro.beside" in prompt
    assert "K.direcaoVisualV1.fitCamera" in prompt
    assert len(prompt.encode()) < 100000


def test_repair_schema_declares_the_applicator_patch_limits():
    from autoshorts.scene_codex_repair import SCHEMA

    patches = SCHEMA["properties"]["patches"]
    assert patches["minItems"] == 1 and patches["maxItems"] == 8

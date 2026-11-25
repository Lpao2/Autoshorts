import hashlib
import json
import shutil

import pytest

from autoshorts.repair_memory import guidance, lessons, promote, reuse


@pytest.fixture
def example(tmp_path, monkeypatch):
    memory = tmp_path / "memory.json"
    monkeypatch.setenv("AUTOSHORTS_REPAIR_MEMORY", str(memory))
    machine = tmp_path / "machine"
    (machine / "motor").mkdir(parents=True)
    (machine / "motor/kit.js").write_text("K.lugar = x => x;")
    root = machine / "videos" / ("original-" + "a" * 24)
    area = root / "testes/codex-repair/1"
    area.mkdir(parents=True)
    phrases = [
        dict(
            plano=f"p{i}",
            texto=(
                "Uma explicação detalhada de como as peças trabalham juntas "
                "e mostram o mecanismo em movimento nesta demonstração."
            ),
            mostra=["piece"],
            camera="medio",
            acao="move",
        )
        for i in range(7)
    ]
    source = (
        "const broken=2;const plans=" + json.dumps([p["plano"] for p in phrases]) + ";"
    )
    (root / "cena.js").write_text(source)
    (root / "testes/automation.json").write_text(json.dumps(dict(job_id=root.name)))
    (root / "testes/model-response.json").write_text(
        json.dumps(
            dict(
                schema_version=1,
                title="Test",
                description="Test",
                cover_text="Test",
                tags=["test"],
                scene_plan=" ".join(p["plano"] for p in phrases),
                scene_js=source,
                script_json=json.dumps(dict(frases=phrases)),
            )
        )
    )
    (area / "response.json").write_text(
        json.dumps(
            dict(
                explanation="Use correct object",
                patches=[dict(old="broken=1", new="broken=2")],
            )
        )
    )
    (area.parent / "journal.json").write_text(
        json.dumps(
            dict(
                attempts=[
                    dict(
                        attempt=1,
                        status="VALIDATED",
                        stage="visual_review",
                        cause="Invalid object",
                        result_sha256=hashlib.sha256(source.encode()).hexdigest(),
                    )
                ]
            )
        )
    )
    return root, machine, memory


def test_only_fresh_validated_fixes_are_promoted_and_deduplicated(example):
    root, machine, memory = example
    calls = []

    def verify(*a):
        calls.append(a)

    assert len(promote(root, machine, verifier=verify)) == 1
    promote(root, machine, verifier=verify)
    assert len(json.loads(memory.read_text())["lessons"]) == 1
    assert len(calls) == 2
    assert guidance(machine)[0]["fix"] == "Use correct object"
    (machine / "motor/kit.js").write_text("new incompatible kit")
    assert lessons(machine) == []


def test_failed_or_unverified_repairs_never_teach(example):
    root, machine, memory = example

    def reject(*a):
        raise RuntimeError("stale visual evidence")

    with pytest.raises(RuntimeError):
        promote(root, machine, verifier=reject)
    assert not memory.exists()
    p = root / "testes/codex-repair/journal.json"
    d = json.loads(p.read_text())
    d["attempts"][0]["status"] = "VALIDATION_FAILED"
    p.write_text(json.dumps(d))
    assert promote(root, machine, verifier=lambda *a: None) == []
    assert not memory.exists()


def test_known_fix_is_reused_free_and_failing_reuse_rolls_back(example):
    root, machine, _ = example
    node = shutil.which("node")
    if not node:
        pytest.skip("Node unavailable")
    promote(root, machine, verifier=lambda *a: None)
    good = (root / "cena.js").read_text()
    bad = good.replace("broken=2", "broken=1")
    (root / "cena.js").write_text(bad)

    def validate():
        assert "broken=2" in (root / "cena.js").read_text()

    assert reuse(root, machine, validate, node=node)
    assert (root / "cena.js").read_text() == good
    (root / "cena.js").write_text(bad)

    def fail():
        raise RuntimeError("wrong in this new scene")

    assert not reuse(root, machine, fail, node=node)
    assert (root / "cena.js").read_text() == bad


def test_synthetic_episodes_do_not_pollute_production_memory(example):
    root, machine, memory = example
    (root / "testes/automation.json").write_text(
        json.dumps(dict(job_id=root.name, no_upload=True))
    )
    assert promote(root, machine, verifier=lambda *a: None) == []
    assert not memory.exists()

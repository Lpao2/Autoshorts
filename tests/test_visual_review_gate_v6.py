import hashlib
import json

import pytest

from autoshorts.assembly_policy import install as install_assembly
from autoshorts.visual_repair import enable, inputs, assert_review


def make_episode(tmp_path):
    machine = tmp_path / "machine"
    (machine / "canal/pecas").mkdir(parents=True)
    root = machine / "videos" / "episode"
    (root / "testes").mkdir(parents=True)
    script = {
        "frases": [{"plano": "a", "texto": "Aqui entra o motor"}],
        "montagemGuiada": {"version": 1, "subject": "machine"},
    }
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "cena.js").write_text("// no render in this test")
    enable(root, machine)
    install_assembly(machine)
    (root / "testes/revisao.txt").write_text("RESULTADO: APROVADO")
    return root, machine


def write_evidence(root, machine, *, dense=None, signed=True):
    if dense is not None:
        (root / "testes/visual-dense.json").write_text(json.dumps(dense))
    report = {"passed": True, "inputs": inputs(root, machine)}
    if signed and dense is not None:
        report["dense_sha256"] = hashlib.sha256(
            (root / "testes/visual-dense.json").read_bytes()
        ).hexdigest()
    (root / "testes/visual-review-evidence.json").write_text(json.dumps(report))


def passing():
    return {"schema_version": 1, "passed": True,
            "assembly": {"passed": True},
            "subject_pixels": [{"plan": "a", "time": 1,
                                "objects": [{"id": "motor", "passed": True}]}],
            "assembly_installation_visibility": [
                {"part": "motor", "passed": True, "samples": []}]}


def test_visual_audit_code_always_hashed(tmp_path):
    root, machine = make_episode(tmp_path)
    assert len(inputs(root, machine)["dense_visual_audit"]) == 64


def test_guided_construction_rejects_missing_or_unsigned_dense(tmp_path):
    root, machine = make_episode(tmp_path)
    write_evidence(root, machine)
    with pytest.raises(RuntimeError, match="Dense visual QA missing"):
        assert_review(root, machine)
    write_evidence(root, machine, dense=passing(), signed=False)
    with pytest.raises(RuntimeError, match="unsigned"):
        assert_review(root, machine)


def test_guided_construction_rejects_failed_and_altered_dense(tmp_path):
    root, machine = make_episode(tmp_path)
    dense = passing()
    write_evidence(root, machine, dense=dense)
    assert_review(root, machine)
    dense["passed"] = False
    write_evidence(root, machine, dense=dense)
    with pytest.raises(RuntimeError, match="incomplete or failed"):
        assert_review(root, machine)
    dense = passing()
    write_evidence(root, machine, dense=dense)
    (root / "testes/visual-dense.json").write_text("{}")
    with pytest.raises(RuntimeError, match="changed or unsigned"):
        assert_review(root, machine)


def test_guided_construction_rejects_missing_installation_pixels(tmp_path):
    root, machine = make_episode(tmp_path)
    dense = passing()
    dense.pop("assembly_installation_visibility")
    write_evidence(root, machine, dense=dense)
    with pytest.raises(RuntimeError, match="incomplete or failed"):
        assert_review(root, machine)

"""Regression checks for reusable geometry rules and review invalidation."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from autoshorts.spatial_layout import install
from autoshorts.visual_repair import enable, inputs


def test_spatial_geometry_regressions():
    executable = shutil.which("node")
    three = (
        Path.home() / "Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs"
    )
    if not executable or not three.is_file():
        pytest.skip("Installed Machine Three.js required")
    subprocess.run(
        [executable, str(Path(__file__).parent / "js/spatial_layout.cjs")],
        check=True,
        capture_output=True,
        text=True,
    )


def test_spatial_change_invalidates_visual_review_inputs(tmp_path):
    root = tmp_path / "videos/test"
    root.mkdir(parents=True)
    (root / "cena.js").write_text("// scene")
    (root / "roteiro.json").write_text(
        json.dumps({"frases": [], "espacoSeguro": {"version": 1}})
    )
    enable(root, tmp_path)
    before = inputs(root, tmp_path)
    extension = install(tmp_path)
    extension.write_text(extension.read_text() + "\n// changed spatial logic")
    after = inputs(root, tmp_path)
    assert before["spatial_extension"] != after["spatial_extension"]
    assert before["scene"] == after["scene"]

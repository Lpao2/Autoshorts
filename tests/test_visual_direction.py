"""Framing geometry and preset resource-budget regression tests."""

import shutil
import subprocess
from pathlib import Path

import pytest


def test_camera_fit_and_light_rig():
    node = shutil.which("node")
    three = (
        Path.home() / "Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs"
    )
    if not node or not three.is_file():
        pytest.skip("Installed Machine Three.js required")
    subprocess.run(
        [node, str(Path(__file__).parent / "js/visual_direction.cjs")],
        check=True,
        capture_output=True,
        text=True,
    )


def test_arrow_style_changes_invalidate_visual_evidence(tmp_path):
    import json

    from autoshorts.visual_repair import enable, inputs

    root = tmp_path / "videos/new"
    root.mkdir(parents=True)
    (root / "cena.js").write_text("// scene")
    (root / "roteiro.json").write_text(
        json.dumps(dict(frases=[], direcaoVisual=dict(transitions="continuous-v1")))
    )
    enable(root, tmp_path)
    before = inputs(root, tmp_path)
    extension = tmp_path / "canal/pecas/autoshorts-annotation-readability-v1.js"
    extension.write_text(extension.read_text() + "\n// style revision")
    assert (
        inputs(root, tmp_path)["annotation_readability_extension"]
        != before["annotation_readability_extension"]
    )

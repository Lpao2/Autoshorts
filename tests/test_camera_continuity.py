"""Future-only camera continuity contracts and review invalidation."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from autoshorts.camera_continuity import install
from autoshorts.visual_repair import enable, inputs


def test_runtime_continuity_and_legacy_regressions():
    node = shutil.which("node")
    if (
        not node
        or not (
            Path.home()
            / "Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs"
        ).is_file()
    ):
        pytest.skip("Installed Machine Three.js required")
    subprocess.run(
        [node, str(Path(__file__).parent / "js/camera_continuity.cjs")],
        check=True,
        capture_output=True,
        text=True,
    )


def test_new_continuity_extension_is_installed_and_hashed(tmp_path):
    root = tmp_path / "videos/test"
    root.mkdir(parents=True)
    (root / "cena.js").write_text("// source")
    (root / "roteiro.json").write_text(
        json.dumps({"frases": [], "direcaoVisual": {"transitions": "continuous-v1"}})
    )
    enable(root, tmp_path)
    before = inputs(root, tmp_path)
    asset = install(tmp_path)
    asset.write_text(asset.read_text() + "\n// changed")
    assert (
        inputs(root, tmp_path)["camera_continuity_extension"]
        != before["camera_continuity_extension"]
    )

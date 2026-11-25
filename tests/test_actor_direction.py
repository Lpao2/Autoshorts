"""Existing rig gestures must remain bounded, deterministic and measurable."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from autoshorts.actor_direction import install
from autoshorts.visual_repair import enable, inputs


def test_existing_rig_acting_track():
    node = shutil.which('node')
    core = Path.home() / 'Desktop/maquina-preguica-3d/canal/pecas/mp-atores-nucleo-v1.js'
    if not node or not core.is_file():
        pytest.skip('Installed Machine rig required')
    subprocess.run([node, str(Path(__file__).parent / 'js/actor_direction.cjs')],
                   check=True, capture_output=True, text=True)


def test_acting_change_invalidates_visual_review(tmp_path):
    root = tmp_path / 'videos/test'
    root.mkdir(parents=True)
    (root / 'cena.js').write_text('// scene')
    (root / 'roteiro.json').write_text(json.dumps({'frases': [], 'direcaoVisual': {'acting': 'beats'}}))
    enable(root, tmp_path)
    before = inputs(root, tmp_path)
    extension = install(tmp_path)
    extension.write_text(extension.read_text() + '\n// changed acting')
    after = inputs(root, tmp_path)
    assert before['acting_extension'] != after['acting_extension']
    assert before['acting_audit'] == after['acting_audit']

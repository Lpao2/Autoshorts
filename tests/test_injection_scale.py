import hashlib
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from autoshorts.visual_catalog import LIBRARY, prepare


def test_real_package_dimensions_survive_animation_and_invalid_growth_is_blocked(
    tmp_path,
):
    root = LIBRARY / "Canais/C15-fabrica-aberta/P03-injecao-e-extrusao"
    source = root / "canal/pecas/mp-injecao-e-extrusao-v1.js"
    if not source.is_file() or not shutil.which("node"):
        pytest.skip("Installed visual library and Node required")
    before = hashlib.sha256(source.read_bytes()).hexdigest()
    row = dict(
        root=str(root),
        status="STATIC_PASS",
        static_issues=[],
        warnings=[],
        extensions=[dict(name=source.name, source=str(source), sha256=before)],
    )
    rows, _ = prepare([row], {}, tmp_path, tmp_path)
    fixed = Path(rows[0]["extensions"][0]["source"])
    runner = Path(__file__).parent / "js/injection_scale.cjs"
    broken = subprocess.run(
        ["node", str(runner), str(source)], capture_output=True, text=True
    )
    assert broken.returncode != 0
    assert "flow particle diameter exceeded" in broken.stderr
    passed = subprocess.run(
        ["node", str(runner), str(fixed)], capture_output=True, text=True, check=True
    )
    metrics = json.loads(passed.stdout)
    assert metrics["samples"] == 124
    assert metrics["oversized_rejected"] and metrics["random_seek"]
    assert hashlib.sha256(source.read_bytes()).hexdigest() == before

"""Sound set m2: curated effects for the "você monta" format.

Earshot SFX Collection (royalty-free licence) and Openverse CC0 sounds, trimmed and levelled
by tools/build_sfx_m2.py and installed in the Máquina's motor/sons as m2-<category>-<n>.ogg.
The audio itself stays out of git (the Earshot licence forbids reselling the sounds); this
module only knows their names and checksums. A scene asks for them only when every file is
installed and intact; otherwise it keeps the Máquina's built-in sounds.
"""
from __future__ import annotations

import hashlib
import json
from functools import lru_cache
from pathlib import Path

MANIFEST = Path(__file__).with_name("assets") / "sfx-m2" / "manifest.json"

# What each moment of the format sounds like (the renderer picks a variation by time).
SCENE = {
    "falha": {"esquenta": "m2-chiado", "treme": "m2-chocalho", "quebra": "m2-racha", "apaga": "m2-desliga",
              "congela": "m2-gelo", "pisca": "m2-faisca"},
    "vaza": "m2-goteja",
    "espirra": "m2-vapor",
    "entra": "m2-encaixe",
    "burst": "m2-pecas",
    "whoosh": "m2-whoosh",
    "falhou": "m2-falhou",
    "virada": "m2-virada",
    "liga": "m2-liga",
}


def manifest():
    return json.loads(MANIFEST.read_text())


@lru_cache(maxsize=4)
def _verified(folder, stamp):
    sounds = Path(folder)
    for row in manifest():
        path = sounds / (row["nome"] + ".ogg")
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]:
            return False
    return True


def available(machine):
    """True when every m2 sound is installed in the Máquina and matches the manifest."""
    sounds = Path(machine) / "motor" / "sons"
    if not sounds.is_dir() or not MANIFEST.is_file():
        return False
    return _verified(str(sounds), MANIFEST.stat().st_mtime_ns)


def scene_config(machine):
    """The sound map for the scene, or None to keep the built-in sounds."""
    if not available(machine):
        return None
    names = {row["nome"].rsplit("-", 1)[0] for row in manifest()}
    wanted = {v for v in SCENE.values() if isinstance(v, str)} | set(SCENE["falha"].values())
    return SCENE if wanted <= names else None

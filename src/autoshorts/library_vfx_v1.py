"""Visual effects v1 for newly planned library episodes.

Event words become yellow key words in the caption, real cuts (camera or target change)
get a short whip blur, and the last machine event (the payoff) gets a light burst,
shockwave ring and sparks around the subject. Same opt-in rule as composition v2 and
motion v1; the version is kept in library-build.json for rebuilds.
"""
import json
from pathlib import Path

from .library_archive import write_json

VERSION = 1
MARKER = "vfx-v1.json"
ASSETS = Path(__file__).with_name("assets")
TUNING = {"cutBefore": 0.06, "cutAfter": 0.12, "cutBlur": 7, "burst": 0.6, "payoffLength": 0.75}


def enabled(out):
    if out is None:
        return False
    marker = Path(out) / MARKER
    if not marker.exists():
        return False
    if json.loads(marker.read_text()) != {"version": VERSION}:
        raise ValueError("Invalid VFX checkpoint")
    return True


def prepare(out):
    """Opt in only before any writer checkpoint exists for this episode."""
    if enabled(out):
        return True
    if any(Path(out).glob("writer-*.json")) or (Path(out) / "plan-written.json").exists():
        return False
    write_json(Path(out) / MARKER, {"version": VERSION})
    return True


def apply(scene, shots):
    config = {
        "shots": [
            {"camera": s["camera"], "target": s["target"], "events": [e["word"] for e in s.get("events", [])]}
            for s in shots
        ],
        **TUNING,
    }
    vfx = (ASSETS / "library-vfx-v1.js").read_text().replace(
        "__LIBRARY_VFX__", json.dumps(config, ensure_ascii=True, separators=(",", ":"))
    )
    return scene + "\n;\n" + vfx

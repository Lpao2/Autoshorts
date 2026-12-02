"""Motion and look v1 for newly planned library episodes.

Adds the cinematic look (filmic tone mapping, key/fill contrast, rim light, grade) and the
camera motion layer (push-in per shot, punch-in on event words, whoosh on shot changes,
highlight sound on the payoff). Same opt-in rule as composition v2: only a fresh plan
gets the marker, and the version is kept in library-build.json for rebuilds.
"""
import json
from pathlib import Path

from .library_archive import write_json

VERSION = 1
MARKER = "motion-v1.json"
ASSETS = Path(__file__).with_name("assets")
TUNING = {
    "push": 0.075,
    "personPush": 0.035,
    "punch": 0.07,
    "punchIn": 0.12,
    "punchHold": 0.65,
    "punchOut": 0.45,
    "whooshGain": 0.28,
    "payoffGain": 0.45,
}


def enabled(out):
    if out is None:
        return False
    marker = Path(out) / MARKER
    if not marker.exists():
        return False
    if json.loads(marker.read_text()) != {"version": VERSION}:
        raise ValueError("Invalid motion checkpoint")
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
    config = {"shots": [{"events": [e["word"] for e in s.get("events", [])]} for s in shots], **TUNING}
    motion = (ASSETS / "library-motion-v1.js").read_text().replace(
        "__LIBRARY_MOTION__", json.dumps(config, ensure_ascii=True, separators=(",", ":"))
    )
    look = (ASSETS / "library-look-v1.js").read_text()
    return scene + "\n;\n" + look + "\n;\n" + motion

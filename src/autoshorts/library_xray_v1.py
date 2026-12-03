"""X-ray for newly planned library episodes: show the mechanism inside.

v1: on machine shots, parts that sit fully inside the target's volume are found by geometry,
and whatever hides them from the camera (shell, door, cover) fades while the shot lasts.
v2 (new episodes): also when the target itself is covered (the piston inside the cylinder,
the rings, the bearing shells), whatever covers it fades, whatever its size; the plan follows
the camera and the moving parts during the shot. Build-loop shots after the casing is in are
marked closed: the product stays whole and only a covered target is revealed.
Works for any model regardless of part names; models without hidden internals are left
as they are. The writer is told to narrate the inside when the manual lists internal parts.
Same opt-in rule as composition v2. The opt-in marker keeps {"version": 1}; the behaviour
version is kept in library-build.json, and an episode built with v1 is rebuilt with v1
(library-xray-v1.js stays byte-identical, so its scene hash does not change).
"""
import json
from pathlib import Path

from .library_archive import write_json

VERSION = 2
MARKER_VERSION = 1
MARKER = "xray-v1.json"
ASSETS = Path(__file__).with_name("assets")
TUNING = {
    "margin": 0.12,
    "partShare": 0.6,
    "minInternal": 3,
    "maxOccluder": 1.2,
    "minHidden": 0.35,
    "opacity": 0.25,
    "fadeIn": 0.5,
    "fadeOut": 0.35,
}
# v2: points sampled over the target, cover solidity, replanning while the camera and the parts move.
TUNING_V2 = {
    "samples": 48,
    "pullIn": 0.1,
    "solid": 0.5,
    "minHiddenTarget": 0.35,
    "replan": 0.06,
    "replanEvery": 0.25,
    "maxReplans": 60,
    "eyeSpread": 0.08,
}
WRITING = (
    " POR DENTRO: o público quer ver como a máquina funciona por dentro. Quando o manual listar "
    "peças internas, prefira-as como alvos das tomadas detalhe e conjunto e narre o que acontece "
    "lá dentro; nessas tomadas, a carcaça que esconde o mecanismo fica translúcida sozinha. "
    "Não diga que algo é transparente nem prometa abrir o que o manual não mostra."
)


def enabled(out):
    if out is None:
        return False
    marker = Path(out) / MARKER
    if not marker.exists():
        return False
    if json.loads(marker.read_text()) != {"version": MARKER_VERSION}:
        raise ValueError("Invalid X-ray checkpoint")
    return True


def prepare(out):
    """Opt in only before any writer checkpoint exists for this episode."""
    if enabled(out):
        return True
    if any(Path(out).glob("writer-*.json")) or (Path(out) / "plan-written.json").exists():
        return False
    write_json(Path(out) / MARKER, {"version": MARKER_VERSION})
    return True


def apply(scene, shots, version=VERSION):
    """Append the X-ray of `version`; v1 output is exactly what v1 episodes were built with."""
    if version not in (1, 2):
        raise ValueError("Unknown X-ray version")
    config = {
        "shots": [{"id": s["id"], "camera": s["camera"], "target": s["target"],
                   **({"closed": True} if version >= 2 and s.get("closed") else {})} for s in shots],
        **TUNING,
        **(TUNING_V2 if version >= 2 else {}),
    }
    xray = (ASSETS / f"library-xray-v{version}.js").read_text().replace(
        "__LIBRARY_XRAY__", json.dumps(config, ensure_ascii=True, separators=(",", ":"))
    )
    return scene + "\n;\n" + xray

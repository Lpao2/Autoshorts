"""X-ray v1 for newly planned library episodes: show the mechanism inside.

On machine shots, parts that sit fully inside the target's volume are found by geometry,
and whatever hides them from the camera (shell, door, cover) fades while the shot lasts.
Works for any model regardless of part names; models without hidden internals are left
as they are. The writer is told to narrate the inside when the manual lists internal parts.
Same opt-in rule as composition v2; the version is kept in library-build.json.
"""
import json
from pathlib import Path

from .library_archive import write_json

VERSION = 1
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
    if json.loads(marker.read_text()) != {"version": VERSION}:
        raise ValueError("Invalid X-ray checkpoint")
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
        "shots": [{"id": s["id"], "camera": s["camera"], "target": s["target"]} for s in shots],
        **TUNING,
    }
    xray = (ASSETS / "library-xray-v1.js").read_text().replace(
        "__LIBRARY_XRAY__", json.dumps(config, ensure_ascii=True, separators=(",", ":"))
    )
    return scene + "\n;\n" + xray

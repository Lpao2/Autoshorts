"""Two settings per episode: the machine is assembled in a workshop and works in its real place.

The episode's scenery (the kit the director chose) is where the machine works for real: it frames the hook,
the turn and the ending. From the first failure to the last fix, the build happens in a workshop picked from
the same channel's approved kits that fit the machine. Close shots keep a lighter studio backdrop so that
workshop stays readable behind the part. Approved by the user in the 19/12 Casa em Corte pilot (version B).
"""

import json
from pathlib import Path

from autoshorts import library_scene_kits_v1 as _kits

VERSION = 1
SWITCH = Path.home() / ".config/autoshorts/oficina-montagem.on"
ASSET = Path(__file__).with_name("assets") / "library-workshop-v1.js"
# Close-shot backdrop strength while this layer is on (the pilot used 0.4; production had 1).
BACKDROP = {"intensidade": 0.4, "desfoque": 0.8}
# Acervo kits that read as a place where a machine is built or repaired.
WORKSHOPS = (
    "acervo-garagem",
    "acervo-oficina-inventor",
    "acervo-laboratorio-maker",
    "acervo-oficina-mecanica",
    "acervo-bancada-prototipos",
    "acervo-galpao-usinagem",
    "acervo-relojoaria",
    "acervo-laboratorio-movimento",
    "acervo-museu-oficina",
    "acervo-celeiro",
    "acervo-casa-maquinas",
    "acervo-hangar",
    "acervo-hangar-fim-de-tarde",
)


def enabled(switch=None):
    return (switch or SWITCH).exists()


def assembly_window(plan):
    """First failure to the last fix, as shot ids; None when the plan has no build."""
    ids = [s["id"] for s in plan["shots"]]
    build = [i for i, name in enumerate(ids) if str(name).startswith(("falha_", "conserto_"))]
    fixes = [i for i, name in enumerate(ids) if str(name).startswith("conserto_")]
    if not build or not fixes:
        return None
    return {"de": ids[build[0]], "ate": ids[fixes[-1]]}


def choose(descriptor, scene_kit, data=None):
    """The channel's first approved workshop kit that fits this machine, unless the scenery already is one."""
    if not scene_kit:
        return None
    current = scene_kit.get("id")
    if current in WORKSHOPS:
        return None
    data = data or _kits.catalog()
    for kit_id in _kits.options(descriptor, data):
        if kit_id in WORKSHOPS and kit_id != current and data["kits"].get(kit_id, {}).get("acervo"):
            return kit_id
    return None


def plan_layer(plan, descriptor, scene_kit, previous=None):
    """The record this episode keeps; a resumed episode keeps its own."""
    if previous is not None:
        return previous.get("workshop")
    window = assembly_window(plan)
    kit_id = choose(descriptor, scene_kit) if window else None
    record = {"version": VERSION, "kit_id": kit_id, "window": window}
    if kit_id:
        acervo = _kits.catalog()["kits"][kit_id]["acervo"]
        file = acervo["arquivo"]
        record["source"] = {"file": file, "sha256": acervo["sha256"],
                            "namespace": _namespace(_kits.load_checked(_kits.ACERVO / file, acervo["sha256"]))}
    return record


def _namespace(data):
    text = data.decode("utf-8") if isinstance(data, bytes) else data
    marker = "root.MPF"
    start = text.index(marker) + len("root.")
    end = start
    while text[end].isalnum() or text[end] == "_":
        end += 1
    return text[start:end]


def apply(scene, record):
    """Append the workshop kit and its runtime; returns the scene unchanged without a workshop."""
    if not record or not record.get("kit_id"):
        return scene
    source = record["source"]
    code = _kits.load_checked(_kits.ACERVO / source["file"], source["sha256"]).decode("utf-8")
    config = {"namespace": source["namespace"], "kit": record["kit_id"], **record["window"]}
    runtime = ASSET.read_text().replace(
        "__LIBRARY_WORKSHOP__", json.dumps(config, ensure_ascii=True, allow_nan=False, separators=(",", ":")), 1)
    return scene + "\n;\n" + code + "\n;\n" + runtime

"""Compose approved scenery kits around an admitted native mechanism."""
import json
from pathlib import Path

from autoshorts.library_cast_v1 import ARCHIVE
from autoshorts.library_archive import write_json
from autoshorts.library_models_v1 import digest, load_checked, sha


ROOT = Path(__file__).resolve().parents[2] / "experiments/scene-kits-v1"
WORLD = Path(__file__).with_name("assets") / "world-context-v1"
# Backgrounds from the 3D collection, copied here and pinned by the catalog (the Codex folder may change).
ACERVO = Path(__file__).with_name("assets") / "acervo-fundos-v1"
SELECTION = "scene-kit-v2.json"
REUSABLE = "kit-"
SOURCES = {
    "ceu": "mp-cobertura-visual-v1.js",
    "terreno": "mp-terreno-continuo-v1.js",
    "vegetacao": "mp-vegetacao-modular-v1.js",
    "cidade": "mp-cidade-v1.js",
}
ARCHIVED = {
    "cerca": (
        "mp-cercas-portoes-muros-v1.js",
        "e129ddedcb13e48cba93df98b20a4d0779fddfadbd4ed0efee7fc074a092347a",
    ),
    "decoracao-rural": (
        "mp-decoracao-rural-v1.js",
        "89aa8e6cdc57a1de0ed859719df3c1f1cc58f27d82f4e5be56216aeac1441f50",
    ),
    "decoracao-industrial": (
        "mp-decoracao-industrial-v1.js",
        "02148ee88fb9b8db7f824677ccd407d0a11c506c7f2d41075bb6a4a8e9365e25",
    ),
    "decoracao-urbana": (
        "mp-decoracao-urbana-v1.js",
        "f8d06406e4a53bf548be61b6fb81a15bef329c154bb3af3153ec3ae920c43a2e",
    ),
    "ferramentas-oficina": (
        "mp-ferramentas-oficina-v1.js",
        "0dc4b0bb4dece9f1b1b983c8464f96a81e74ca7b827aa4f81409aa96ae0db7cf",
    ),
    "hangar-aeronautico": (
        "mp-hangar-aeronautico-v1.js",
        "180f846f455542c9281b6d626a4dac4ed787d0ea6223d7737b8d132750e0f432",
    ),
    "canteiro": (
        "mp-canteiro-obras-v1.js",
        "d6f06f9270417244cdbac4723a37ae2593ede2d0e42f89a2337ad722534746a3",
    ),
    "parque": (
        "mp-parque-v1.js",
        "4df50b36e410d24ae2ae73dbe324bf662070597b3058dc611505c2bc0116d0bf",
    ),
    "linha-producao": (
        "mp-linha-producao-v1.js",
        "fec74ee4aad96ac2e47411abcc8d3e883d0d0b29db90eee81e7530e0a74fb80c",
    ),
    "cozinha": (
        "mp-cozinha-v1.js",
        "c6c40f0b9a4e8ead07958569adb187dceac040eaec97dfd5d87d00b3ec7d8f8f",
    ),
    "tratamento-agua": (
        "mp-tratamento-agua-v1.js",
        "175eb9170f306d78126f17c8f39cb9edeb0e2f12949bb2520d52edf1bac646cc",
    ),
    "estufa": (
        "mp-estufa-agricola-v1.js",
        "b5f320f8f9fe98ba1883e3589267e96a381a68d4a218aed654330ec20a2fd0a1",
    ),
    "academia": (
        "mp-academia-v1.js",
        "089a6c174d3e7a5f8fcb3d5300de8fc6c0ef7471a22a6e140a34cdf892fe3825",
    ),
    "sala-aula": (
        "mp-sala-aula-v1.js",
        "2140175228cfd510338f847c3e45fcc9ac5defa64d84431b3febe5cef2e3e79d",
    ),
}


def source_code(file, data):
    text = data.decode("utf-8")
    if file == "mp-estufa-agricola-v1.js":
        # The installed greenhouse under this namespace exposes a different factory.
        text = text.replace("K.MPEstufaAgricolaV1", "K.MPEstufaAgricolaC30V1")
    return text


def library_sources(names):
    world = {row["file"]: row["sha256"]
             for row in json.loads((WORLD / "sources.json").read_text())["sources"]}
    for name in names:
        if name in SOURCES:
            file = SOURCES[name]
            yield file, load_checked(WORLD / file, world[file])
        else:
            file, checksum = ARCHIVED[name]
            yield file, load_checked(ARCHIVE / "objects" / checksum / file, checksum)


def catalog():
    return json.loads((ROOT / "catalogo.json").read_text())


def choose(descriptor):
    """Match the model the director actually selected to an approved mounting."""
    data = catalog()
    model = descriptor.get("expanded_model_id") or descriptor["namespace"]
    return data["production"].get(descriptor["slug"], {}).get(model)


def options(descriptor, data):
    """Return only scenery mountings accepted for this model's support and size."""
    slug = descriptor.get("slug")
    model = descriptor.get("expanded_model_id") or descriptor.get("namespace")
    exact = data["production"].get(slug, {}).get(model)
    result = {}
    if exact:
        row = next(row for row in data["montagens"] if row["id"] == exact)
        result[row["kit"]] = exact
    if not descriptor.get("expanded_model_id") or descriptor.get("floor_keys") != ["_expandedFloor"]:
        return result

    target_boxes = [target["bounds"] for target in descriptor["targets"]]
    dimensions = [
        max(box["max"][i] for box in target_boxes) - min(box["min"][i] for box in target_boxes)
        for i in range(3)
    ]
    reusable = data["reutilizacao"]
    names = next((
        rule["kits"] for rule in reusable["regras"]
        if slug in rule["canais"] and (
            "modelos" not in rule or any(name in model.split("@")[0] for name in rule["modelos"])
        )
    ), ())
    # An acervo background keeps its stage at the origin: the machine must also reach no farther than "alcance".
    reach = max(abs(box[k][i]) for box in target_boxes for k in ("min", "max") for i in (0, 2))
    for kit_id in names:
        limits = reusable["kits"][kit_id]["limites"]
        if reach > reusable["kits"][kit_id].get("alcance", float("inf")):
            continue
        if all(extent <= limit for extent, limit in zip(dimensions, limits, strict=True)):
            result.setdefault(kit_id, REUSABLE + kit_id)
    return result


def selected(out, descriptor):
    if out is None:
        return None
    path = Path(out) / SELECTION
    if not path.is_file():
        return None
    record = json.loads(path.read_text())
    if record["version"] != 2 or record["descriptor_sha256"] != digest(descriptor):
        raise ValueError("Scenery selection belongs to another model")
    return record


def freeze(out, descriptor, cast, requested="auto"):
    """Pick once before the script. An unavailable suggestion uses the first fit."""
    from autoshorts.library_background_v2 import owns_site

    existing = selected(out, descriptor)
    if existing is not None:
        return existing
    data = catalog()
    compatible = options(descriptor, data)
    requested = requested if isinstance(requested, str) else "auto"
    kit_id = requested if requested in compatible else next(iter(compatible), None)
    exterior = None
    if not kit_id and not owns_site(descriptor):
        if cast and cast["scene"]["setting"] == "interior":
            name = cast["scene"]["name"]
            if any(term in name for term in ("cozinha", "quarto", "sala-de-estar")):
                exterior = "residencial"
            elif any(term in name for term in ("laboratorio", "observatorio", "sala-aula")):
                exterior = "campus"
            else:
                exterior = "servico"
        elif not cast and descriptor.get("environment_mode") == "workshop":
            exterior = "servico"
    record = {
        "version": 2,
        "descriptor_sha256": digest(descriptor),
        "kit_id": kit_id,
        "assembly": compatible.get(kit_id),
        "title": data["kits"][kit_id]["titulo"] if kit_id else None,
        "source": "director" if requested in compatible else "compatibility",
        "requested_kit": requested,
        "exterior": exterior,
    }
    write_json(Path(out) / SELECTION, record)
    return record


def prepare(out, descriptor, cast):
    previous = selected(out, descriptor)
    if previous is not None:
        return previous
    out = Path(out)
    if any(out.glob("writer-*.json")) or (out / "plan-reviewed.json").exists():
        return None
    from autoshorts.library_runtime_policy import settings
    runtime = settings()
    if not runtime.get("scene_kit_selection_v2") or not runtime.get("scene_kits_v1"):
        return None
    decision = out / "asset-direction.json"
    requested = json.loads(decision.read_text()).get("kit_id", "auto") if decision.is_file() else "auto"
    return freeze(out, descriptor, cast, requested=requested)


def exterior_assets():
    return [
        *library_sources(("ceu", "cidade", "vegetacao", "decoracao-urbana")),
        ("vida-fundo.js", (ROOT / "vida-fundo.js").read_bytes()),
        ("library-exterior-v2.js", WORLD.with_name("library-exterior-v2.js").read_bytes()),
    ]


def mount(scene, assembly_id, namespace):
    data = catalog()
    portable = assembly_id.startswith(REUSABLE)
    if portable:
        kit_id = assembly_id.removeprefix(REUSABLE)
        reusable = data["reutilizacao"]["kits"][kit_id]
        example = {"kit": kit_id, "piso": "kit", "camadas": reusable["camadas"]}
    else:
        example = next(row for row in data["montagens"] if row["id"] == assembly_id)
    kit = data["kits"][example["kit"]]
    if set(example["camadas"]) - set(kit["opcionais"]):
        raise ValueError("Unknown optional kit layer")
    config = {
        "id": example["kit"],
        "seed": kit["seed"],
        "piso": example["piso"],
        "camadas": example["camadas"],
        "namespace": namespace.removeprefix("K."),
    }
    if "pedestre" in example:
        config["pedestre"] = example["pedestre"]
    sources = list(library_sources(kit["fontes"]))
    names = ["runtime.js", "vida-fundo.js", "arquitetura.js"]
    acervo = kit.get("acervo")
    if acervo:
        sources.append((acervo["arquivo"], load_checked(ACERVO / acervo["arquivo"], acervo["sha256"])))
        # Kits novos podem usar outro ajudante (palco de raio 5); os já publicados continuam com o mesmo script.
        names.append(acervo.get("ajudante", "acervo-fundo.js"))
    scripts = [
        (name, (ROOT / name).read_bytes())
        for name in names
    ]
    if portable:
        fit = WORLD.with_name("library-kit-fit-v2.js")
        scripts.append((fit.name, fit.read_bytes()))
    script = ROOT / f"{config['id']}.js"
    scripts.append((script.name, script.read_bytes()))
    scene += "\n;\n".join([
        "", *(source_code(file, data) for file, data in [*sources, *scripts]),
        f"AutoShortsSceneKitsV1.attach({json.dumps(config, allow_nan=False)});",
    ])
    return scene, {
        "assembly": assembly_id,
        **config,
        "sources": [{"file": file, "sha256": sha(data)} for file, data in sources],
        "scripts": [{"file": file, "sha256": sha(data)} for file, data in scripts],
    }

"""Compose local kit previews from archived episodes and their recorded narration."""
import argparse
import json
import re
import subprocess
from pathlib import Path

from autoshorts.library_archive import write_json
from autoshorts.library_branding import resolve as brand_for
from autoshorts.library_cast_v1 import MACHINE
from autoshorts.library_scene_kits_v1 import WORLD, catalog, mount
from autoshorts.recipe_compiler import compile_native_library_plan

HERE = Path(__file__).resolve().parent


def archived_scene(original):
    """Bind a recorded pre-library scene to the space it already measures."""
    scene = (original / "cena.js").read_text()
    sources = re.findall(r"room=K\.ambienteSeguroV1\.create\(\{scene:K\.scene,source:([\w.]+),", scene)
    bindings = re.findall(r"(\w+)\.environmentLayout=room;", scene)
    if len(sources) != 1 or len(bindings) != 1:
        raise ValueError(f"Archived scene's measured environment contract changed: {original.name}")
    binding = f"{bindings[0]}.environmentLayout=room;"
    scene = scene.replace(binding, f"{binding}\n {bindings[0]}.scenerySubject={sources[0]};", 1)
    floor = WORLD.parent / "library-floor-ownership.js"
    return scene + "\n;\n" + floor.read_text()


def recorded_scene(original, example):
    if "namespace_arquivado" in example:
        script = json.loads((original / "roteiro.json").read_text())
        return archived_scene(original), script["titulo"], example["canal"], example["namespace_arquivado"]
    build = json.loads((original / "testes/library-build.json").read_text())
    descriptor = build["native"]
    scene = compile_native_library_plan(
        build["plan"], descriptor, brand_for(descriptor["slug"]),
        presentation=bool(build.get("presentation_version")),
        cast=build.get("selected_cast"),
        didactic=bool(build.get("didactic_version")),
        demonstration=build.get("demonstration"),
        visual_focus=bool(build.get("visual_focus_version")),
        cover_portrait=build.get("cover_portrait_version", 0),
        presenter_hook=build.get("presenter_hook_version", 0),
        background={"owner": "model", "place": "unchanged"},
        part_motion=bool(build.get("part_motion")),
        editorial_format=build.get("editorial_format"),
    )
    return scene, build["plan"]["title"], descriptor["slug"], descriptor["namespace"].removeprefix("K.")


def prepare(example, work, *, probe):
    original = MACHINE / "videos" / example["episodio"]
    scene, title, channel, namespace = recorded_scene(original, example)
    target = work / example["id"]
    target.mkdir(parents=True, exist_ok=True)
    sources = []
    if not probe:
        scene, manifest = mount(scene, example["id"], namespace)
        sources = manifest["sources"]
    (target / "cena.js").write_text(scene)
    return dict(example, folder=str(target), original=str(original),
                titulo=title, canal=channel,
                fontes=sources)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--mode", choices=("probe", "frames", "video", "full"), default="frames")
    parser.add_argument("--only", action="append", help="ID de uma montagem do catálogo")
    args = parser.parse_args()
    output = args.output.expanduser().resolve()
    output.mkdir(parents=True, exist_ok=True)
    chosen = [e for e in catalog()["montagens"] if not args.only or e["id"] in args.only]
    if not chosen or (args.only and set(args.only) != {e["id"] for e in chosen}):
        parser.error("Montagem desconhecida")
    rows = [
        prepare(e, output / "montagens", probe=args.mode == "probe")
        for e in chosen
    ]
    manifest = output / "montagens.json"
    if args.only and manifest.is_file():
        others = [row for row in json.loads(manifest.read_text())
                  if row["id"] not in {current["id"] for current in rows}]
    else:
        others = []
    write_json(manifest, sorted([*others, *rows], key=lambda row: row["id"]))
    subprocess.run(
        ["node", str(HERE / "capture.cjs"), str(MACHINE), str(output), args.mode,
         *[row["id"] for row in rows]],
        check=True,
    )


if __name__ == "__main__":
    main()

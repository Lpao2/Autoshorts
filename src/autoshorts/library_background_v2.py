"""Use one setting per episode and populate its background with library assets."""

from pathlib import Path

from autoshorts.library_models_v1 import load_checked

ASSETS = Path(__file__).with_name("assets")
NATIVE_SITES = {"MPCasaModularV1", "MPRuaCorteV1"}
RURAL_CHANNELS = {"colheita-3d", "campo-em-camadas"}
ACTORS = {
    "pasture": ("MPCozyVacaV1", "MPCozyPardalV1"),
    "neighborhood": ("MPCozyApresentadorCuriosoV1", "MPCozyApresentadoraCuriosaV1"),
    "birds": ("MPCozyPardalV1",),
    "worksite": ("MPCozyEngenheiraCivilV1", "MPCozyProfissionalConstrucaoV1"),
}
FENCE = "e129ddedcb13e48cba93df98b20a4d0779fddfadbd4ed0efee7fc074a092347a"
RURAL_PROPS = "mp-decoracao-rural-v1.js@89aa8e6cdc57a1de0ed859719df3c1f1cc58f27d82f4e5be56216aeac1441f50"
WORKSITE_SOURCES = {
    "mp-canteiro-obras-v1.js": "d6f06f9270417244cdbac4723a37ae2593ede2d0e42f89a2337ad722534746a3",
    "mp-decoracao-industrial-v1.js": "02148ee88fb9b8db7f824677ccd407d0a11c506c7f2d41075bb6a4a8e9365e25",
}


def owns_site(descriptor):
    return descriptor.get("namespace", "").removeprefix("K.") in NATIVE_SITES


def composition(descriptor, cast, *, version=2):
    from autoshorts.library_cast_v1 import setting
    from autoshorts.library_composition import resolve

    scene = cast["scene"]["name"] if cast else descriptor.get("environment_mode", "interior")
    kind = setting(scene)
    if version >= 3 and descriptor.get("namespace", "").removeprefix("K.") == "MPCasaModularV1":
        return {
            "profile": "industrial", "vegetation": "none", "buildings": "none",
            "sky": "day", "place": "worksite", "owner": "model",
        }
    if owns_site(descriptor):
        return {
            "profile": "residential", "vegetation": "arvore_frondosa",
            "buildings": "none", "sky": "day", "place": "neighborhood", "owner": "model",
        }
    if not cast and scene in ("workshop", "interior"):
        return {
            "profile": "interior", "vegetation": "none", "buildings": "none",
            "sky": "none", "place": "none", "owner": "native_room",
        }
    if kind in ("space", "underwater"):
        return {"place": "unchanged", "owner": "selected_scene"}
    config = resolve({"name": scene}, cast.get("composition") if cast else None)
    config = {k: config[k] for k in ("profile", "vegetation", "buildings", "sky")}
    config.update(place="none", owner="selected_scene" if cast else "native_room")
    if config["profile"] == "interior":
        return config
    if descriptor.get("slug") in RURAL_CHANNELS and kind == "outdoor":
        config.update(profile="natural", place="pasture", buildings="none")
    elif config["profile"] == "residential" and config["buildings"] == "library_neighborhood":
        config.update(place="neighborhood", buildings="none")
    elif config["profile"] in ("natural", "coastal") and config["sky"] == "day" and "polar" not in scene:
        config["place"] = "birds"
    return config


def resources(place):
    """Return original sources used by the renderer and their provenance."""
    from autoshorts.library_cast_v1 import ARCHIVE, MACHINE
    from autoshorts.shared_visual_assets import available

    namespaces = ACTORS.get(place, ())
    refs = {}
    if namespaces:
        for asset in available(MACHINE):
            namespace = asset.get("namespace", "").removeprefix("K.")
            if namespace not in namespaces or asset["status"] != "RUNTIME_PASS":
                continue
            for item in asset.get("runtime_files", ()):
                path = Path(item["path"])
                load_checked(path, item["sha256"])
                refs[path.name] = {"file": path.name, "sha256": item["sha256"], "source": "installed"}
    source = []
    sources = {}
    if place in ("pasture", "worksite"):
        sources["mp-cercas-portoes-muros-v1.js"] = FENCE
    if place == "worksite":
        sources.update(WORKSITE_SOURCES)
    for filename, checksum in sources.items():
        source.append(load_checked(ARCHIVE / "objects" / checksum / filename, checksum).decode("utf8"))
        refs[filename] = {"file": filename, "sha256": checksum, "source": "library"}
    if place == "pasture":
        from autoshorts.library_scenes_v1 import checked_sources

        for namespace, data, checksum in checked_sources(RURAL_PROPS):
            source.append(data.decode("utf8"))
            refs[namespace] = {"file": "mp-decoracao-rural-v1.js", "sha256": checksum, "source": "library"}
    return source, list(refs.values())


def instrument_subject(source):
    anchor = " window.CENA.atoresNarrativos={protagonista:actor};"
    if source.count(anchor) != 1:
        raise ValueError("Scenery subject anchor changed")
    return source.replace(
        anchor, anchor + "\n window.CENA.scenerySubject=model.g||model.grupo||model.root;", 1
    )


def instrument_wide_shot(source):
    anchor = " window.LOGO=P.logo||null;card=K.cartaoSeguir(P.handle||P.channelName);"
    return replace_anchor(
        source, anchor,
        " const wideShot=shots.findIndex(shot=>shot.camera==='conjunto');\n"
        " window.CENA.sceneryPose=poses[Math.max(0,wideShot)].from;\n" + anchor,
    )


def replace_anchor(source, before, after):
    if source.count(before) != 1:
        raise ValueError("Scenery world anchor changed: " + before)
    return source.replace(before, after, 1)


def instrument_world(source, *, version=2):
    ownership = ""
    if version >= 3:
        source = replace_anchor(
            source,
            " const hiddenSourceFloors=window.AutoShortsFloorsV1?.hideSource(K.scene,layout)||0;",
            " const keepNativeFloor=cfg.place==='pasture';\n"
            " const hiddenSourceFloors=keepNativeFloor?0:(window.AutoShortsFloorsV1?.hideSource(K.scene,layout)||0);",
        )
        source = replace_anchor(
            source,
            "preset:cfg.profile==='industrial'?'neutro':cfg.profile==='coastal'?'seco':'campo'",
            "preset:cfg.place==='worksite'?'seco':cfg.profile==='industrial'?'neutro':cfg.profile==='coastal'?'seco':'campo'",
        )
        source = replace_anchor(
            source, " const houses=[];",
            " const ownership=window.AutoShortsWorldV3.assignGround(terrain,layout,keepNativeFloor);\n"
            " const houses=[];",
        )
        ownership = "ownership,"
    return replace_anchor(
        source, " window.AUTOSHORTS_WORLD_SETUP={profile:",
        " const population=window.AutoShortsBackgroundV2.mount(terrain,cfg.place);\n"
        f" window.AUTOSHORTS_WORLD_SETUP={{population,{ownership}profile:",
    )


def instrument_population(source):
    anchor = "  else if (place === 'birds')"
    return replace_anchor(
        source, anchor,
        "  else if (place === 'worksite') context = window.AutoShortsWorldV3.worksite(box,ground,addActor);\n" + anchor,
    )

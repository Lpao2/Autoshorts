import json

import pytest

from autoshorts.creative.identities import (
    INITIAL,
    ModelLibrary,
    atomic_json,
    prepare_config,
    validate_prompts,
)
from autoshorts.creative.pipeline import CreativePipeline
from autoshorts.creative.venice import VeniceAdapters


def filled(library, slug="01-ruiva"):
    library.create(slug)
    card = library.read(slug)
    card.update(
        nome="Fictional adult",
        idade_aparente=24,
        identidade="Adult woman, copper red hair, freckles, curtain bangs, "
        "slim build, snake tattoo on left forearm, moon tattoo behind "
        "right ear, ivy tattoo on right thigh",
        travas=["copper red hair", "freckles", "three fixed tattoos"],
    )
    atomic_json(library.root / (slug + ".json"), card)
    library.select(slug)
    return card


def test_thirteen_empty_cards_no_overwrites(tmp_path):
    library = ModelLibrary(tmp_path / "models")
    for slug in INITIAL:
        library.create(slug)
    assert len(list(library.root.glob("*.json"))) == 13
    with pytest.raises(ValueError):
        library.create(INITIAL[0])
    library.select(INITIAL[0])
    with pytest.raises(ValueError, match="sem identidade"):
        library.active()


def test_no_selected_or_empty_identity_cannot_create_job(tmp_path):
    library = ModelLibrary(tmp_path / "models")
    output = tmp_path / "outputs"
    with pytest.raises(ValueError, match="Nenhuma modelo"):
        prepare_config({"prompt_inicial": "scene"}, library)
    assert not output.exists()
    library.create("01-ruiva")
    library.select("01-ruiva")
    with pytest.raises(ValueError):
        config = prepare_config({"prompt_inicial": "scene"}, library)
        CreativePipeline(output).create("scene", "quality", config=config)
    assert not output.exists()


def test_identity_snapshot_paths_hashes_and_model_switch(tmp_path):
    library = ModelLibrary(tmp_path / "models")
    card = filled(library)
    config = prepare_config(
        {"prompt_inicial": "scene", "diretrizes": "quality"}, library
    )
    pipeline = CreativePipeline(tmp_path / "output")
    first = pipeline.create("scene", "quality", config=config)
    assert first.parent.name == "01-ruiva"
    assert pipeline.create("scene", "quality", config=config) == first
    filled(library, "02-gotica")
    second_config = prepare_config(
        {"prompt_inicial": "scene", "diretrizes": "quality"}, library
    )
    assert second_config["prompt_inicial"] == config["prompt_inicial"]
    second = pipeline.create("scene", "quality", config=second_config)
    assert second != first and second.parent.name == "02-gotica"
    card["identidade"] += ", green eyes"
    atomic_json(library.root / "01-ruiva.json", card)
    library.select("01-ruiva")
    changed = prepare_config(
        {"prompt_inicial": "scene", "diretrizes": "quality"}, library
    )
    assert pipeline.create("scene", "quality", config=changed) != first
    snapshot = json.loads((first / "manifest.json").read_text())
    assert snapshot["slug"] == "01-ruiva"
    assert (
        snapshot["config"]["persona"]["identidade"] == config["persona"]["identidade"]
    )


def test_three_scenes_always_inject_exact_identity_before_chroma(tmp_path):
    library = ModelLibrary(tmp_path / "models")
    card = filled(library)
    for index in range(3):
        folder = tmp_path / str(index)
        folder.mkdir()
        config = prepare_config(
            {"prompt_inicial": f"scene {index}", "diretrizes": "cinematic quality"},
            library,
        )

        class Client:
            def json(self, endpoint, payload, scene_index=index):
                assert card["identidade"] in payload["messages"][1]["content"]
                return {
                    "choices": [
                        {
                            "message": {
                                "content": json.dumps(
                                    {
                                        "identidade": "ignored rewrite",
                                        "scene_prompt": f"At a lake {scene_index}",
                                        "motion_prompt": "Camera moves slowly",
                                    }
                                )
                            }
                        }
                    ]
                }

        adapter = VeniceAdapters(Client(), config, None)
        adapter.rewrite({}, folder)
        prompts = json.loads((folder / "prompts.json").read_text())
        assert prompts["image_prompt"] == (
            card["identidade"] + f". At a lake {index}. cinematic quality"
        )
        assert prompts["identidade"] == card["identidade"]
        assert prompts["travas"] == card["travas"]
        assert card["identidade"] in prompts["motion_prompt"]
        validate_prompts(config, prompts)
        prompts["image_prompt"] = "tampered"
        with pytest.raises(ValueError):
            validate_prompts(config, prompts)


def test_invalid_aspect_and_path_traversal(tmp_path):
    library = ModelLibrary(tmp_path / "models")
    filled(library)
    with pytest.raises(ValueError):
        library.create("../escape")
    with pytest.raises(ValueError):
        prepare_config({"aspecto": "1:1"}, library)
    assert prepare_config({"aspecto": "9:16"}, library)["aspect_ratio"] == "9:16"


def test_tampered_prompt_never_reaches_image_api(tmp_path):
    library = ModelLibrary(tmp_path / "models")
    filled(library)
    config = prepare_config({"diretrizes": "quality"}, library)

    class Client:
        def json(self, *args, **kwargs):
            raise AssertionError("No paid request is allowed")

    data = {
        "steps": {
            "venice_rewrite": {
                "text": json.dumps(
                    {
                        "identidade": config["persona"]["identidade"],
                        "image_prompt": "identity removed",
                        "motion_prompt": "motion",
                        "travas": config["persona"]["travas"],
                    }
                )
            }
        }
    }
    with pytest.raises(ValueError):
        VeniceAdapters(Client(), config, None).image(data, tmp_path)

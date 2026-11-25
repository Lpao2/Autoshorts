import hashlib
import json

from autoshorts.shared_visual_assets import available, guidance


def test_cozy_selection_prefers_verified_variant_without_duplicate(
    monkeypatch, tmp_path
):
    from autoshorts import shared_visual_assets as assets

    old = dict(category="personagens", item_index=20, namespace="K.Legacy")
    new = dict(old, namespace="K.Cozy", variant="cozy-v1")
    monkeypatch.setattr(assets, "available", lambda *args: [old, new])
    selected = assets.choose(tmp_path, "engrenagens")
    assert [r["namespace"] for r in selected["actors"]] == ["K.Cozy"]


def test_registry_requires_verified_runtime_files(tmp_path):
    machine = tmp_path / "machine"
    folder = machine / "canal/pecas"
    folder.mkdir(parents=True)
    source = folder / "actor.js"
    source.write_text("original")
    row = {
        "status": "RUNTIME_PASS",
        "runtime_installed": True,
        "runtime_files": [
            {
                "path": str(source),
                "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            }
        ],
    }
    registry = tmp_path / "registry.json"
    registry.write_text(json.dumps({"schema_version": 1, "records": [row]}))
    assert available(machine, registry) == [row]
    source.write_text("changed")
    assert available(machine, registry) == []


def test_failed_assets_are_excluded(tmp_path):
    registry = tmp_path / "registry.json"
    registry.write_text(
        json.dumps(
            {
                "schema_version": 1,
                "records": [{"status": "RUNTIME_FAILED", "runtime_installed": False}],
            }
        )
    )
    assert guidance(tmp_path, "engrenagens", registry) == ""


def test_topic_selects_only_matching_action_contract(tmp_path):
    folder = tmp_path / "canal/pecas"
    folder.mkdir(parents=True)
    rows = []
    for i, contract in [(17, "POLIAS-CONTRACT"), (19, "PISTAO-CONTRACT")]:
        source = folder / f"action-{i}.js"
        source.write_text("// trusted locally")
        manual = tmp_path / f"manual-{i}.md"
        manual.write_text(contract)
        rows.append(
            {
                "assignment_id": f"L02-I{i}",
                "lot_id": "L02",
                "item_index": i,
                "namespace": f"Action{i}",
                "category": "movimentos-mecanismos",
                "status": "RUNTIME_PASS",
                "runtime_installed": True,
                "manuals": [str(manual)],
                "runtime_files": [
                    {
                        "path": str(source),
                        "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
                    }
                ],
            }
        )
    registry = tmp_path / "registry.json"
    registry.write_text(json.dumps({"schema_version": 1, "records": rows}))
    polias = guidance(tmp_path, "Polias e correia", registry)
    assert "POLIAS-CONTRACT" in polias and "PISTAO-CONTRACT" not in polias
    pistao = guidance(tmp_path, "Biela e pistão", registry)
    assert "PISTAO-CONTRACT" in pistao and "POLIAS-CONTRACT" not in pistao


def test_animal_size_and_coat_variant_are_not_replaced_with_default(
    monkeypatch, tmp_path
):
    from autoshorts import shared_visual_assets as assets

    rows = [
        dict(
            category="personagens",
            item_index=i,
            namespace=f"K.Actor{i}",
            variant="cozy-v1",
        )
        for i in [20, 33, 34, 35, 36]
    ]
    monkeypatch.setattr(assets, "available", lambda *args: rows)
    assert (
        assets.choose(tmp_path, "Como cuidar de um cachorro pequeno?")["actors"][-1][
            "item_index"
        ]
        == 34
    )
    assert (
        assets.choose(tmp_path, "Como um gato de pelo longo se limpa?")["actors"][-1][
            "item_index"
        ]
        == 36
    )


def test_voxel_animals_keep_cozy_humans_and_match_new_species(monkeypatch, tmp_path):
    from autoshorts import shared_visual_assets as assets

    human = dict(
        category="personagens", item_index=20, namespace="K.Human", variant="cozy-v1"
    )
    old = dict(
        category="personagens", item_index=52, namespace="K.OldBear", variant="cozy-v1"
    )
    new = dict(old, namespace="K.VoxelBear", variant="voxel-v2")
    monkeypatch.setattr(assets, "available", lambda *args: [human, new, old])
    selected = assets.choose(tmp_path, "Como um urso encontra alimento?")
    assert [a["namespace"] for a in selected["actors"]] == ["K.Human", "K.VoxelBear"]

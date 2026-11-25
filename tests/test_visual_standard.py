import hashlib
import json
from types import SimpleNamespace as NS

import pytest

from autoshorts.visual_standard import VisualStandardError, assert_current, issues


@pytest.fixture
def current(tmp_path):
    root = tmp_path / "episode"
    (root / "testes").mkdir(parents=True)
    asset = tmp_path / "selected-scene.js"
    asset.write_text("// verified scene")
    selected = dict(
        environment=dict(
            namespace="K.SpecialLabV1",
            assignment_id="C18-P2",
            runtime_files=[
                dict(
                    path=str(asset),
                    sha256=hashlib.sha256(asset.read_bytes()).hexdigest(),
                )
            ],
        ),
        shared={},
    )
    script = dict(
        direcaoVisual=dict(transitions="continuous-v1"),
        ambienteAutoShorts=dict(
            scenario="custom", package="K.SpecialLabV1", assignment_id="C18-P2"
        ),
        bibliotecaVisual=dict(packages=["C18-P2"]),
    )
    (root / "roteiro.json").write_text(json.dumps(script))
    (root / "testes/visual-selection.json").write_text(json.dumps(selected))
    (root / "cena.js").write_text("const scene=K.SpecialLabV1.criar();")
    return root, script, selected, asset


def test_current_scene_has_continuity_and_real_pinned_environment(current):
    assert issues(current[0]) == []
    assert_current(current[0])


@pytest.mark.parametrize(
    "problem",
    [
        "camera",
        "native",
        "wrong_package",
        "unused",
        "changed_asset",
        "missing_snapshot",
    ],
)
def test_old_or_unbound_scene_cannot_pass_as_current(current, problem):
    root, script, selected, asset = current
    if problem == "camera":
        script["direcaoVisual"].pop("transitions")
    elif problem == "native":
        selected["environment"] = None
    elif problem == "wrong_package":
        script["ambienteAutoShorts"]["package"] = "K.UnrelatedWorkshop"
    elif problem == "unused":
        (root / "cena.js").write_text("const scene=K.GenericWorkshop.criar();")
    elif problem == "changed_asset":
        asset.write_text("// changed after validation")
    else:
        (root / "testes/visual-selection.json").unlink()
    (root / "roteiro.json").write_text(json.dumps(script))
    if problem != "missing_snapshot":
        (root / "testes/visual-selection.json").write_text(json.dumps(selected))
    with pytest.raises(VisualStandardError, match="visual upgrade"):
        assert_current(root)


def test_delivered_cached_episode_stays_immutable(current):
    from autoshorts.original_cycle import cached_visual_issues

    root, _, _, _ = current
    profile = NS(channel_id="id")
    prior = dict(plan=dict(topic="topic"), revision="daily")
    key = hashlib.sha256(
        json.dumps(["id", "topic", "daily"], ensure_ascii=False).encode()
    ).hexdigest()[:24]
    episode = root.parent / "videos" / ("original-" + key)
    episode.parent.mkdir()
    root.rename(episode)
    (episode / "testes/automation.json").write_text(
        json.dumps(dict(completed=["authoring"], receipt=dict(publication_id=10)))
    )
    before = (episode / "roteiro.json").read_bytes()
    assert cached_visual_issues(profile, prior, root.parent) is None
    assert (episode / "roteiro.json").read_bytes() == before


def test_recurring_production_requires_new_editorial_without_rewriting_legacy(current):
    root, script, _, _ = current
    assert issues(root) == []
    assert issues(root, require_assembly=True) == ["legacy_editorial_format"]
    script["montagemGuiada"] = {
        "version": 1,
        "subject": "machine",
        "mode": "construction",
        "system_object_id": "system",
        "foundation_ids": ["base"],
        "mechanism_ids": ["motor"],
    }
    (root / "roteiro.json").write_text(json.dumps(script))
    assert issues(root, require_assembly=True) == []

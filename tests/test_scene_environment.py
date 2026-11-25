import json
import subprocess
from pathlib import Path

import pytest

from autoshorts.scene_environment import install, required
from autoshorts.visual_repair import enable, inputs


def test_shared_environment_contact_and_framing():
    subprocess.run(
        ["node", str(Path(__file__).parent / "js/scene_environment.cjs")],
        check=True,
        capture_output=True,
        text=True,
    )


def test_opted_in_environment_is_installed_and_review_is_pinned(tmp_path):
    root = tmp_path / "videos/test"
    root.mkdir(parents=True)
    (root / "cena.js").write_text("// scene")
    (root / "roteiro.json").write_text(
        json.dumps(
            dict(
                frases=[],
                espacoSeguro=dict(
                    version=1,
                    required=True,
                    groundRequired=True,
                    environmentRequired=True,
                ),
            )
        )
    )
    enable(root, tmp_path)
    before = inputs(root, tmp_path)
    target = install(tmp_path)
    target.write_text(target.read_text() + "\n// changed")
    assert (
        inputs(root, tmp_path)["environment_extension"]
        != before["environment_extension"]
    )


@pytest.mark.parametrize(
    "scenario,transitions,expected",
    [
        ("custom", "continuous-v1", True),
        ("custom", "cut", False),
        ("workshop", "continuous-v1", False),
    ],
)
def test_modern_cached_scene_uses_shared_policy(scenario, transitions, expected):
    assert (
        required(
            dict(
                espacoSeguro=dict(required=True),
                ambienteAutoShorts=dict(scenario=scenario),
                direcaoVisual=dict(transitions=transitions),
            )
        )
        == expected
    )


def test_stale_visuals_invalidate_video_but_preserve_speech(tmp_path, monkeypatch):
    from autoshorts import creative_episode as episode

    (tmp_path / "testes").mkdir()
    for name in ("video.mp4", "capa.png", "narracao.wav", "cena.js"):
        (tmp_path / name).write_bytes(name.encode())
    (tmp_path / "entrega").mkdir()
    (tmp_path / "entrega/manifest.json").write_text("old")
    state = dict(
        completed=[
            "authoring",
            "syntax",
            "narration",
            "fidelity",
            "visual_review",
            "visual_review_final",
            "render",
            "music_mix",
            "video_qa",
            "package",
        ]
    )

    def stale(root):
        raise RuntimeError("Visual inputs changed")

    monkeypatch.setattr(episode, "assert_visual_review", stale)
    assert episode.refresh_visual_checkpoint(tmp_path, state)
    assert state["completed"] == ["authoring", "syntax", "narration", "fidelity"]
    archive = Path(state["visual_refresh"]["archive"])
    assert (archive / "video.mp4").read_bytes() == b"video.mp4"
    assert (archive / "entrega/manifest.json").read_text() == "old"
    assert (tmp_path / "narracao.wav").read_bytes() == b"narracao.wav"
    assert (tmp_path / "cena.js").read_bytes() == b"cena.js"
    assert not (tmp_path / "video.mp4").exists()


def test_valid_or_delivered_visuals_are_preserved(tmp_path, monkeypatch):
    from autoshorts import creative_episode as episode

    (tmp_path / "video.mp4").write_bytes(b"immutable")
    monkeypatch.setattr(episode, "assert_visual_review", lambda root: None)
    assert not episode.refresh_visual_checkpoint(tmp_path, dict(completed=["render"]))
    monkeypatch.setattr(
        episode,
        "assert_visual_review",
        lambda root: pytest.fail("must not review delivered/rejected"),
    )
    for extra in (
        dict(receipt=dict(publication_id=435)),
        dict(human_review=dict(status="REJECTED")),
    ):
        assert not episode.refresh_visual_checkpoint(
            tmp_path, dict(completed=["render"], **extra)
        )
    assert (tmp_path / "video.mp4").read_bytes() == b"immutable"


def test_preserve_only_explicit_background_choices_not_generated_identity():
    from autoshorts.scene_environment import composition_options

    assert composition_options(
        {
            "ambienteAutoShorts": dict(
                sky="night",
                compositionMode="outdoor",
                package="untrusted",
                assignment_id="wrong",
            )
        }
    ) == dict(sky="night", compositionMode="outdoor")
    assert composition_options({}) == {}


@pytest.mark.parametrize(
    "options", [dict(sky="random"), dict(compositionMode="space"), "bad"]
)
def test_invalid_background_options_fail_closed(options):
    from autoshorts.scene_environment import composition_options

    with pytest.raises(ValueError):
        composition_options({"ambienteAutoShorts": options})

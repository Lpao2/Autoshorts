import json
import random

import pytest

from autoshorts.creative.library import (
    AXES,
    MAX_ATTEMPTS,
    BriefLibrary,
    compatible,
    main,
)


def fixture(tmp_path, *, count=9):
    root = tmp_path / "library"
    root.mkdir()
    for axis in AXES:
        rows = []
        for i in range(3 if axis == "intensidade" else count):
            row = {"id": f"{axis}-{i}", "label": f"label {i}", "en": f"{axis} text {i}"}
            if axis == "intensidade":
                row["en"] = ("soft", "moderate", "intense")[i]
            if axis in ("poses", "cenarios"):
                row["classes"] = ["chao"]
            if axis == "poses":
                row["movimento"] = f"motion {i}"
            rows.append(row)
        (root / (axis + ".json")).write_text(json.dumps(rows))
    model = {
        "slug": "02-ruiva",
        "identidade": "PROTECTED UNIQUE IDENTITY",
        "cenarios_assinatura": ["cenarios-0"],
        "poses_assinatura": ["poses-0"],
    }
    return root, model


def test_eight_compatible_briefs_variety_and_dry_history_untouched(tmp_path):
    root, model = fixture(tmp_path)
    library = BriefLibrary(root, model, random.Random(7))
    before = {p.name: p.read_bytes() for p in root.iterdir()}
    result = library.sample(8, dry_run=True)
    assert len(result["briefs"]) == 8
    assert {p.name: p.read_bytes() for p in root.iterdir()} == before
    prior = []
    combos = set()
    for brief in result["briefs"]:
        assert model["identidade"] not in brief["brief"]
        assert compatible(
            library.axes["cenarios"][brief["axes"]["cenarios"]],
            library.axes["poses"][brief["axes"]["poses"]],
        )
        for axis in AXES:
            window = 1 if axis == "intensidade" else 5
            assert brief["axes"][axis] not in [b["axes"][axis] for b in prior[-window:]]
        assert library.combination(brief["axes"]) not in combos
        combos.add(library.combination(brief["axes"]))
        prior.append(brief)


def test_two_runs_do_not_repeat_scene_or_pose_and_enqueue(tmp_path):
    root, model = fixture(tmp_path)
    first = BriefLibrary(root, model, random.Random(4)).sample(1)["briefs"][0]
    second = BriefLibrary(root, model, random.Random(4)).sample(1, queue=True)[
        "briefs"
    ][0]
    for axis in ("cenarios", "poses", "intensidade"):
        assert first["axes"][axis] != second["axes"][axis]
    records = json.loads((root / "historico/02-ruiva.json").read_text())["records"]
    assert len(records) == 2
    queued = json.loads((root / "fila/02-ruiva.json").read_text())
    assert queued[0]["id"] == second["id"] and queued[0]["state"] == "PENDING"


def test_signature_weights_are_two_and_one(tmp_path):
    root, model = fixture(tmp_path)
    calls = []

    class Random:
        def choices(self, values, *, weights, k):
            calls.append(weights)
            return [values[0]]

    library = BriefLibrary(root, model, Random())
    for axis in ("cenarios", "poses"):
        library.pick(axis, list(library.axes[axis].values()))
    assert calls == [[2] + [1] * 8, [2] + [1] * 8]


def test_incompatible_pose_never_changes_scene_and_stops_at_40(tmp_path):
    root, model = fixture(tmp_path)
    rows = json.loads((root / "poses.json").read_text())
    for row in rows:
        row["classes"] = ["agua"]
    (root / "poses.json").write_text(json.dumps(rows))
    calls = []

    class Random:
        def choices(self, values, **kw):
            calls.append(values[0]["id"].split("-")[0])
            return [values[0]]

    library = BriefLibrary(root, model, Random())
    result = library.sample(1)
    assert result["briefs"] == []
    assert result["skipped"][0]["attempts"] == MAX_ATTEMPTS
    assert calls.count("cenarios") == 1
    assert calls.count("poses") == MAX_ATTEMPTS
    assert not library.history_path.exists()
    assert (root / "registros/02-ruiva.json").is_file()


def test_any_surface_and_locality_do_not_falsely_match():
    assert not compatible(
        {"classes": ["chao", "interior"]}, {"classes": ["agua", "interior"]}
    )
    assert compatible({"classes": ["chao"]}, {"classes": ["qualquer"]})
    assert compatible({"classes": ["qualquer"]}, {"classes": ["agua"]})


def test_wall_never_uses_environment_framings(tmp_path):
    root, model = fixture(tmp_path)
    for axis in ("cenarios", "poses"):
        rows = json.loads((root / (axis + ".json")).read_text())
        for row in rows:
            row["classes"] = ["parede"]
        (root / (axis + ".json")).write_text(json.dumps(rows))
    path = root / "enquadramentos.json"
    rows = json.loads(path.read_text())
    rows[0]["id"], rows[1]["id"] = "E11", "E12"
    rows[0]["bloqueia"] = ["parede"]
    rows[1]["bloqueia"] = ["parede"]
    path.write_text(json.dumps(rows))
    result = BriefLibrary(root, model, random.Random(3)).sample(8, dry_run=True)
    assert len(result["briefs"]) == 8
    assert all(
        b["axes"]["enquadramentos"] not in ("E11", "E12") for b in result["briefs"]
    )


def test_invalid_signature_fails_at_initialization(tmp_path):
    root, model = fixture(tmp_path)
    model["poses_assinatura"] = ["MISSING"]
    with pytest.raises(ValueError, match="assinatura inexistente"):
        BriefLibrary(root, model)


def test_exact_combination_never_repeats_even_outside_recent_window(tmp_path):
    root, model = fixture(tmp_path)
    # Singleton axes make the only exact combo unavoidable but outside last record.
    for axis in AXES:
        path = root / (axis + ".json")
        path.write_text(json.dumps(json.loads(path.read_text())[:2]))
    library = BriefLibrary(root, model)
    zero = {axis: axis + "-0" for axis in AXES}
    one = {axis: axis + "-1" for axis in AXES}
    brief, failure = library.draw([{"axes": zero}, {"axes": one}])
    assert brief is None and failure["reason"] == "EXACT_REPEAT"
    assert failure["attempts"] == 40


def test_cli_requires_model(capsys):
    with pytest.raises(SystemExit):
        main([])
    assert "--modelo" in capsys.readouterr().err


def test_failed_output_does_not_consume_history(tmp_path):
    root, model = fixture(tmp_path)
    library = BriefLibrary(root, model)

    def fail(result):
        raise BrokenPipeError()

    with pytest.raises(BrokenPipeError):
        library.sample(1, emit=fail)
    assert not library.history_path.exists()


def test_interrupted_queue_commit_recovers_without_duplicate(tmp_path, monkeypatch):
    from autoshorts.creative import library as module

    root, model = fixture(tmp_path)
    library = BriefLibrary(root, model, random.Random(5))
    original = module.atomic_json

    def fail_history(path, value):
        if path == library.history_path:
            raise OSError("simulated interruption")
        original(path, value)

    monkeypatch.setattr(module, "atomic_json", fail_history)
    with pytest.raises(OSError):
        library.sample(1, queue=True)
    assert library.journal_path.exists()
    first_queue = json.loads(library.queue_path.read_text())
    assert len(first_queue) == 1
    monkeypatch.setattr(module, "atomic_json", original)
    reserved = library.sample(1, dry_run=True)["briefs"][0]
    assert reserved["axes"]["cenarios"] != first_queue[0]["axes"]["cenarios"]
    assert library.journal_path.exists()  # Dry-run never performs recovery writes.
    library.sample(1, queue=True)
    pending = json.loads(library.queue_path.read_text())
    assert len(pending) == 2 and len({b["id"] for b in pending}) == 2
    assert not library.journal_path.exists()


def test_skipped_dry_run_never_writes_log_or_history(tmp_path):
    root, model = fixture(tmp_path)
    for axis in AXES:
        p = root / (axis + ".json")
        p.write_text(json.dumps(json.loads(p.read_text())[:1]))
    before = {p.name: p.read_bytes() for p in root.iterdir()}
    result = BriefLibrary(root, model).sample(2, dry_run=True, queue=True)
    assert len(result["briefs"]) == 1 and len(result["skipped"]) == 1
    assert {p.name: p.read_bytes() for p in root.iterdir()} == before


@pytest.mark.parametrize(
    "frame,scene,pose,expected",
    [
        (
            {"id": "E07", "bloqueia": ["parede"], "poses_bloqueadas": ["P03"]},
            {"classes": ["chao"]},
            {"id": "P03"},
            False,
        ),
        (
            {"id": "E04", "bloqueia": ["parede"], "poses_bloqueadas": []},
            {"classes": ["parede"]},
            {"id": "P01"},
            False,
        ),
        (
            {"id": "E19", "bloqueia": ["parede"], "poses_bloqueadas": []},
            {"classes": ["parede"]},
            {"id": "P01"},
            False,
        ),
        (
            {"id": "E06", "bloqueia": [], "poses_bloqueadas": [], "vista": "tras"},
            {"classes": ["chao"]},
            {"id": "P01", "vista": "frente"},
            True,
        ),
    ],
)
def test_only_declared_framing_blocks(frame, scene, pose, expected):
    from autoshorts.creative.library import framing_compatible

    assert framing_compatible(scene, frame, pose) is expected


def test_lying_and_kneeling_require_support_even_with_wildcard():
    for posture in ("lying on her side", "kneeling", "deitada", "ajoelhada"):
        pose = {"id": "P", "en": posture, "classes": ["qualquer"]}
        assert not compatible({"classes": ["parede", "interior"]}, pose)
        assert not compatible({"classes": ["agua", "exterior"]}, pose)
        assert not compatible({"classes": ["qualquer"]}, pose)
        assert compatible({"classes": ["chao", "interior"]}, pose)
        assert compatible({"classes": ["cama"]}, pose)


def test_intensity_always_appended_and_motion_unchanged(tmp_path):
    from autoshorts.creative.library import intensity_level

    root, model = fixture(tmp_path)
    library = BriefLibrary(root, model, random.Random(4))
    for brief in library.sample(8, dry_run=True)["briefs"]:
        level = intensity_level(
            library.axes["intensidade"][brief["axes"]["intensidade"]]
        )
        assert brief["brief"].endswith("intensity: " + level)
        assert (
            brief["movimento"]
            == library.axes["poses"][brief["axes"]["poses"]]["movimento"]
        )
    assert [intensity_level({"id": x}) for x in ("I1", "I2", "I3")] == [
        "soft",
        "moderate",
        "intense",
    ]


def test_blocked_pose_is_resampled_without_changing_scene_or_frame(tmp_path):
    root, model = fixture(tmp_path)
    poses = json.loads((root / "poses.json").read_text())
    poses[0]["id"], poses[1]["id"] = "P03", "P04"
    (root / "poses.json").write_text(json.dumps(poses))
    model["poses_assinatura"] = []
    (root / "enquadramentos.json").write_text(
        json.dumps(
            [
                {
                    "id": "E07",
                    "en": "Hands POV",
                    "bloqueia": [],
                    "poses_bloqueadas": ["P03"],
                }
            ]
        )
    )
    calls = []

    class Random:
        def choices(self, rows, **kwargs):
            if rows[0]["id"] == "P03":
                calls.append("pose")
                return [rows[0 if calls.count("pose") == 1 else 1]]
            calls.append(rows[0]["id"])
            return [rows[0]]

    result = BriefLibrary(root, model, Random()).sample(1, dry_run=True)
    assert result["briefs"][0]["axes"]["poses"] == "P04"
    assert calls.count("cenarios-0") == 1
    assert calls.count("E07") == 1
    assert calls.count("pose") == 2


def test_unknown_blocked_pose_fails_validation(tmp_path):
    root, model = fixture(tmp_path)
    path = root / "enquadramentos.json"
    rows = json.loads(path.read_text())
    rows[0]["poses_bloqueadas"] = ["MISSING"]
    path.write_text(json.dumps(rows))
    with pytest.raises(ValueError, match="pose bloqueada inexistente"):
        BriefLibrary(root, model)

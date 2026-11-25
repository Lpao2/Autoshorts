import json
from types import SimpleNamespace as NS

import pytest

from autoshorts.library_models_v1 import EditorialProofError
from autoshorts.original_cycle import run_once


def test_backlog_separates_legacy_cuts_and_validated_3d(tmp_path):
    import sqlite3

    from autoshorts.original_cycle import review_backlog

    db = sqlite3.connect(":memory:")
    db.execute(
        "CREATE TABLE publications(id INTEGER, video_path TEXT, "
        "video_checksum TEXT, publishing_channel_id TEXT, status TEXT)"
    )
    for i in range(3):
        folder = tmp_path / str(i)
        folder.mkdir()
        db.execute(
            "INSERT INTO publications VALUES(?,?,?,?,?)",
            (i, str(folder / "video.mp4"), "sha", "channel", "READY_FOR_REVIEW"),
        )
    assert review_backlog(db, "channel") == 0
    manifest = dict(
        pipeline="maquina-preguica-3d",
        channel_id="channel",
        checksums=dict(video="sha"),
    )
    (tmp_path / "1/manifest.json").write_text(json.dumps(manifest))
    assert review_backlog(db, "channel") == 1
    assert review_backlog(db, "other") == 0
    db.execute(
        "CREATE TABLE production_jobs(publication_id INTEGER,"
        "channel_id TEXT,pipeline TEXT)"
    )
    db.execute(
        "INSERT INTO production_jobs VALUES(?,?,?)",
        (2, "channel", "maquina-preguica-3d"),
    )
    assert review_backlog(db, "channel") == 2
    manifest["checksums"]["video"] = "wrong"
    (tmp_path / "1/manifest.json").write_text(json.dumps(manifest))
    with pytest.raises(ValueError, match="checksum mismatch"):
        review_backlog(db, "channel")


def test_native_library_failures_keep_their_actual_stage(tmp_path, monkeypatch):
    import hashlib
    from autoshorts.original_cycle import cached_visual_issues

    prior = {"plan": {"topic": "topic"}, "revision": "daily"}
    key = hashlib.sha256(
        json.dumps(["channel", "topic", "daily"]).encode()
    ).hexdigest()[:24]
    artifact = tmp_path / "videos" / ("original-" + key) / "testes/automation.json"
    artifact.parent.mkdir(parents=True)
    artifact.write_text(
        json.dumps(
            {
                "status": "FAILED",
                "backend": "library",
                "stage": "speech_qa",
                "completed": ["authoring", "syntax"],
            }
        )
    )
    monkeypatch.setattr(
        "autoshorts.visual_standard.issues",
        lambda *a, **k: pytest.fail(
            "Legacy assembly must not relabel a native speech failure"
        ),
    )
    assert cached_visual_issues(NS(channel_id="channel"), prior, tmp_path) is None


def test_failed_visual_is_resumable_once_without_new_authoring(tmp_path):
    import hashlib

    from autoshorts.original_cycle import repair_revision, resumable_visual

    profile = NS(channel_id="id", youtube_id="youtube")
    prior = dict(
        state="FAILED",
        plan=dict(topic="The topic"),
        revision="daily",
        model="model",
        effort="high",
    )
    key = hashlib.sha256(
        json.dumps(["id", "The topic", "daily"], ensure_ascii=False).encode()
    ).hexdigest()[:24]
    root = tmp_path / "videos" / ("original-" + key) / "testes"
    root.mkdir(parents=True)
    state = dict(
        status="FAILED",
        stage="visual_review",
        completed=["authoring", "syntax"],
        channel_id="id",
        youtube_channel_id="youtube",
        topic="The topic",
        model="model",
        reasoning_effort="high",
    )
    (root / "automation.json").write_text(json.dumps(state))
    (root / "model-response.json").write_text("{}")
    assert resumable_visual(prior, profile, tmp_path)
    prior["local_repairs"] = [repair_revision()]
    assert not resumable_visual(prior, profile, tmp_path)
    prior.pop("local_repairs")
    state["completed"] = []
    (root / "automation.json").write_text(json.dumps(state))
    assert not resumable_visual(prior, profile, tmp_path)
    state["completed"] = ["authoring", "syntax"]
    state["receipt"] = {"id": 42}
    (root / "automation.json").write_text(json.dumps(state))
    assert not resumable_visual(prior, profile, tmp_path)


def test_completed_but_locally_rejected_authoring_requires_proof_and_revalidation(
    tmp_path, monkeypatch
):
    import hashlib

    from autoshorts.original_cycle import resumable_visual

    profile = NS(channel_id="id", youtube_id="youtube")
    prior = dict(
        state="FAILED",
        plan=dict(topic="topic"),
        revision="daily",
        model="model",
        effort="high",
    )
    key = hashlib.sha256(
        json.dumps(["id", "topic", "daily"], ensure_ascii=False).encode()
    ).hexdigest()[:24]
    root = tmp_path / "videos" / ("original-" + key) / "testes"
    root.mkdir(parents=True)
    (root / "automation.json").write_text(
        json.dumps(
            dict(
                status="FAILED",
                stage="authoring_validation",
                completed=[],
                channel_id="id",
                youtube_channel_id="youtube",
                topic="topic",
                model="model",
                reasoning_effort="high",
            )
        )
    )
    monkeypatch.setattr(
        "autoshorts.creative_episode.completed_authoring", lambda *a: None
    )
    assert not resumable_visual(prior, profile, tmp_path)
    monkeypatch.setattr(
        "autoshorts.creative_episode.completed_authoring",
        lambda *a: ({"saved": True}, {}),
    )
    monkeypatch.setattr("autoshorts.creative_episode.validate", lambda value: value)
    monkeypatch.setattr(
        "autoshorts.narrative_policy.validate_story", lambda *a, **kw: None
    )
    assert resumable_visual(prior, profile, tmp_path)

    def bad_content(*a, **kw):
        raise ValueError("Missing real narration binding")

    monkeypatch.setattr("autoshorts.creative_episode.validate", bad_content)
    assert not resumable_visual(prior, profile, tmp_path)


@pytest.fixture
def profiles(monkeypatch):
    values = [
        NS(slug=f"channel-{i}", channel_id=f"id-{i}", youtube_id=f"youtube-{i}")
        for i in range(4)
    ]
    monkeypatch.setattr(
        "autoshorts.channel_library.ChannelLibrary", lambda: NS(list=lambda: values)
    )
    channels = [
        NS(
            channel_id=p.channel_id,
            enabled=True,
            production_profile=NS(enabled=True, recipes=["original-3d"]),
        )
        for p in values
    ]
    monkeypatch.setattr(
        "autoshorts.automation_config.load_automation_config",
        lambda _: NS(themes=[NS(channels=channels)]),
    )
    monkeypatch.setattr(
        "autoshorts.original_cycle.subprocess.run", lambda *a, **k: NS(stdout=b"{}")
    )
    return values


def test_daily_success_and_repeat_do_not_plan_or_create_twice(tmp_path, profiles):
    calls = []

    def planner(slug, key):
        calls.append(key)
        return {"state": "READY", "topic": "A test topic"}

    def creator(*args):
        calls.append(args[0].slug)
        return 0

    run_once(tmp_path, planner=planner, creator=creator)
    assert len(calls) == 8
    run_once(tmp_path, planner=planner, creator=creator)
    assert len(calls) == 8
    assert all(
        json.loads(p.read_text())["state"] == "READY_FOR_REVIEW"
        for p in tmp_path.glob("*/channel-*.json")
    )


def test_backlog_never_starts_creator(tmp_path, profiles):
    def creator(*args):
        pytest.fail("Must not create with an existing review backlog")

    run_once(
        tmp_path, planner=lambda *a: {"state": "BACKLOG", "count": 1}, creator=creator
    )
    assert len(list(tmp_path.glob("*/channel-*.json"))) == 4


def test_library_admission_limits_enabled_channels_without_duplicate_daily_jobs(
    tmp_path, profiles
):
    calls = []
    eligible = {profiles[1].channel_id}
    planner = lambda slug, key: {"state": "READY", "topic": slug}

    def creator(profile, *args):
        calls.append(profile.channel_id)
        return 0

    for _ in range(2):
        run_once(tmp_path, planner=planner, creator=creator, eligible_channels=eligible)
    assert calls == [profiles[1].channel_id]
    assert len(list(tmp_path.glob("*/channel-*.json"))) == 1


def test_current_cached_scenes_run_before_new_and_legacy_is_held(
    tmp_path, profiles, monkeypatch
):
    from datetime import datetime
    from zoneinfo import ZoneInfo

    folder = tmp_path / datetime.now(ZoneInfo("America/Sao_Paulo")).date().isoformat()
    folder.mkdir()
    for profile in profiles[:2]:
        (folder / (profile.slug + ".json")).write_text(
            json.dumps(
                dict(
                    state="FAILED",
                    plan=dict(state="READY", topic="Saved topic"),
                    revision="daily",
                    model="model",
                    effort="high",
                )
            )
        )
    monkeypatch.setattr(
        "autoshorts.original_cycle.cached_visual_issues",
        lambda p, prior: (
            ["legacy_camera"]
            if p.slug == "channel-0"
            else []
            if p.slug == "channel-1"
            else None
        ),
    )
    monkeypatch.setattr("autoshorts.original_cycle.resumable_visual", lambda *a: True)
    calls = []
    run_once(
        tmp_path,
        planner=lambda *a: dict(state="READY", topic="New topic"),
        creator=lambda p, *a: calls.append(p.slug) or 0,
    )
    assert calls == ["channel-1", "channel-2", "channel-3"]
    held = json.loads((folder / "channel-0.json").read_text())
    assert held["state"] == "NEEDS_VISUAL_UPGRADE"
    assert held["plan"]["topic"] == "Saved topic"
    assert not (tmp_path / "circuit-open.json").exists()


def test_recurring_creator_requires_current_visual_contract(tmp_path, monkeypatch):
    from autoshorts.original_cycle import create

    commands = []
    monkeypatch.setattr(
        "autoshorts.original_cycle.subprocess.Popen",
        lambda argv, **kw: commands.append(argv) or NS(wait=lambda **kw: 0),
    )
    assert (
        create(
            NS(channel_id="id"),
            dict(topic="topic"),
            "daily",
            tmp_path / "job.log",
            "model",
            "high",
        )
        == 0
    )
    assert "--require-current-visuals" in commands[0]


def test_human_rejection_cannot_be_restored_to_scheduled(tmp_path, monkeypatch):
    import hashlib
    from pathlib import Path

    from autoshorts.original_cycle import delivered_state

    monkeypatch.setattr(Path, "home", classmethod(lambda cls: tmp_path))
    profile = NS(channel_id="id", youtube_id="youtube")
    prior = dict(plan=dict(topic="topic"), revision="daily")
    key = hashlib.sha256(
        json.dumps(["id", "topic", "daily"], ensure_ascii=False).encode()
    ).hexdigest()[:24]
    root = (
        tmp_path / "Desktop/maquina-preguica-3d/videos" / ("original-" + key) / "testes"
    )
    root.mkdir(parents=True)
    (root / "automation.json").write_text(
        json.dumps(
            dict(
                receipt=dict(
                    channel_id="id",
                    youtube_channel_id="youtube",
                    schedule_requested=True,
                    human_review_status="REJECTED",
                    status="REJECTED_BY_HUMAN",
                )
            )
        )
    )
    assert delivered_state(prior, profile) == "REJECTED_BY_HUMAN"


def test_three_failed_creators_open_persistent_circuit(tmp_path, profiles):
    calls = []

    def creator(*args):
        calls.append(args[0].slug)
        return 2

    run_once(
        tmp_path,
        planner=lambda *a: {"state": "READY", "topic": "Test"},
        creator=creator,
    )
    assert len(calls) == 3
    assert (tmp_path / "circuit-open.json").exists()
    run_once(tmp_path, creator=creator)
    assert len(calls) == 3


@pytest.mark.parametrize('error', [
    RuntimeError('autoshorts.ai_openrouter.EmptyOutputBudget: confirmed empty result'),
    EditorialProofError('Asset director proof target is not admitted for this camera'),
])
def test_editorial_failure_does_not_block_other_channels(tmp_path, profiles, error):
    calls = []

    def planner(slug, _key):
        calls.append(slug)
        if len(calls) < 4:
            raise error
        return {"state": "READY", "topic": "Test"}

    run_once(tmp_path, planner=planner, creator=lambda *args: 0)
    assert calls == [profile.slug for profile in profiles]
    assert not (tmp_path / "circuit-open.json").exists()


def test_daily_openrouter_quota_pauses_after_one_confirmed_rejection(tmp_path, profiles):
    from autoshorts.ai_openrouter import DAILY_LIMIT, RateLimited

    calls = []

    def planner(slug, _key):
        calls.append(slug)
        raise RateLimited(DAILY_LIMIT)

    run_once(tmp_path, planner=planner)
    assert calls == [profiles[0].slug]
    circuit = json.loads((tmp_path / "circuit-open.json").read_text())
    assert circuit["reason"] == "OpenRouter free daily quota"


def test_first_confirmed_codex_limit_stops_other_channels(
    tmp_path, profiles, monkeypatch
):
    import hashlib
    from pathlib import Path

    monkeypatch.setattr(Path, "home", classmethod(lambda cls: tmp_path / "home"))
    calls = []

    def creator(profile, plan, revision, *args):
        calls.append(profile.slug)
        key = hashlib.sha256(
            json.dumps(
                [profile.channel_id, plan["topic"], revision], ensure_ascii=False
            ).encode()
        ).hexdigest()[:24]
        folder = (
            Path.home()
            / "Desktop/maquina-preguica-3d/videos"
            / ("original-" + key)
            / "testes"
        )
        folder.mkdir(parents=True)
        (folder / "automation.json").write_text(
            json.dumps(dict(error="CodexUsageLimitError", detail="usage limit"))
        )
        return 1

    run_once(
        tmp_path, planner=lambda *a: dict(state="READY", topic="Test"), creator=creator
    )
    assert len(calls) == 1
    circuit = json.loads((tmp_path / "circuit-open.json").read_text())
    assert circuit["last"]["state"] == "WAITING_CODEX_LIMIT"
    run_once(tmp_path, creator=creator)
    assert len(calls) == 1


def test_uncertain_topic_is_never_automatically_rebilled(tmp_path, profiles):
    calls = []

    def planner(*args):
        calls.append(args)
        raise TimeoutError("Disconnected")

    run_once(tmp_path, planner=planner)
    assert len(calls) == 3
    assert all(
        json.loads(p.read_text())["state"] == "NEEDS_RECONCILIATION"
        for p in tmp_path.glob("*/channel-*.json")
    )
    run_once(tmp_path, planner=planner)
    assert len(calls) == 3


def test_successful_schedule_resets_consecutive_failure_counter(
    tmp_path, profiles, monkeypatch
):
    monkeypatch.setenv("AUTOSHORTS_3D_AUTO_SCHEDULE", "1")
    outcomes = iter([1, 0, 1, 1])
    run_once(
        tmp_path,
        planner=lambda *a: {"state": "READY", "topic": "Test"},
        creator=lambda *a: next(outcomes),
    )
    assert not (tmp_path / "circuit-open.json").exists()
    assert len(list(tmp_path.glob("*/channel-*.json"))) == 4


def test_interrupted_attempt_is_reconciled_without_replay(tmp_path, profiles):
    from datetime import datetime
    from zoneinfo import ZoneInfo

    day = tmp_path / datetime.now(ZoneInfo("America/Sao_Paulo")).date().isoformat()
    day.mkdir()
    for p in profiles:
        (day / (p.slug + ".json")).write_text(json.dumps({"state": "PRODUCING"}))

    def planner(*args):
        pytest.fail("Interrupted production must not be replayed")

    run_once(tmp_path, planner=planner)
    assert all(
        json.loads(p.read_text())["state"] == "NEEDS_RECONCILIATION"
        for p in day.glob("*.json")
    )


def test_local_visual_retry_reuses_plan_and_never_calls_planner(
    tmp_path, profiles, monkeypatch
):
    from datetime import datetime
    from zoneinfo import ZoneInfo

    day = datetime.now(ZoneInfo("America/Sao_Paulo")).date().isoformat()
    folder = tmp_path / day
    folder.mkdir()
    for p in profiles:
        (folder / (p.slug + ".json")).write_text(
            json.dumps(
                dict(
                    state="READY_FOR_REVIEW" if p != profiles[0] else "FAILED",
                    plan=dict(state="READY", topic="Existing topic"),
                    revision="daily-" + day,
                    model="existing-model",
                    effort="high",
                )
            )
        )
    monkeypatch.setattr(
        "autoshorts.original_cycle.resumable_visual",
        lambda prior, p: prior["state"] == "FAILED",
    )
    calls = []

    def planner(*args):
        pytest.fail("Local retry must not plan or bill again")

    def creator(profile, planned, revision, log, model, effort):
        calls.append((planned["topic"], model))
        return 0

    run_once(tmp_path, planner=planner, creator=creator)
    assert calls == [("Existing topic", "existing-model")]
    result = json.loads((folder / (profiles[0].slug + ".json")).read_text())
    assert len(result["local_repairs"]) == 1
    assert result["previous_attempt"]["state"] == "FAILED"
    run_once(tmp_path, planner=planner, creator=creator)
    assert len(calls) == 1


def test_only_explicit_tts_busy_narration_can_resume(tmp_path):
    import hashlib

    from autoshorts.original_cycle import resumable_visual

    profile = NS(channel_id="id", youtube_id="youtube")
    prior = dict(
        state="FAILED",
        plan=dict(topic="topic"),
        revision="daily",
        model="model",
        effort="high",
    )
    key = hashlib.sha256(
        json.dumps(["id", "topic", "daily"], ensure_ascii=False).encode()
    ).hexdigest()[:24]
    root = tmp_path / "videos" / ("original-" + key) / "testes"
    root.mkdir(parents=True)
    (root / "automation.json").write_text(
        json.dumps(
            dict(
                status="FAILED",
                stage="narration",
                completed=["authoring", "syntax"],
                channel_id="id",
                youtube_channel_id="youtube",
                topic="topic",
                model="model",
                reasoning_effort="high",
            )
        )
    )
    (root / "model-response.json").write_text("{}")
    (root / "narration.log").write_text("HTTP 429: usage limit")
    assert not resumable_visual(prior, profile, tmp_path)
    (root / "narration.log").write_text(
        'chatterbox: HTTP 429: {"error": "busy", "retryable": true}'
    )
    assert resumable_visual(prior, profile, tmp_path)


def test_advance_round_keeps_tomorrows_identity():
    from datetime import date

    from autoshorts.original_cycle import production_day

    assert production_day("2026-11-10", today=date(2026, 11, 9)) == "2026-11-10"
    assert production_day("2026-11-10", today=date(2026, 11, 10)) == "2026-11-10"
    assert production_day("2026-11-10", today=date(2026, 11, 11)) == "2026-11-11"
    with pytest.raises(ValueError, match="tomorrow"):
        production_day("2026-11-11", today=date(2026, 11, 9))


def test_planner_inventory_is_verified_and_bounded(monkeypatch, tmp_path):
    from autoshorts import channel_library, shared_visual_assets
    from autoshorts.original_cycle import visual_capabilities

    monkeypatch.setattr(
        channel_library.ChannelLibrary,
        "get",
        lambda self, slug: NS(channel_id="channel"),
    )
    manual = tmp_path / "manual.md"
    manual.write_text("Escopo: colheitadeira de grãos. Não corta cana.\n" * 100)
    monkeypatch.setattr(
        shared_visual_assets,
        "available",
        lambda machine: [
            dict(
                channel_id="channel",
                assignment_id="C03-P2",
                namespace="K.Combine",
                package_name="grain-combine",
                manuals=[str(manual)],
            ),
            dict(
                channel_id="other",
                assignment_id="OTHER",
                namespace="K.Other",
                manuals=[],
            ),
        ],
    )
    text = visual_capabilities("colheita-3d")
    assert len(text) <= 6000
    data = json.loads(text)
    assert len(data["visual_capabilities"]) == 1
    assert "grãos" in data["visual_capabilities"][0]["scope"]


def test_readonly_topic_reconciliation_checks_state_and_channel(monkeypatch):
    import subprocess

    from autoshorts.original_cycle import lookup_remote_topic

    data = dict(
        state="AWAITING_LOCAL_REVIEW",
        channel_id="correct",
        result=dict(feasible=True, topic="Tema concluído no servidor"),
    )
    calls = []

    def fake(args, **kwargs):
        calls.append((args, kwargs))
        return NS(stdout=json.dumps(data))

    monkeypatch.setattr(subprocess, "run", fake)
    assert (
        lookup_remote_topic("daily-id", "correct")["topic"] == data["result"]["topic"]
    )
    assert lookup_remote_topic("daily-id", "wrong") is None
    data["state"] = "GENERATING"
    assert lookup_remote_topic("daily-id", "correct") is None
    assert all("mode=ro" in c[0][-1] for c in calls)
    assert all("generate(" not in c[0][-1] for c in calls)


def test_local_inventory_recovery_never_replays_uncertain_calls(monkeypatch):
    from autoshorts.original_cycle import recover_local_blocker

    profile = NS(slug="channel")
    monkeypatch.setattr("autoshorts.original_cycle.visual_capabilities", lambda s: "ok")
    local = dict(
        state="NEEDS_RECONCILIATION",
        detail="No verified visual packages for topic planning",
    )
    assert recover_local_blocker(local, profile)
    assert local["state"] == "BACKLOG"
    uncertain = dict(state="NEEDS_RECONCILIATION", detail="SSH timeout")
    assert not recover_local_blocker(uncertain, profile)
    planned = dict(
        state="NEEDS_RECONCILIATION",
        plan={"topic": "kept"},
        detail="No verified visual packages for topic planning",
    )
    assert not recover_local_blocker(planned, profile)


def test_restored_assets_require_safe_bounded_resume(monkeypatch):
    from autoshorts.original_cycle import recover_local_blocker

    monkeypatch.setattr("autoshorts.original_cycle.cached_visual_issues", lambda *a: [])
    monkeypatch.setattr("autoshorts.original_cycle.resumable_visual", lambda *a: False)
    prior = dict(state="NEEDS_VISUAL_UPGRADE")
    assert not recover_local_blocker(prior, NS())
    monkeypatch.setattr("autoshorts.original_cycle.resumable_visual", lambda *a: True)
    assert recover_local_blocker(prior, NS())
    assert prior["state"] == "FAILED"

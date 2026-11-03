import json
from datetime import UTC, date, datetime, timedelta

import pytest

from autoshorts.creative import editorial as e
from autoshorts.creative.durations import duration_plan, normalize_duration


def test_calendar_exact_totals():
    rows = e.calendar(e.DATA / "calendario.tsv")
    assert len(rows) == 31
    assert sum(r["imagens"] for r in rows.values()) == 63
    videos = [r["video_segundos"] for r in rows.values() if r["video_segundos"]]
    assert sorted(videos) == [10, 10, 10, 10, 15, 15, 20, 30]
    assert (
        sum(r["imagens"] > 0 or bool(r["video_segundos"]) for r in rows.values()) == 24
    )


@pytest.mark.parametrize(
    "value,expected",
    [("v15", "15s"), (" V15 ", "15s"), ("11s", "15s"), ("16s", "20s"), ("21s", "30s")],
)
def test_v15(value, expected):
    assert normalize_duration(value) == expected
    assert duration_plan({"duration": value}) == (expected, [expected])


def test_holiday_empty_and_occupied():
    empty = e.plan_day("01-test", date(2026, 12, 24))
    assert empty["images"] == 3 and empty["video_seconds"] == [10]
    occupied = e.plan_day("01-test", date(2026, 6, 12))
    assert occupied["images"] == 6 and occupied["video_seconds"] == [10]
    assert "Dia dos Namorados" in occupied["holidays"]
    assert all(
        "Non-explicit celebration" in task["scene"]
        for task in occupied["steps"].values()
    )
    assert all("fully clothed" in task["scene"] for task in occupied["steps"].values())


@pytest.mark.parametrize(
    "year,day,carnival",
    [
        (2026, "2026-04-05", "2026-02-17"),
        (2027, "2027-03-28", "2027-02-09"),
        (2028, "2028-04-16", "2028-02-29"),
    ],
)
def test_movable_dates(year, day, carnival):
    assert e.easter(year).isoformat() == day
    h = e.holidays(year)
    assert h[date.fromisoformat(carnival)][0]["nome"] == "Carnaval"


def test_empty_and_invalid_grid_rejected(tmp_path):
    with pytest.raises(ValueError, match="Dia vazio"):
        e.plan_day("01-test", date(2026, 11, 3))
    content = (e.DATA / "calendario.tsv").read_text().replace("5\t4\t30", "5\t4\t17")
    path = tmp_path / "calendar.tsv"
    path.write_text(content)
    with pytest.raises(ValueError, match="fora da grade"):
        e.calendar(path)


def test_preview_cost_before_enqueue_and_idempotency(tmp_path, capsys):
    args = e.argparse.Namespace(
        modelo="01-test",
        data=date(2026, 11, 5),
        tabelas=e.DATA,
        fila=tmp_path / "queue",
        confirmar=False,
        at=None,
    )
    assert e.dispatch(args) == 0
    assert not args.fila.exists()
    assert "394 créditos" in capsys.readouterr().out
    args.confirmar = True
    assert e.dispatch(args) == 0
    assert e.dispatch(args) == 0
    paths = list(args.fila.glob("**/manifest.json"))
    assert len(paths) == 1
    state = json.loads(paths[0].read_text())
    assert state["estimated_media_credits"] == 395
    assert state["status"] == "QUEUED"


def test_day_stops_on_error_and_never_repeats_uncertain(tmp_path):
    plan = e.plan_day("01-test", date(2026, 11, 5))
    path = e.enqueue(plan, tmp_path)
    calls = []

    def run(state, key, task):
        persisted = json.loads(path.read_text())
        assert persisted["steps"][key]["state"] == "RUNNING"
        calls.append(key)
        return (0, "/remote/job") if len(calls) == 1 else (1, None)

    result = e.run_day(path, run)
    assert calls == ["image-01", "image-02"]
    assert result["status"] == "NEEDS_HUMAN"
    assert result["steps"]["image-03"]["state"] == "PENDING"
    e.run_day(path, lambda *a: pytest.fail("duplicate"))


def test_success_rerun_and_schedule(tmp_path):
    now = datetime(2026, 11, 1, tzinfo=UTC)
    path = e.enqueue(
        e.plan_day("01-test", date(2026, 11, 4)), tmp_path, now + timedelta(hours=1)
    )
    calls = []

    def run(*args):
        calls.append(1)
        return 0, "/remote/job"

    assert e.run_day(path, run, now)["status"] == "SCHEDULED"
    assert not calls
    assert e.run_day(path, run, now + timedelta(hours=2))["status"] == "DONE"
    e.run_day(path, run)
    assert len(calls) == 1


def test_restart_running_is_manual_review(tmp_path):
    path = e.enqueue(e.plan_day("01-test", date(2026, 11, 4)), tmp_path)
    state = json.loads(path.read_text())
    state["steps"]["image-01"]["state"] = "RUNNING"
    e.CreativePipeline.save(path, state)
    assert (
        e.run_day(path, lambda *a: pytest.fail("duplicate"))["status"] == "NEEDS_HUMAN"
    )


def test_scheduler_and_orchestrator_entrypoints(tmp_path, capsys):
    from autoshorts.orchestrator_cli import main as orchestrator
    from autoshorts.scheduler_cli import main as scheduler

    argv = [
        "editorial",
        "--modelo",
        "01-test",
        "--data",
        "2026-11-04",
        "--fila",
        str(tmp_path / "queue"),
    ]
    assert scheduler(argv) == 0
    assert not (tmp_path / "queue").exists()
    assert scheduler(argv + ["--confirmar"]) == 0
    # Production is never implicit, even for a queued day.
    assert orchestrator(argv) == 0
    assert all(
        json.loads(p.read_text())["status"] == "QUEUED"
        for p in (tmp_path / "queue").glob("**/manifest.json")
    )


def test_remote_prepare_isolated_non_explicit_snapshot(tmp_path, monkeypatch):
    from types import SimpleNamespace

    from autoshorts.creative import editorial_job as job

    monkeypatch.setattr(job, "REQUESTS", tmp_path)
    original = e.Path.read_text

    def read(path, *args, **kwargs):
        if str(path) == "/srv/autoshorts/config/creative.test.json":
            return json.dumps(
                {
                    "base": "/not-used.png",
                    "prompt_inicial": "old",
                    "diretrizes": "old",
                    "safe_mode": False,
                }
            )
        return original(path, *args, **kwargs)

    monkeypatch.setattr(e.Path, "read_text", read)
    monkeypatch.setattr(
        job,
        "ModelLibrary",
        lambda *a: SimpleNamespace(read=lambda slug: {"slug": slug}),
    )
    monkeypatch.setattr(job, "validate_identity", lambda card: card)
    monkeypatch.setattr(
        job,
        "prepare_config",
        lambda config, library: {**config, "persona": library.active()},
    )
    monkeypatch.setattr(job, "validate_config", lambda config: config)
    plan = e.plan_day("01-test", date(2026, 11, 5))
    payload = {
        "slug": plan["slug"],
        "day_id": plan["id"],
        "task_id": "video-01",
        "task": plan["steps"]["video-01"],
    }
    path = job.prepare(payload)
    snapshot = json.loads(path.read_text())
    assert snapshot["config"]["safe_mode"] is True
    assert snapshot["config"]["duration"] == "30s"
    assert "base" not in snapshot["config"]
    assert snapshot["config"]["persona"]["slug"] == "01-test"
    assert "Fully clothed" in snapshot["config"]["diretrizes"]
    assert path == job.prepare(payload)
    assert path.stat().st_mode & 0o777 == 0o600

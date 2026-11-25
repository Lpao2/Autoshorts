import sqlite3
from dataclasses import replace
from datetime import UTC, datetime, timedelta

import pytest
from test_script_writer import sample as script_sample_fixture
from test_topic_planner import Client

from autoshorts.automation_config import (
    AutomationConfig,
    PublishingChannel,
    ThemeProfile,
)
from autoshorts.channel_production import ChannelProduction, ProductionBudget
from autoshorts.editorial_cycle import EditorialCycle, schedule
from autoshorts.production_store import ProductionStore


@pytest.fixture
def engine(tmp_path):
    sample = script_sample_fixture.__wrapped__()
    path = tmp_path / "state.db"
    with sqlite3.connect(path) as db:
        db.execute(
            
                "CREATE TABLE publications(id INTEGER PRIMARY "
                "KEY,publishing_channel_id TEXT,title TEXT,status TEXT)"
            
        )
        db.execute(
            "INSERT INTO publications VALUES (15,'other','Preserve','PUBLISHED')"
        )
        db.execute("PRAGMA user_version=31")
    ProductionStore(path, initialize=True).close()
    p = ChannelProduction(
        enabled=True,
        description="Machines",
        editorial_line="Engineering",
        audience="Students",
        recipes=("engrenagens-14",),
        budget=ProductionBudget(
            gemini_per_video=0.1,
            daily_total=1,
            script_input_tokens=20000,
            script_output_tokens=4000,
        ),
    )
    c = PublishingChannel(
        "engineering",
        "Engenharia",
        1,
        youtube_channel_id="UC-test",
        production_profile=p,
    )
    config = AutomationConfig((ThemeProfile("3D", "", (), "3d", channels=(c,)),))
    runtime = {
        "schema_version": 1,
        "enabled": True,
        "allow_gemini": True,
        "allow_codex": True,
        "gemini_model": "gemini-3.8-flash",
        "codex_model": "configured-model",
        "script_timeout": 180,
        "worker_id": "principal",
        "max_review_backlog": 1,
        "script_runner": {},
    }
    calls = []

    def provider(prompt, **kwargs):
        calls.append(prompt)
        return sample, {"usage": {"input_tokens": 100, "output_tokens": 500}}

    e = EditorialCycle(
        path,
        config,
        runtime,
        topic_client=Client(),
        script_provider_factory=lambda sid: provider,
    )
    e.calls = calls
    yield e
    e.close()


def channel(engine):
    return engine.config.themes[0].channels[0]


def test_full_cycle_to_review_without_publishing(engine):
    e = engine
    assert e.tick()[0]["state"] == "SCRIPT_PENDING"
    assert e.tick()[0]["state"] == "PRODUCTION_PENDING"
    row = e.tick()[0]
    assert row["state"] == "PRODUCING"
    with e.production.db:
        e.production.db.execute(
            
                "INSERT INTO publications VALUES "
                "(123,'engineering','New','READY_FOR_REVIEW')"
            
        )
    e.production.update(row["job_id"], "READY_FOR_REVIEW", publication_id=123)
    assert e.tick()[0]["publication_id"] == 123
    assert e.tick() == []
    assert len(e.calls) == 1 and e.topic_client.calls == 1
    assert e.db.execute("SELECT count(*) FROM production_jobs").fetchone()[0] == 1
    assert e.db.execute("PRAGMA user_version").fetchone()[0] == 31
    assert tuple(e.db.execute("SELECT * FROM publications WHERE id=15").fetchone()) == (
        15,
        "other",
        "Preserve",
        "PUBLISHED",
    )


def test_disabled_and_zero_budget_no_calls(engine):
    e = engine
    e.runtime["allow_codex"] = False
    assert e.tick() == [] and e.topic_client.calls == 0
    e.runtime["allow_codex"] = True
    c = replace(
        channel(e),
        production_profile=replace(
            channel(e).production_profile, budget=ProductionBudget()
        ),
    )
    e.config = replace(e.config, themes=(replace(e.config.themes[0], channels=(c,)),))
    assert e.tick() == [] and e.topic_client.calls == 0


def test_backlog_blocks_new_theme(engine):
    e = engine
    with e.db:
        e.db.execute(
            
                "INSERT INTO publications VALUES "
                "(123,'engineering','Review','READY_FOR_REVIEW')"
            
        )
    assert e.tick() == [] and e.topic_client.calls == 0


def test_restart_reuses_topic_and_script(engine):
    e = engine
    e.tick()
    e.tick()
    replacement = EditorialCycle(
        e.path,
        e.config,
        e.runtime,
        topic_client=e.topic_client,
        script_provider_factory=lambda sid: (
            lambda *a, **kw: (_ for _ in ()).throw(AssertionError())
        ),
    )
    try:
        assert replacement.tick()[0]["state"] == "PRODUCING"
        assert len(e.calls) == 1 and e.topic_client.calls == 1
    finally:
        replacement.close()


def test_failed_script_is_not_called_again(engine):
    e = engine
    e.tick()
    calls = []

    def fail(*a, **kw):
        calls.append(1)
        raise TimeoutError()

    e.script_provider_factory = lambda sid: fail
    assert e.tick()[0]["state"] == "NEEDS_RECONCILIATION"
    assert e.tick() == [] and len(calls) == 1


def test_uncertain_topic_does_not_repeat_paid_request(engine):
    e = engine
    e.topic_client.error = TimeoutError()
    assert e.tick()[0]["state"] == "NEEDS_RECONCILIATION"
    assert e.tick() == [] and e.topic_client.calls == 1


def test_weekly_frequency_and_no_backfill(engine):
    e = engine
    c = channel(e)
    now = datetime(2026, 11, 4, 12, tzinfo=UTC)
    first = e.new_cycle(c, now)
    e.update(first["cycle_id"], "FAILED")
    assert e.new_cycle(c, now + timedelta(days=1)) is None
    assert e.new_cycle(c, now + timedelta(days=7)) is not None
    assert schedule(c, now)[0].startswith("2026-11-02:")


def test_paused_orchestrator_still_reconciles_production(engine):
    e = engine
    e.tick()
    e.tick()
    row = e.tick()[0]
    with e.production.db:
        e.production.db.execute(
            
                "INSERT INTO publications VALUES "
                "(123,'engineering','New','READY_FOR_REVIEW')"
            
        )
    e.production.update(row["job_id"], "READY_FOR_REVIEW", publication_id=123)
    e.runtime["enabled"] = False
    e.runtime["allow_gemini"] = False
    e.runtime["allow_codex"] = False
    assert e.tick()[0]["state"] == "READY_FOR_REVIEW"


def test_existing_script_job_adoption_no_second_render(engine):
    e = engine
    e.tick()
    e.tick()
    row = e.tick()[0]
    # Adoption is normally for pre-orchestrator jobs; remove only fixture cycle.
    with e.db:
        e.db.execute("DELETE FROM editorial_cycles")
    adopted = e.adopt(row["script_id"])
    assert adopted["job_id"] == row["job_id"]
    assert e.adopt(row["script_id"]) == adopted
    assert e.db.execute("SELECT count(*) FROM production_jobs").fetchone()[0] == 1

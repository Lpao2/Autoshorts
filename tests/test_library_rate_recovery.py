import json
import time
from datetime import datetime
from zoneinfo import ZoneInfo
import pytest

from autoshorts.ai_openrouter import RateLimited, UPSTREAM_LIMIT
from autoshorts.library_rate_recovery import (
    MAX_RECOVERIES_PER_JOB, UPSTREAM_MAX_RECOVERIES, UPSTREAM_RETRY_DELAYS_SECONDS, recover,
)


def circuit(root, detail='OpenRouter HTTP 429', **fields):
    (root/'circuit-open.json').write_text(json.dumps({
        'at': time.time()-3600, 'last': {'detail': detail}, **fields}))


def test_uncertain_stream_is_never_reopened(tmp_path):
    circuit(tmp_path, 'Stream incompleto; sem retry')
    assert not recover(tmp_path)
    assert (tmp_path/'circuit-open.json').exists()


def test_exhausted_quota_stays_paused(tmp_path, monkeypatch):
    circuit(tmp_path)
    monkeypatch.setattr('autoshorts.library_production.remote', lambda *a, **k: {'remaining': 0})
    assert not recover(tmp_path)
    assert (tmp_path/'circuit-open.json').exists()


@pytest.mark.parametrize("open_circuit", [True, False])
def test_upstream_rejection_recovers_on_next_timer_tick(tmp_path, monkeypatch, open_circuit):
    now = time.time()
    failed_at = now - 299
    monkeypatch.setattr(time, "time", lambda: now)
    detail = f"Remote AI request failed:\nautoshorts.ai_openrouter.RateLimited: {RateLimited(UPSTREAM_LIMIT)}"
    if open_circuit:
        circuit(tmp_path, detail, at=failed_at)
    monkeypatch.setattr('autoshorts.library_production.remote', lambda *a, **k: {"remaining": 100})
    day = datetime.now(ZoneInfo('America/Sao_Paulo')).date().isoformat()
    ai = tmp_path / day / "sample-library-ai"
    ai.mkdir(parents=True)
    (ai / "writer-started.json").write_text("{}")
    (ai / "writer-error.json").write_text(json.dumps({"error": detail}))
    journal = ai.parent / "sample.json"
    journal.write_text(json.dumps({
        "slug": "sample", "state": "NEEDS_RECONCILIATION", "detail": detail, "finished_at": failed_at,
    }))

    assert recover(tmp_path) == (not open_circuit)
    assert json.loads(journal.read_text())["state"] == "NEEDS_RECONCILIATION"

    now += 1
    assert recover(tmp_path)
    assert json.loads(journal.read_text())["state"] == "BACKLOG"
    assert not (tmp_path / "circuit-open.json").exists()


@pytest.mark.parametrize("open_circuit", [True, False])
def test_available_quota_releases_only_explicit_rate_failure(tmp_path, monkeypatch, open_circuit):
    interrupted = 'RuntimeError: Stream incompleto ou finalização diferente de stop; sem retry.'
    if open_circuit:
        circuit(tmp_path, interrupted, reason="Three consecutive failures")
    monkeypatch.setattr('autoshorts.library_production.remote', lambda *a, **k: {'remaining': 1000})
    day=datetime.now(ZoneInfo('America/Sao_Paulo')).date().isoformat()
    (tmp_path/'rate-recoveries.json').write_text(json.dumps({day: 2}))
    folder=tmp_path/day
    ai=folder/'sample-library-ai'
    ai.mkdir(parents=True)
    (ai/'writer-error.json').write_text('{"error":"OpenRouter HTTP 429"}')
    (ai/'writer-started.json').write_text('{}')
    (ai/'writer-request.json').write_text('[]')
    journal=folder/'sample.json'
    journal.write_text(json.dumps({
        'slug':'sample','state':'NEEDS_RECONCILIATION','detail':'OpenRouter HTTP 429',
        'finished_at': time.time() - 3600,
    }))
    uncertain = folder / "uncertain-library-ai"
    uncertain.mkdir()
    (uncertain / "writer-error.json").write_text(json.dumps({"error": interrupted}))
    (uncertain / "writer-started.json").write_text("{}")
    uncertain_journal = folder / "uncertain.json"
    uncertain_journal.write_text(json.dumps({
        "slug": "uncertain", "state": "NEEDS_RECONCILIATION", "detail": interrupted,
    }))
    exhausted = folder / "exhausted-library-ai"
    exhausted.mkdir()
    (exhausted / "writer-error.json").write_bytes((ai / "writer-error.json").read_bytes())
    (exhausted / "writer-started.json").write_text("{}")
    exhausted_journal = folder / "exhausted.json"
    exhausted_journal.write_text(json.dumps({
        **json.loads(journal.read_text()), 'slug': 'exhausted',
        'rate_limit_recoveries': MAX_RECOVERIES_PER_JOB,
    }))
    assert recover(tmp_path)
    assert not (tmp_path/'circuit-open.json').exists()
    assert not (ai/'writer-started.json').exists()
    assert json.loads(journal.read_text())['state']=='BACKLOG'
    assert json.loads(journal.read_text())['rate_limit_recoveries'] == 1
    assert list((tmp_path/'archives').glob('*/sample/writer-started.json'))
    assert (uncertain / "writer-started.json").is_file()
    assert json.loads(uncertain_journal.read_text())["state"] == "NEEDS_RECONCILIATION"
    assert (exhausted / "writer-started.json").is_file()
    assert json.loads(exhausted_journal.read_text())["state"] == "NEEDS_RECONCILIATION"


def test_third_attempt_waits_for_upstream_to_recover_and_reuses_completed_work(tmp_path, monkeypatch):
    now = time.time()
    monkeypatch.setattr(time, "time", lambda: now)
    monkeypatch.setattr("autoshorts.library_production.remote", lambda *a, **k: {"remaining": 100})
    day = datetime.now(ZoneInfo("America/Sao_Paulo")).date().isoformat()
    ai = tmp_path / day / "sample-library-ai"
    ai.mkdir(parents=True)
    detail = f"Remote AI request failed:\nautoshorts.ai_openrouter.RateLimited: {RateLimited(UPSTREAM_LIMIT)}"
    (ai / "writer-started.json").write_text("{}")
    (ai / "writer-response.json").write_text('{"content":"approved draft"}')
    (ai / "review-started.json").write_text("{}")
    (ai / "review-error.json").write_text(json.dumps({"error": detail}))
    journal = ai.parent / "sample.json"
    journal.write_text(json.dumps({
        "slug": "sample", "state": "NEEDS_RECONCILIATION", "detail": detail,
        "finished_at": now - (UPSTREAM_RETRY_DELAYS_SECONDS[2] - 1), "rate_limit_recoveries": 2,
    }))

    assert recover(tmp_path)
    assert json.loads(journal.read_text())["state"] == "NEEDS_RECONCILIATION"
    now += 1
    assert recover(tmp_path)
    updated = json.loads(journal.read_text())
    assert updated["state"] == "BACKLOG"
    assert updated["rate_limit_recoveries"] == 3
    assert (ai / "writer-response.json").read_text() == '{"content":"approved draft"}'
    assert (ai / "writer-started.json").is_file()
    assert not (ai / "review-started.json").exists()
    assert list((tmp_path / "archives").glob("*/sample/review-started.json"))


def test_busy_shared_pool_keeps_retrying_through_the_day_but_not_forever(tmp_path, monkeypatch):
    now = time.time()
    monkeypatch.setattr(time, "time", lambda: now)
    monkeypatch.setattr("autoshorts.library_production.remote", lambda *a, **k: {"remaining": 100})
    day = datetime.now(ZoneInfo("America/Sao_Paulo")).date().isoformat()
    detail = f"Remote AI request failed:\nautoshorts.ai_openrouter.RateLimited: {RateLimited(UPSTREAM_LIMIT)}"

    def job(name, attempts):
        ai = tmp_path / day / (name + "-library-ai")
        ai.mkdir(parents=True)
        (ai / "build-chain-started.json").write_text("{}")
        (ai / "build-chain-error.json").write_text(json.dumps({"error": detail}))
        journal = ai.parent / (name + ".json")
        journal.write_text(json.dumps({"slug": name, "state": "NEEDS_RECONCILIATION", "detail": detail,
                                       "finished_at": now - 1801, "rate_limit_recoveries": attempts}))
        return journal

    persistent = job("persistent", 6)
    spent = job("spent", UPSTREAM_MAX_RECOVERIES)
    assert recover(tmp_path)
    assert json.loads(persistent.read_text())["state"] == "BACKLOG"
    assert json.loads(persistent.read_text())["rate_limit_recoveries"] == 7
    assert json.loads(spent.read_text())["state"] == "NEEDS_RECONCILIATION"

import sqlite3
from datetime import UTC, datetime
from types import SimpleNamespace

from autoshorts.monitor import fetch_snapshot, local_time
from autoshorts.monitor_remote import collect


def test_snapshot_limits_public_videos_and_schedule_horizon():
    c = sqlite3.connect(":memory:")
    c.executescript("""
    create table publications(id integer,remote_video_id text,title text,
      published_at text,privacy_status text,publishing_channel_id text);
    create table channel_bindings(
      publishing_channel_id text,youtube_channel_title text,
      google_identity_id text,status text,last_verified_at text);
    create table publication_jobs(id integer,publication_id integer,
      publishing_channel_id text,resolved_publish_at text,state text);
    insert into channel_bindings values('a','Canal','google-a','CONNECTED',NULL);
    """)
    for i in range(35):
        c.execute(
            "insert into publications values(?,?,?,?,?,?)",
            (
                i,
                str(i),
                "Título",
                f"2026-10-27T12:{i:02}:00+00:00",
                "public" if i < 34 else "private",
                "a",
            ),
        )
    for i, date in enumerate(("2026-10-27", "2026-10-29", "2026-10-30")):
        c.execute(
            "insert into publication_jobs values(?,?,?,?,?)",
            (i, 1, "a", date + "T12:00:00+00:00", "SCHEDULED"),
        )
    result = collect(c, None, datetime(2026, 10, 28, 12, tzinfo=UTC))
    assert len(result["videos"]) == 30
    assert result["videos"][0]["id"] == "33"
    assert result["videos"][0]["views"] is None
    assert len(result["jobs"]) == 3  # Includes overdue and exact 48h boundary.
    assert result["counts"] == {"SCHEDULED": 3}
    c.execute("update publication_jobs set resolved_publish_at='2026-10-30T12:00:01Z'")
    assert not collect(c, None, datetime(2026, 10, 28, 12, tzinfo=UTC))["jobs"]


def test_timestamps_use_brasilia():
    assert local_time("2026-10-28T20:30:00Z") == "28/10 17:30"
    assert local_time(None) == "—"


def test_ssh_failure_does_not_expose_remote_traceback(monkeypatch):
    import pytest

    monkeypatch.setattr(
        "autoshorts.monitor.subprocess.run",
        lambda *a, **k: SimpleNamespace(returncode=1, stderr="secret traceback"),
    )
    with pytest.raises(RuntimeError, match="via SSH") as error:
        fetch_snapshot()
    assert "secret" not in str(error.value)


def test_ssh_tailscale_confirmation_is_actionable(monkeypatch):
    import pytest

    monkeypatch.setattr(
        "autoshorts.monitor.subprocess.run",
        lambda *a, **k: SimpleNamespace(
            returncode=1,
            stderr="Authenticate: https://login.tailscale.com/a/example",
        ),
    )
    with pytest.raises(RuntimeError, match="https://login.tailscale.com/a/example"):
        fetch_snapshot()


def test_account_health_flags_revoked_invalid_and_unknown_without_secrets():
    from autoshorts.monitor_remote import collect_accounts

    c = sqlite3.connect(":memory:")
    c.row_factory = sqlite3.Row
    c.execute(
        "create table channel_bindings(youtube_channel_title text, "
        "google_identity_id text,status text,last_verified_at text)"
    )
    for status in ("CONNECTED", "REVOKED", "INVALID", "PENDING"):
        c.execute(
            "insert into channel_bindings values(?,?,?,?)",
            (status, "google-a", status, None),
        )
    rows = collect_accounts(c)
    assert rows[-1]["status"] == "CONNECTED"
    assert sum(r["needs_attention"] for r in rows) == 3
    revoked = next(r for r in rows if r["status"] == "REVOKED")
    assert "Reautorizar" in revoked["action"]
    c.execute("update channel_bindings set status='CONNECTED'")
    assert not any(r["needs_attention"] for r in collect_accounts(c))


def health_db():
    c = sqlite3.connect(":memory:")
    c.executescript("""
      CREATE TABLE channel_bindings(
        publishing_channel_id TEXT,youtube_channel_title TEXT);
      CREATE TABLE publications(id INTEGER,publishing_channel_id TEXT,status TEXT,
        remote_video_id TEXT,created_at TEXT,updated_at TEXT,published_at TEXT);
      CREATE TABLE publication_jobs(publication_id INTEGER,state TEXT);
      CREATE TABLE orchestrator_decisions(id INTEGER,publishing_channel_id TEXT,
        result TEXT,error TEXT,finished_at TEXT);
      CREATE TABLE videos(youtube_id TEXT,status TEXT,updated_at TEXT);
      CREATE TABLE orchestrator_artifact_assignments(
        youtube_id TEXT,publishing_channel_id TEXT);
      INSERT INTO channel_bindings VALUES('a','Ponto Cego');
    """)
    return c


def test_health_orphan_review_and_approved_without_job_then_clear():
    from autoshorts.monitor_remote import collect_pipeline_health

    c = health_db()
    now = datetime(2026, 11, 3, 12, tzinfo=UTC)
    for status in ("READY_FOR_REVIEW", "APPROVED_FOR_PUBLISH"):
        c.execute("DELETE FROM publications")
        c.execute(
            "INSERT INTO publications VALUES(1,'a',?,NULL,?,?,NULL)",
            (status, "2026-11-01T12:00:00Z", "2026-11-01T12:00:00Z"),
        )
        issues = collect_pipeline_health(c, now)
        assert len(issues) == 1
        reviewing = status == "READY_FOR_REVIEW"
        assert issues[0]["kind"] == (
            "AWAITING_REVIEW" if reviewing else "UNSCHEDULED_PUBLICATION"
        )
        assert issues[0]["severity"] == ("info" if reviewing else "error")
        assert "Publication 1" in issues[0]["detail"]
    c.execute("INSERT INTO publication_jobs VALUES(1,'SCHEDULED')")
    assert not collect_pipeline_health(c, now)


def test_health_grace_period_avoids_transient_pipeline_alert():
    from autoshorts.monitor_remote import collect_pipeline_health

    c = health_db()
    c.execute(
        "INSERT INTO publications VALUES(1,'a','READY_FOR_REVIEW',NULL,?,?,NULL)",
        ("2026-11-03T11:50:00Z", "2026-11-03T11:50:00Z"),
    )
    assert not collect_pipeline_health(c, datetime(2026, 11, 3, 12, tzinfo=UTC))


def test_source_failure_remains_visible_during_backoff_but_clears_on_progress():
    from autoshorts.monitor_remote import collect_pipeline_health

    c = health_db()
    now = datetime(2026, 11, 3, 12, tzinfo=UTC)
    c.execute(
        "INSERT INTO orchestrator_decisions VALUES(1,'a','FAILED_RECOVERABLE',?,?)",
        (
            "Sign in to confirm you are not a bot; secret-traceback",
            "2026-11-03T10:00:00Z",
        ),
    )
    c.execute(
        "INSERT INTO orchestrator_decisions VALUES(2,'a','BACKOFF',NULL,?)",
        ("2026-11-03T11:00:00Z",),
    )
    issues = collect_pipeline_health(c, now)
    assert issues[0]["kind"] == "SOURCE_ACCESS_BLOCKED"
    assert "secret-traceback" not in str(issues)
    c.execute("INSERT INTO videos VALUES('v','DOWNLOADED','2026-11-03T11:30:00Z')")
    c.execute("INSERT INTO orchestrator_artifact_assignments VALUES('v','a')")
    assert not collect_pipeline_health(c, now)


def test_source_alert_clears_after_success_or_new_publication():
    from autoshorts.monitor_remote import collect_pipeline_health

    c = health_db()
    now = datetime(2026, 11, 3, 12, tzinfo=UTC)
    c.execute(
        "INSERT INTO orchestrator_decisions VALUES(1,'a','FAILED_RECOVERABLE',?,?)",
        ("Sign in to confirm you are not a bot", "2026-11-03T10:00:00Z"),
    )
    c.execute(
        "INSERT INTO orchestrator_decisions VALUES(2,'a','PRODUCED',NULL,?)",
        ("2026-11-03T11:00:00Z",),
    )
    assert not collect_pipeline_health(c, now)
    c.execute("DELETE FROM orchestrator_decisions WHERE id=2")
    c.execute(
        "INSERT INTO publications VALUES(1,'a','PUBLISHED','remote',?,?,?)",
        ("2026-11-03T11:00:00Z",) * 3,
    )
    assert not collect_pipeline_health(c, now)

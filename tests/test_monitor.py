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

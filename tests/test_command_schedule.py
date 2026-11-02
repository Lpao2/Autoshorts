import fcntl
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import pytest

from autoshorts.command_schedule import CommandSchedule

NOW = datetime(2026, 11, 1, 12, tzinfo=UTC)


@pytest.fixture
def queue(tmp_path):
    return CommandSchedule(tmp_path, tmp_path / "postar")


def add(q, slug="teste", delta=0, rehearsal=True):
    return q.add(
        slug, NOW + timedelta(minutes=delta), rehearsal=rehearsal, reviewed=True
    )


def test_default_paused_and_idempotent(queue):
    assert add(queue) == add(queue)
    assert len(queue.rows()) == 1
    assert (
        queue.run_due(runner=lambda *a, **k: pytest.fail("executed"), now=NOW) is None
    )


def test_validation_and_no_generation_on_schedule(queue):
    with pytest.raises(ValueError):
        queue.add("teste", NOW)
    with pytest.raises(ValueError):
        queue.add("../escape", NOW, reviewed=True)
    with pytest.raises(ValueError):
        queue.add("teste", NOW.replace(tzinfo=None), reviewed=True)
    assert not queue.rows()


@pytest.mark.parametrize(
    "code,state",
    [
        (0, "REHEARSED"),
        (2, "CONFIG_REQUIRED"),
        (3, "SCHEDULED"),
        (4, "AUTH_REQUIRED"),
        (5, "REVIEW_REQUIRED"),
        (6, "REVIEW_REQUIRED"),
        (7, "REVIEW_REQUIRED"),
        (-15, "REVIEW_REQUIRED"),
    ],
)
def test_codes(queue, code, state):
    add(queue)
    queue.enable(True)
    calls = []

    def run(argv, **kwargs):
        calls.append(argv)
        assert "timeout" not in kwargs
        return SimpleNamespace(returncode=code)

    queue.run_due(runner=run, now=NOW)
    row = queue.rows()[0]
    assert row["state"] == state and row["exit_code"] == code
    assert calls == [[str(queue.executable), "teste", "--ensaio"]]
    if code == 3:
        assert datetime.fromisoformat(row["scheduled"]) == NOW + timedelta(minutes=5)
    if code == 2:
        assert not queue.enabled()


def test_publication_mode_and_single_slot(queue):
    add(queue, rehearsal=False)
    add(queue, "outro")
    queue.enable(True)
    calls = []

    def run(argv, **kwargs):
        calls.append(argv)
        return SimpleNamespace(returncode=0)

    queue.run_due(runner=run, now=NOW)
    assert len(calls) == 1 and "--ensaio" not in calls[0]
    assert sum(r["state"] == "COMPLETED" for r in queue.rows()) == 1


def test_uncertain_blocks_same_slug_but_not_others(queue):
    add(queue)
    add(queue, delta=1)
    add(queue, "outro", delta=2)
    queue.enable(True)
    queue.run_due(runner=lambda *a, **k: SimpleNamespace(returncode=5), now=NOW)
    calls = []

    def run(argv, **kwargs):
        calls.append(argv[1])
        return SimpleNamespace(returncode=0)

    queue.run_due(runner=run, now=NOW + timedelta(minutes=5))
    assert calls == ["outro"]
    assert (
        next(r for r in queue.rows() if r["slug"] == "teste" and r["attempts"] == 0)[
            "state"
        ]
        == "SCHEDULED"
    )


def test_restart_does_not_replay_running(queue):
    i = add(queue)
    queue.enable(True)
    with queue.database() as c:
        c.execute("UPDATE slots SET state='RUNNING' WHERE id=?", (i,))
    restarted = CommandSchedule(queue.home, queue.executable)
    restarted.run_due(runner=lambda *a, **k: pytest.fail("duplicate"), now=NOW)
    assert restarted.rows()[0]["state"] == "REVIEW_REQUIRED"


def test_locks_and_pending_review(queue):
    add(queue)
    queue.enable(True)
    with (queue.root / "postar.lock").open("a") as f:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        assert queue.run_due(now=NOW) is None
    pending = queue.home / "autoshorts-postados/teste/pendente-revisao.json"
    pending.parent.mkdir(parents=True)
    pending.write_text("{}")
    queue.run_due(runner=lambda *a, **k: pytest.fail("duplicate"), now=NOW)
    assert queue.rows()[0]["state"] == "REVIEW_REQUIRED"
    with pytest.raises(ValueError):
        queue.resolve(queue.rows()[0]["id"])
    pending.unlink()
    queue.resolve(queue.rows()[0]["id"])
    assert queue.rows()[0]["state"] == "RESOLVED"


def test_future_slots_and_cancel(queue):
    i = add(queue, delta=10)
    queue.enable(True)
    assert queue.run_due(now=NOW) is None
    queue.cancel(i)
    assert queue.rows()[0]["state"] == "CANCELLED"

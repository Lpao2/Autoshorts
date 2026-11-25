import json
import os
import signal
import sqlite3
import subprocess
import sys
import time
from dataclasses import replace

import pytest
from test_worker_delivery import bundle
from test_youtube_publishing import configured_service

from autoshorts.production_contract import validate_job
from autoshorts.production_dispatch import Dispatcher
from autoshorts.production_store import ProductionStore
from autoshorts.remote_worker import Worker, checksum, process_start
from autoshorts.ssh_production import SSHWorker, TransportError
from autoshorts.worker_delivery import import_delivery


def spec(job_id="test-job"):
    return {
        "schema_version": 1,
        "job_id": job_id,
        "channel_id": "test-channel",
        "youtube_channel_id": "UC-test",
        "pipeline": "maquina-preguica-3d",
        "worker_id": "principal",
        "parameters": {"mode": "reuse", "source": "test-bundle"},
        "timeout_seconds": 60,
        "max_attempts": 3,
    }


def create_store(tmp_path):
    db = tmp_path / "central.db"
    with sqlite3.connect(db) as c:
        c.execute("create table publications(id integer primary key)")
        c.execute("pragma user_version=31")
    return ProductionStore(db, initialize=True)


def test_queue_idempotency_leases_and_terminal_guard(tmp_path):
    q = create_store(tmp_path)
    try:
        a = q.enqueue(spec())
        assert q.enqueue(spec())["job_id"] == a["job_id"]
        changed = spec()
        changed["parameters"]["source"] = "other"
        with pytest.raises(ValueError):
            q.enqueue(changed)
        q2 = ProductionStore(q.path)
        try:
            assert q.claim("one")["job_id"] == "test-job"
            assert q2.claim("two") is None
            q.update("test-job", "RUNNING", started_at=time.time())
            q.enqueue(spec("second"))
            assert q2.claim("two") is None
            q.cancel("test-job")
            q.update("test-job", "CANCELLED")
            assert q2.claim("two")["job_id"] == "second"
            with pytest.raises(ValueError):
                q.update("test-job", "RUNNING")
            assert q.db.execute("pragma user_version").fetchone()[0] == 31
        finally:
            q2.close()
    finally:
        q.close()


def test_expired_lease_reattaches_same_job_not_next_job(tmp_path):
    q = create_store(tmp_path)
    try:
        q.enqueue(spec())
        q.claim("dead")
        q.update("test-job", "RUNNING", lease_until=time.time() - 1)
        q.enqueue(spec("later"))
        assert q.claim("recovery")["job_id"] == "test-job"
    finally:
        q.close()


@pytest.mark.parametrize(
    "change",
    [
        {"job_id": "../x"},
        {"pipeline": "shell"},
        {"parameters": {"mode": "render", "source": "x", "command": "id"}},
        {"timeout_seconds": 0},
    ],
)
def test_rejects_executable_or_invalid_job(change):
    data = spec()
    data.update(change)
    with pytest.raises(ValueError):
        validate_job(data)


def worker_fixture(tmp_path):
    source = tmp_path / "bundle"
    source.mkdir()
    (source / "video.mp4").write_bytes(b"video")
    m = {
        "schema_version": 1,
        "job_id": "test-job",
        "channel_id": "test-channel",
        "youtube_channel_id": "UC-test",
        "status": "validated",
        "quality_result": {"passed": True},
        "output_files": {"video": "video.mp4"},
        "checksums": {"video": checksum(source / "video.mp4")},
    }
    (source / "manifest.json").write_text(json.dumps(m))
    config = {
        "schema_version": 1,
        "worker_id": "principal",
        "spool": str(tmp_path / "spool"),
        "bundles": {"test-bundle": str(source)},
        "templates": {},
    }
    file = tmp_path / "worker.json"
    file.write_text(json.dumps(config))
    return Worker(file)


def test_worker_detached_and_duplicate_submissions_execute_once(tmp_path):
    w = worker_fixture(tmp_path)
    w.submit(spec())
    w.submit(spec())
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline:
        state = w.status("test-job")
        if state["status"] == "DONE":
            break
        time.sleep(0.05)
    assert state["status"] == "DONE"
    assert state["executions"] == 1
    assert state["render_executions"] == 0
    assert w.submit(spec())["executions"] == 1
    changed = spec()
    changed["timeout_seconds"] = 61
    with pytest.raises(ValueError):
        w.submit(changed)


def test_cancel_persists_and_cannot_be_relaunched(tmp_path):
    w = worker_fixture(tmp_path)
    w.cancel("test-job")
    assert w.submit(spec())["status"] == "CANCELLED"
    assert not w.status("test-job").get("pid")


def test_cancel_cleans_only_recorded_orphan_group(tmp_path):
    w = worker_fixture(tmp_path)
    directory = w.directory("test-job")
    directory.mkdir()
    p = subprocess.Popen(
        [sys.executable, "-c", "import time; time.sleep(30)"], start_new_session=True
    )
    try:
        (directory / "status.json").write_text(
            json.dumps(
                {
                    "status": "RUNNING",
                    "pid": 99999999,
                    "process_start": "none",
                    "command_pid": p.pid,
                    "command_start": process_start(p.pid),
                }
            )
        )
        assert w.cancel("test-job")["status"] == "CANCELLED"
        p.wait(timeout=4)
    finally:
        if p.poll() is None:
            os.killpg(p.pid, signal.SIGKILL)
            p.wait()


def test_transfer_resumes_partial_and_rejects_corrupt_result(tmp_path, monkeypatch):
    class LocalTransport(SSHWorker):
        def argv(self, action):
            return [
                sys.executable,
                "-c",
                (
                    "import sys,json; d=json.load(sys.stdin); "
                    "sys.stdout.buffer.write(b'abcdefgh'[d['offset']:])"
                ),
            ]

    adapter = LocalTransport({"enabled": True})
    out = tmp_path / "video.mp4"
    expected = __import__("hashlib").sha256(b"abcdefgh").hexdigest()
    part = tmp_path / ".video.mp4.part"
    part.write_bytes(b"abc")
    part.with_suffix(".identity").write_text(expected)
    adapter.download("test-job", "video", out, expected)
    assert out.read_bytes() == b"abcdefgh"
    assert not part.exists()
    with pytest.raises(TransportError):
        adapter.download("test-job", "video", tmp_path / "bad.mp4", "0" * 64)
    assert not (tmp_path / "bad.mp4").exists()


def test_disconnected_review_import_cannot_approve_or_upload(tmp_path):
    service, state, channel, plan, video, uploader, connection = configured_service(
        tmp_path
    )
    try:
        # Map the destination without claiming OAuth is ready.
        mapped = replace(channel, youtube_channel_id="UC-A")
        service.config = replace(
            service.config,
            themes=(replace(service.config.themes[0], channels=(mapped,)),),
        )
        binding = state.get_channel_binding(channel.channel_id)
        state.save_channel_binding(replace(binding, status="DISCONNECTED"))
        path, m = bundle(tmp_path, video, channel)
        with pytest.raises(ValueError):
            import_delivery(path, service)
        receipt = import_delivery(path, service, allow_unconnected_review=True)
        assert receipt["status"] == "READY_FOR_REVIEW"
        with pytest.raises(ValueError):
            service.approve(receipt["publication_id"])
        assert uploader.calls == 0 and connection.verify_calls == 0
        assert (
            import_delivery(path, service, allow_unconnected_review=True)[
                "publication_id"
            ]
            == receipt["publication_id"]
        )
    finally:
        state.close()


def test_dispatcher_transport_failure_reattaches_without_duplicate_submission(tmp_path):
    q = create_store(tmp_path)
    q.enqueue(spec())
    q.close()

    class Adapter:
        submissions = 0
        state = "NOT_FOUND"
        fail = False

        def __init__(self, c):
            pass

        def rpc(self, action, payload):
            if self.fail:
                raise TransportError("simulated_disconnect")
            if action == "submit":
                Adapter.submissions += 1
                Adapter.state = "RUNNING"
            return {"status": Adapter.state, "heartbeat_at": time.time()}

    workers = {"principal": {"enabled": True}}
    d = Dispatcher(
        tmp_path / "central.db",
        workers,
        tmp_path / "unused.json",
        adapter_factory=Adapter,
    )
    try:
        assert d.tick()["state"] == "RUNNING"
        Adapter.fail = True
        assert d.tick()["state"] == "RETRY_WAIT"
        Adapter.fail = False
        d.store.update("test-job", next_retry=0)
        assert d.tick()["state"] == "RUNNING"
        assert Adapter.submissions == 1
    finally:
        d.store.close()


def test_missing_node_is_permanent_not_retried(tmp_path):
    w = worker_fixture(tmp_path)
    w.config["node"] = "/nonexistent/autoshorts-node"
    w.retryable = True
    with pytest.raises(FileNotFoundError):
        w.render(spec())
    assert w.retryable is False


def test_stale_worker_heartbeat_requests_cancel(tmp_path):
    q = create_store(tmp_path)
    q.enqueue(spec())
    q.close()

    class Adapter:
        def __init__(self, c):
            pass

        def rpc(self, action, payload):
            return {
                "status": "RUNNING",
                "heartbeat_at": time.time() - 90,
                "heartbeat_age_seconds": 90,
            }

    d = Dispatcher(
        tmp_path / "central.db",
        {"principal": {"enabled": True}},
        tmp_path / "unused.json",
        adapter_factory=Adapter,
    )
    try:
        result = d.tick()
        assert result["state"] == "CANCEL_REQUESTED"
        assert result["error_code"] == "STALE_HEARTBEAT"
    finally:
        d.store.close()


def test_worker_rejects_wrong_channel_source_mapping(tmp_path):
    w = worker_fixture(tmp_path)
    w.config["channel_sources"] = {"test-channel": ["test-bundle"]}
    w.config["youtube_targets"] = {"test-channel": "UC-test"}
    wrong = spec()
    wrong["youtube_channel_id"] = "UC-OTHER"
    with pytest.raises(ValueError):
        w.submit(wrong)
    assert not w.directory("test-job").exists()


def test_explicit_qa_retry_is_bounded_and_preserves_terminal_guard(tmp_path):
    q = create_store(tmp_path)
    try:
        q.enqueue(spec())
        q.update("test-job", "FAILED", attempt=1)
        assert q.retry_failed_qa("test-job")["state"] == "RETRY_WAIT"
        assert (
            q.db.execute(
                "SELECT count(*) FROM production_events WHERE event='OPERATOR_QA_RETRY'"
            ).fetchone()[0]
            == 1
        )
        q.update("test-job", "FAILED", attempt=3)
        with pytest.raises(ValueError):
            q.retry_failed_qa("test-job")
        with pytest.raises(ValueError):
            q.update("test-job", "RUNNING")
    finally:
        q.close()


def test_worker_explicit_retry_reuses_completed_audio_only_before_render(tmp_path):
    w = worker_fixture(tmp_path)
    d = w.directory("test-job")
    d.mkdir()
    state = {
        "status": "FAILED",
        "stage": "speech_qa",
        "completed_stages": ["narration"],
        "render_executions": 0,
        "retryable": False,
    }
    (d / "status.json").write_text(json.dumps(state))
    assert w.allow_qa_retry("test-job")["retryable"] is True
    state["render_executions"] = 1
    (d / "status.json").write_text(json.dumps(state))
    with pytest.raises(ValueError):
        w.allow_qa_retry("test-job")


def test_retry_wait_counts_one_attempt_not_two(tmp_path):
    q = create_store(tmp_path)
    q.enqueue(spec())
    q.update("test-job", "FAILED", attempt=1, started_at=time.time())
    q.retry_failed_qa("test-job")
    q.close()

    class Adapter:
        def __init__(self, *a):
            pass

        def rpc(self, action, payload):
            if action == "status":
                return {"status": "FAILED", "retryable": True}
            if action == "submit":
                return {"status": "RUNNING", "heartbeat_at": time.time()}
            raise AssertionError(action)

    d = Dispatcher(
        tmp_path / "central.db",
        {"principal": {}},
        tmp_path / "config.json",
        adapter_factory=Adapter,
    )
    try:
        result = d.tick()
        assert result["state"] == "RUNNING" and result["attempt"] == 2
    finally:
        d.store.close()

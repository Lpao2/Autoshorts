"""Central, review-only SSH dispatcher sharing the existing AutoShorts state DB."""

from __future__ import annotations

import argparse
import json
import signal
import sys
import time
import uuid
from pathlib import Path

from autoshorts.automation_store import AutomationStore
from autoshorts.creative.remote.common import file_lock
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.production_contract import load_workers, validate_job
from autoshorts.production_store import ProductionStore
from autoshorts.ssh_production import SSHWorker, TransportError
from autoshorts.state_store import StateStore
from autoshorts.worker_delivery import import_delivery, load_manifest
from autoshorts.youtube_publishing import YouTubePublicationService


class Dispatcher:
    def __init__(self, db, workers, automation_config, *, adapter_factory=SSHWorker):
        self.store = ProductionStore(db)
        self.workers = workers
        self.automation_config = automation_config
        self.owner = uuid.uuid4().hex
        self.adapter_factory = adapter_factory

    def tick(self):
        with file_lock(self.store.path.parent / ".production-dispatch.lock"):
            job = self.store.claim(self.owner)
            if not job:
                return None
            jid = job["job_id"]
            spec = job["spec"]
            worker = None
            try:
                worker = self.adapter_factory(self.workers[job["worker_id"]])
                if job["state"] == "CANCEL_REQUESTED":
                    result = worker.rpc("cancel", {"job_id": jid})
                    self.store.seen(job["worker_id"], result["status"], jid)
                    if result["status"] in [
                        "CANCELLED",
                        "DONE",
                        "NOT_FOUND",
                        "FAILED",
                        "INTERRUPTED",
                    ]:
                        return self.store.update(
                            jid, "CANCELLED", "CANCEL_CONFIRMED", lease_until=0
                        )
                    return self.store.update(
                        jid, heartbeat_at=time.time(), lease_until=time.time() + 45
                    )
                if (
                    job["started_at"]
                    and time.time() > job["started_at"] + spec["timeout_seconds"]
                ):
                    return self.store.update(
                        jid,
                        "CANCEL_REQUESTED",
                        "TIMEOUT_CANCEL_REQUESTED",
                        next_retry=0,
                        error_code="JOB_TIMEOUT",
                    )
                if job["state"] in ["QUEUED", "RETRY_WAIT"]:
                    self.store.update(
                        jid,
                        "DISPATCHED",
                        "DISPATCH_ATTEMPT",
                        attempt=job["attempt"] + 1,
                        started_at=job["started_at"] or time.time(),
                        next_retry=0,
                    )
                result = worker.rpc("status", {"job_id": jid})
                if result["status"] in ["NOT_FOUND", "INTERRUPTED"] or (
                    result["status"] == "FAILED" and result.get("retryable")
                ):
                    if result["status"] != "NOT_FOUND":
                        current = self.store.get(jid)
                        already_counted = job["state"] in ["QUEUED", "RETRY_WAIT"]
                        if (
                            not already_counted
                            and current["attempt"] >= spec["max_attempts"]
                        ):
                            return self.store.update(
                                jid,
                                "CANCEL_REQUESTED",
                                "WORKER_RETRIES_EXHAUSTED",
                                next_retry=0,
                            )
                        self.store.update(
                            jid,
                            event="WORKER_RESUME",
                            attempt=current["attempt"] + (0 if already_counted else 1),
                        )
                    result = worker.rpc("submit", spec)
                self.store.seen(job["worker_id"], result["status"], jid)
                if result["status"] in ["RUNNING", "STARTING"]:
                    if result.get("heartbeat_age_seconds", 0) > self.workers[
                        job["worker_id"]
                    ].get("heartbeat_timeout", 30):
                        return self.store.update(
                            jid,
                            "CANCEL_REQUESTED",
                            "STALE_HEARTBEAT",
                            next_retry=0,
                            error_code="STALE_HEARTBEAT",
                        )
                    return self.store.update(
                        jid,
                        "RUNNING",
                        None,
                        heartbeat_at=result.get("heartbeat_at", time.time()),
                        lease_until=time.time() + 45,
                        error_code=None,
                        outputs_json=json.dumps(
                            {
                                "worker_stage": result.get("stage"),
                                "worker_executions": result.get("executions"),
                                "render_executions": result.get("render_executions"),
                                "heartbeat_age_seconds": result.get(
                                    "heartbeat_age_seconds"
                                ),
                            }
                        ),
                    )
                if result["status"] == "DONE":
                    self.store.update(
                        jid,
                        "RECEIVING",
                        "OUTPUTS_READY",
                        heartbeat_at=time.time(),
                        lease_until=time.time() + 45,
                    )
                    receipt = self.receive(worker, spec, result)
                    receipt["worker_execution"] = {
                        k: result.get(k)
                        for k in [
                            "executions",
                            "render_executions",
                            "started_at",
                            "completed_at",
                        ]
                    }
                    self.store.origin(
                        spec, receipt["publication_id"], receipt["video_checksum"]
                    )
                    return self.store.update(
                        jid,
                        "READY_FOR_REVIEW",
                        "IMPORTED_FOR_REVIEW",
                        publication_id=receipt["publication_id"],
                        outputs_json=json.dumps(receipt),
                        lease_until=0,
                        error_code=None,
                    )
                if result["status"] == "CANCELLED":
                    return self.store.update(
                        jid, "CANCELLED", "WORKER_CANCELLED", lease_until=0
                    )
                if result["status"] == "FAILED":
                    return self.store.update(
                        jid,
                        "FAILED",
                        "WORKER_FAILED",
                        error_code=result.get("error_code", "WORKER_FAILED"),
                        lease_until=0,
                    )
                raise TransportError("UNKNOWN_WORKER_STATE")
            except TransportError as e:
                current = self.store.get(jid)
                if current["state"] == "CANCEL_REQUESTED":
                    return self.store.update(
                        jid,
                        "CANCEL_REQUESTED",
                        "CANCEL_TRANSPORT_RETRY",
                        next_retry=time.time() + 2,
                        lease_until=0,
                        error_code=str(e),
                    )
                # Never release an uncertain active worker and start another job on it.
                if current["attempt"] >= spec["max_attempts"]:
                    return self.store.update(
                        jid,
                        "CANCEL_REQUESTED",
                        "RETRIES_EXHAUSTED_CANCEL",
                        next_retry=time.time() + 2,
                        lease_until=0,
                        error_code=str(e),
                    )
                return self.store.update(
                    jid,
                    "RETRY_WAIT",
                    "TRANSPORT_RETRY",
                    next_retry=time.time() + min(30, 2 ** max(current["attempt"], 1)),
                    lease_until=0,
                    error_code=str(e),
                )
            except Exception as e:
                current = self.store.get(jid)
                if current["state"] == "CANCEL_REQUESTED":
                    return current
                return self.store.update(
                    jid,
                    "FAILED",
                    "VALIDATION_OR_IMPORT_FAILED",
                    error_code=type(e).__name__,
                    lease_until=0,
                )

    def receive(self, worker, spec, status):
        jid = spec["job_id"]
        manifest = worker.rpc("manifest", {"job_id": jid})
        for key in ["job_id", "channel_id", "youtube_channel_id"]:
            if manifest.get(key) != spec[key]:
                raise ValueError("Worker returned wrong job/channel")
        stage = self.store.path.parent / "production-staging" / jid
        stage.mkdir(parents=True, exist_ok=True)

        def beat():
            self.store.update(
                jid, heartbeat_at=time.time(), lease_until=time.time() + 45
            )

        worker.download(
            jid, "manifest", stage / "manifest.json", status["manifest_sha256"], beat
        )
        # Use the downloaded, verified manifest as the only path authority.
        manifest = json.loads((stage / "manifest.json").read_text())
        if any(
            manifest.get(key) != spec[key]
            for key in ["job_id", "channel_id", "youtube_channel_id"]
        ):
            raise ValueError("Downloaded manifest destination mismatch")
        if set(manifest["output_files"]) != set(manifest["checksums"]):
            raise ValueError("Artifact roles differ")
        from autoshorts.production_contract import identifier

        for role, name in manifest["output_files"].items():
            identifier(name)
            worker.download(jid, role, stage / name, manifest["checksums"][role], beat)
        load_manifest(stage / "manifest.json")
        if spec["parameters"].get("script"):
            from autoshorts.production_contract import digest

            package = spec["parameters"]["script"]
            if (
                manifest.get("script_id") != package["script_id"]
                or manifest.get("script_sha256") != digest(package)
                or manifest.get("topic_id") != package["plan_id"]
            ):
                raise ValueError("Production manifest does not match requested script")
        if (
            spec.get("origin")
            and spec["origin"]["checksum"] != manifest["checksums"]["video"]
        ):
            raise ValueError("Origin checksum mismatch")
        config = AutomationStore(self.automation_config).load()
        with StateStore(self.store.path) as state:
            service = YouTubePublicationService(
                config, state, FilesystemCredentialStore()
            )
            return import_delivery(
                stage / "manifest.json", service, allow_unconnected_review=True
            )


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--state-db", required=True, type=Path)
    p.add_argument("--workers", required=True, type=Path)
    p.add_argument("--config", required=True, type=Path)
    sub = p.add_subparsers(dest="command", required=True)
    sub.add_parser("init")
    q = sub.add_parser("enqueue")
    q.add_argument("spec", type=Path)
    s = sub.add_parser("status")
    s.add_argument("--job-id")
    c = sub.add_parser("cancel")
    c.add_argument("job_id")
    r = sub.add_parser("retry-qa")
    r.add_argument("job_id")
    sub.add_parser("run-once")
    w = sub.add_parser("watch")
    w.add_argument("--interval", type=float, default=2)
    a = p.parse_args(argv)
    workers = load_workers(a.workers)
    if a.command == "init":
        store = ProductionStore(a.state_db, initialize=True)
        print("Production extension v1 ready; main schema unchanged")
        store.close()
        return
    if a.command in ["enqueue", "status", "cancel", "retry-qa"]:
        store = ProductionStore(a.state_db)
        try:
            if a.command == "enqueue":
                raw = (
                    sys.stdin.buffer.read(65537)
                    if str(a.spec) == "-"
                    else a.spec.read_bytes()
                )
                if len(raw) > 65536:
                    raise ValueError("Job exceeds protocol limit")
                spec = validate_job(json.loads(raw))
                if (
                    spec["worker_id"] not in workers
                    or not workers[spec["worker_id"]]["enabled"]
                ):
                    raise ValueError("Worker is unavailable")
                result = store.enqueue(spec)
            elif a.command == "retry-qa":
                with file_lock(store.path.parent / ".production-dispatch.lock"):
                    current = store.get(a.job_id)
                    if (
                        current["state"] != "FAILED"
                        or current["publication_id"] is not None
                    ):
                        raise ValueError("Only failed unpublished jobs may retry QA")
                    worker = SSHWorker(workers[current["worker_id"]])
                    worker.rpc("retry", {"job_id": a.job_id})
                    result = store.retry_failed_qa(a.job_id)
            elif a.command == "cancel":
                with file_lock(store.path.parent / ".production-dispatch.lock"):
                    result = store.cancel(a.job_id)
            else:
                result = store.get(a.job_id) if a.job_id else store.jobs()
            print(json.dumps(result, ensure_ascii=False, indent=2))
        finally:
            store.close()
        return
    dispatcher = Dispatcher(a.state_db, workers, a.config)
    stop = False

    def end(*_):
        nonlocal stop
        stop = True

    signal.signal(signal.SIGTERM, end)
    signal.signal(signal.SIGINT, end)
    try:
        while not stop:
            result = dispatcher.tick()
            if result:
                print(
                    json.dumps(
                        {
                            "job_id": result["job_id"],
                            "state": result["state"],
                            "attempt": result["attempt"],
                        }
                    ),
                    flush=True,
                )
            if a.command == "run-once":
                break
            time.sleep(max(0.2, a.interval))
    finally:
        dispatcher.store.close()


if __name__ == "__main__":
    main()

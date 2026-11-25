"""Build/enqueue an immutable production job from a completed script."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shlex
import subprocess
import time
from pathlib import Path

from autoshorts.creative.remote.common import atomic_write
from autoshorts.production_contract import canonical, validate_job
from autoshorts.production_store import ProductionStore
from autoshorts.script_writer import _row, connect


def job_from_script(row, *, worker_id="principal"):
    if row["state"] != "READY_FOR_PRODUCTION":
        raise ValueError("Script is not ready for production")
    package = json.loads(row["handoff_json"])
    identity = canonical([row["channel_id"], row["script_id"]])
    job = {
        "schema_version": 1,
        "job_id": "mp3d-script-" + hashlib.sha256(identity).hexdigest()[:24],
        "channel_id": package["channel_id"],
        "youtube_channel_id": package["youtube_channel_id"],
        "pipeline": "maquina-preguica-3d",
        "worker_id": worker_id,
        "parameters": {
            "mode": "render",
            "source": package["recipe"],
            "voice_policy": "light-105-technical",
            "script": package,
        },
        "timeout_seconds": 3600,
        "max_attempts": 3,
    }
    return validate_job(job)


def central_request(job, config, action):
    if config.get("schema_version") != 1 or config.get("enabled") is not True:
        raise ValueError("Coordinator disabled or unsupported config")
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9.@_-]{0,200}", config.get("host", "")):
        raise ValueError("Invalid coordinator SSH host")
    command = config.get("command")
    if (
        not isinstance(command, list)
        or not command
        or not all(isinstance(x, str) and "\x00" not in x for x in command)
    ):
        raise ValueError("Invalid trusted coordinator command")
    if action not in {"send", "reconcile"}:
        raise ValueError("Invalid coordinator action")
    args = [
        "ssh",
        "-T",
        "-o",
        "BatchMode=yes",
        "-o",
        "StrictHostKeyChecking=yes",
        "-o",
        "ConnectTimeout=5",
        "-o",
        "ServerAliveInterval=5",
        "-o",
        "ServerAliveCountMax=2",
    ]
    if config.get("identity_file"):
        args += ["-i", config["identity_file"], "-o", "IdentitiesOnly=yes"]
    operation = (
        ["enqueue", "-"] if action == "send" else ["status", "--job-id", job["job_id"]]
    )
    args += [config["host"], shlex.join(command + operation)]
    response = subprocess.run(
        args,
        input=canonical(job) if action == "send" else b"",
        capture_output=True,
        timeout=25,
    )
    if response.returncode or len(response.stdout) > 1024 * 1024:
        raise RuntimeError("Central SSH request failed; retry same script ID")
    result = json.loads(response.stdout)
    if result.get("job_id") != job["job_id"] or result.get("spec") != job:
        raise ValueError("Coordinator response differs from requested job")
    return result


def record_receipt(db, script_id, result):
    db.execute("""CREATE TABLE IF NOT EXISTS editorial_script_deliveries (
        script_id TEXT PRIMARY KEY, job_id TEXT UNIQUE NOT NULL,
        state TEXT NOT NULL, publication_id INTEGER, updated_at REAL NOT NULL)""")
    with db:
        db.execute(
            """INSERT INTO editorial_script_deliveries VALUES (?,?,?,?,?)
          ON CONFLICT(script_id) DO UPDATE SET state=excluded.state,
          publication_id=excluded.publication_id,updated_at=excluded.updated_at""",
            (
                script_id,
                result["job_id"],
                result["state"],
                result.get("publication_id"),
                time.time(),
            ),
        )


def deliver_ready(db, coordinator, *, worker_id="principal", limit=2):
    # One deterministic job per completed script. No generation or publication.
    db.execute("""CREATE TABLE IF NOT EXISTS editorial_script_deliveries (
        script_id TEXT PRIMARY KEY, job_id TEXT UNIQUE NOT NULL,
        state TEXT NOT NULL, publication_id INTEGER, updated_at REAL NOT NULL)""")
    db.commit()
    rows = db.execute(
        """SELECT s.* FROM editorial_scripts s
        LEFT JOIN editorial_script_deliveries d ON s.script_id=d.script_id
        WHERE s.state='READY_FOR_PRODUCTION' AND
        (d.state IS NULL OR d.state NOT IN ('READY_FOR_REVIEW','FAILED','CANCELLED'))
        ORDER BY s.created_at LIMIT ?""",
        (limit,),
    ).fetchall()
    result = []
    for row in rows:
        job = job_from_script(row, worker_id=worker_id)
        receipt = central_request(job, coordinator, "send")
        record_receipt(db, row["script_id"], receipt)
        result.append(
            {
                "script_id": row["script_id"],
                "job_id": receipt["job_id"],
                "state": receipt["state"],
                "publication_id": receipt.get("publication_id"),
            }
        )
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--state-db", required=True, type=Path)
    p.add_argument("--script-id")
    p.add_argument("--worker", default="principal")
    p.add_argument("--output", type=Path)
    p.add_argument("--coordinator", type=Path)
    p.add_argument(
        "command", choices=["build", "enqueue", "send", "reconcile", "send-ready"]
    )
    a = p.parse_args()
    db = connect(a.state_db)
    if a.command == "send-ready":
        try:
            if not a.coordinator:
                p.error("--coordinator config required")
            result = deliver_ready(
                db, json.loads(a.coordinator.read_text()), worker_id=a.worker
            )
            if result:
                print(json.dumps(result))
        finally:
            db.close()
        return
    if not a.script_id:
        db.close()
        p.error("--script-id required")
    try:
        job = job_from_script(_row(db, a.script_id), worker_id=a.worker)
    finally:
        db.close()
    if a.output:
        payload = canonical(job)
        if a.output.exists() and a.output.read_bytes() != payload:
            raise ValueError("Refusing to overwrite a different job")
        atomic_write(a.output, payload)
    if a.command == "enqueue":
        store = ProductionStore(a.state_db)
        try:
            store.enqueue(job)
        finally:
            store.close()
    receipt = None
    if a.command in {"send", "reconcile"}:
        if not a.coordinator:
            p.error("--coordinator config required")
        receipt = central_request(job, json.loads(a.coordinator.read_text()), a.command)
        db = connect(a.state_db)
        try:
            record_receipt(db, a.script_id, receipt)
        finally:
            db.close()
    print(
        json.dumps(
            {
                "job_id": job["job_id"],
                "script_id": a.script_id,
                "enqueued": a.command in {"enqueue", "send"},
                "central_state": receipt["state"] if receipt else None,
                "publication_id": receipt.get("publication_id") if receipt else None,
                "output": str(a.output) if a.output else None,
            }
        )
    )


if __name__ == "__main__":
    main()

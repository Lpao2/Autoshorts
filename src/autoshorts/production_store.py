"""Additive production queue extension in the existing coordinator SQLite DB.

Main StateStore schema/version and the cuts/publication queues are not migrated."""

from __future__ import annotations

import json
import sqlite3
import time
from pathlib import Path

from autoshorts.production_contract import (
    STATES,
    TERMINAL,
    canonical,
    digest,
    identifier,
    validate_job,
)


class ProductionStore:
    def __init__(self, path, *, initialize=False):
        self.path = Path(path).resolve(strict=True)
        self.db = sqlite3.connect(self.path, timeout=15)
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA foreign_keys=ON")
        self.db.execute("PRAGMA busy_timeout=15000")
        if initialize:
            self.initialize()
        row = self.db.execute(
            "select version from production_schema where singleton=1"
        ).fetchone()
        if row is None or row[0] != 1:
            raise ValueError("Unsupported production queue version")

    def close(self):
        self.db.close()

    def initialize(self):
        self.db.executescript(
            "\n        CREATE TABLE IF NOT EXISTS "
            "production_schema(singleton INTEGER PRIMARY KEY "
            "CHECK(singleton=1),version INTEGER NOT NULL);\n        INSERT"
            " OR IGNORE INTO production_schema VALUES(1,1);\n        "
            "CREATE TABLE IF NOT EXISTS production_jobs(\n          job_id"
            " TEXT PRIMARY KEY,channel_id TEXT NOT NULL,worker_id TEXT "
            "NOT NULL,pipeline TEXT NOT NULL,\n          spec_json TEXT "
            "NOT NULL,spec_hash TEXT NOT NULL,state TEXT NOT NULL,attempt"
            " INTEGER NOT NULL DEFAULT 0,\n          created_at REAL NOT "
            "NULL,started_at REAL,updated_at REAL NOT NULL,heartbeat_at "
            "REAL,\n          lease_owner TEXT,lease_until REAL NOT NULL "
            "DEFAULT 0,next_retry REAL NOT NULL DEFAULT 0,\n          "
            "error_code TEXT,publication_id INTEGER,outputs_json "
            "TEXT,FOREIGN KEY(publication_id) REFERENCES "
            "publications(id));\n        CREATE INDEX IF NOT EXISTS "
            "production_jobs_pending ON "
            "production_jobs(state,next_retry,created_at);\n        CREATE"
            " TABLE IF NOT EXISTS production_events(id INTEGER PRIMARY "
            "KEY AUTOINCREMENT,job_id TEXT NOT NULL,\n          at REAL "
            "NOT NULL,event TEXT NOT NULL,details_json TEXT NOT "
            "NULL,FOREIGN KEY(job_id) REFERENCES "
            "production_jobs(job_id));\n        CREATE TABLE IF NOT EXISTS"
            " production_workers(worker_id TEXT PRIMARY KEY,last_seen "
            "REAL NOT NULL,\n          active_job TEXT,status TEXT NOT "
            "NULL);\n        CREATE TABLE IF NOT EXISTS "
            "production_origins(instance TEXT NOT NULL,origin_id INTEGER "
            "NOT NULL,\n          channel_id TEXT NOT NULL,checksum TEXT "
            "NOT NULL,publication_id INTEGER NOT NULL,\n          PRIMARY "
            "KEY(instance,origin_id),FOREIGN KEY(publication_id) "
            "REFERENCES publications(id));\n        "
        )

    def event(self, job_id, event, details=None):
        self.db.execute(
            (
                "insert into production_events(job_id,at,event,details_json) "
                "values(?,?,?,?)"
            ),
            (job_id, time.time(), event, json.dumps(details or {}, ensure_ascii=False)),
        )

    def enqueue(self, spec):
        spec = validate_job(spec)
        now = time.time()
        with self.db:
            o = spec.get("origin")
            if o:
                mapped = self.db.execute(
                    (
                        "select channel_id,checksum from production_origins where "
                        "instance=? and origin_id=?"
                    ),
                    (o["instance"], o["publication_id"]),
                ).fetchone()
                if mapped and tuple(mapped) != (spec["channel_id"], o["checksum"]):
                    raise ValueError("Origin already maps to different content")
            existing = self.db.execute(
                "select spec_hash from production_jobs where job_id=?",
                (spec["job_id"],),
            ).fetchone()
            if existing:
                if existing[0] != digest(spec):
                    raise ValueError(
                        "Job ID already has different immutable parameters"
                    )
                return self.get(spec["job_id"])
            self.db.execute(
                (
                    "insert into production_jobs(job_id,channel_id,worker_id,pipe"
                    "line,spec_json,spec_hash,state,created_at,updated_at) "
                    "values(?,?,?,?,?,?,?,?,?)"
                ),
                (
                    spec["job_id"],
                    spec["channel_id"],
                    spec["worker_id"],
                    spec["pipeline"],
                    canonical(spec).decode(),
                    digest(spec),
                    "QUEUED",
                    now,
                    now,
                ),
            )
            self.event(spec["job_id"], "ENQUEUED")
        return self.get(spec["job_id"])

    def get(self, job_id):
        row = self.db.execute(
            "select * from production_jobs where job_id=?", (identifier(job_id),)
        ).fetchone()
        if not row:
            raise KeyError("Unknown job")
        data = dict(row)
        data["spec"] = json.loads(data.pop("spec_json"))
        data["outputs"] = json.loads(data.pop("outputs_json") or "null")
        return data

    def jobs(self):
        return [
            self.get(r[0])
            for r in self.db.execute(
                "select job_id from production_jobs order by created_at"
            )
        ]

    def claim(self, owner, lease=45):
        now = time.time()
        self.db.execute("BEGIN IMMEDIATE")
        try:
            rows = self.db.execute(
                (
                    "select * from production_jobs where state not in "
                    "('READY_FOR_REVIEW','FAILED','CANCELLED') and next_retry<=? "
                    "and (lease_until<? or lease_owner=?) order by case when "
                    "state='QUEUED' then 1 else 0 end,created_at"
                ),
                (now, now, owner),
            ).fetchall()
            row = None
            for candidate in rows:
                busy = self.db.execute(
                    (
                        "select 1 from production_jobs where worker_id=? and "
                        "job_id!=? and state not in "
                        "('QUEUED','READY_FOR_REVIEW','FAILED','CANCELLED') limit 1"
                    ),
                    (candidate["worker_id"], candidate["job_id"]),
                ).fetchone()
                if not busy:
                    row = candidate
                    break
            if row:
                if row["lease_owner"] and row["lease_owner"] != owner:
                    self.event(
                        row["job_id"],
                        "LEASE_RECLAIMED",
                        {"previous_owner": row["lease_owner"]},
                    )
                self.db.execute(
                    (
                        "update production_jobs set "
                        "lease_owner=?,lease_until=?,updated_at=? where job_id=?"
                    ),
                    (owner, now + lease, now, row["job_id"]),
                )
            self.db.commit()
            return self.get(row["job_id"]) if row else None
        except BaseException:
            self.db.rollback()
            raise

    def retry_failed_qa(self, job_id):
        with self.db:
            row = self.get(job_id)
            if (
                row["state"] != "FAILED"
                or row["publication_id"] is not None
                or row["attempt"] >= row["spec"]["max_attempts"]
            ):
                raise ValueError("Job cannot be explicitly retried")
            busy = self.db.execute(
                """SELECT 1 FROM production_jobs WHERE worker_id=?
                AND job_id!=? AND state NOT IN
                ('QUEUED','READY_FOR_REVIEW','FAILED','CANCELLED')""",
                (row["worker_id"], job_id),
            ).fetchone()
            if busy:
                raise ValueError("Worker is processing another job")
            self.db.execute(
                """UPDATE production_jobs SET state='RETRY_WAIT',lease_owner=NULL,
                lease_until=0,next_retry=0,error_code=NULL,updated_at=?
                WHERE job_id=?""",
                (time.time(), job_id),
            )
            self.event(job_id, "OPERATOR_QA_RETRY", {"preserve_completed_stages": True})
        return self.get(job_id)

    def update(self, job_id, state=None, event=None, **values):
        allowed = {
            "attempt",
            "started_at",
            "heartbeat_at",
            "lease_until",
            "next_retry",
            "error_code",
            "publication_id",
            "outputs_json",
            "lease_owner",
        }
        if set(values) - allowed or (state is not None and state not in STATES):
            raise ValueError("Invalid queue update")
        with self.db:
            current = self.get(job_id)
            # Cancellation may be requested concurrently; a completed transfer must
            # not import it.
            if current["state"] == "CANCEL_REQUESTED" and state not in (
                None,
                "CANCELLED",
                "CANCEL_REQUESTED",
            ):
                raise RuntimeError("Cancellation requested")
            if current["state"] in TERMINAL and state not in (None, current["state"]):
                raise ValueError("Terminal job cannot be restarted")
            if state is not None:
                values["state"] = state
            values["updated_at"] = time.time()
            self.db.execute(
                "update production_jobs set "
                + ",".join(k + "=?" for k in values)
                + " where job_id=?",
                (*values.values(), job_id),
            )
            if event:
                self.event(
                    job_id,
                    event,
                    {
                        "state": state,
                        **{
                            k: v
                            for k, v in values.items()
                            if k in ["attempt", "error_code", "publication_id"]
                        },
                    },
                )
        return self.get(job_id)

    def cancel(self, job_id):
        current = self.get(job_id)
        if current["state"] in TERMINAL:
            return current
        return self.update(job_id, "CANCEL_REQUESTED", "CANCEL_REQUESTED", next_retry=0)

    def seen(self, worker_id, status, job_id):
        with self.db:
            self.db.execute(
                (
                    "insert into production_workers values(?,?,?,?) on "
                    "conflict(worker_id) do update set last_seen=excluded.last_se"
                    "en,active_job=excluded.active_job,status=excluded.status"
                ),
                (worker_id, time.time(), job_id, status),
            )

    def origin(self, spec, publication_id, checksum):
        o = spec.get("origin")
        if not o:
            return
        if checksum != o["checksum"]:
            raise ValueError("Origin video checksum differs")
        with self.db:
            row = self.db.execute(
                "select * from production_origins where instance=? and origin_id=?",
                (o["instance"], o["publication_id"]),
            ).fetchone()
            if row and (row["channel_id"], row["checksum"], row["publication_id"]) != (
                spec["channel_id"],
                checksum,
                publication_id,
            ):
                raise ValueError("Origin mapping conflict")
            self.db.execute(
                "insert or ignore into production_origins values(?,?,?,?,?)",
                (
                    o["instance"],
                    o["publication_id"],
                    spec["channel_id"],
                    checksum,
                    publication_id,
                ),
            )

"""Central editorial cycle, isolated from cuts and stopping at review."""

from __future__ import annotations

import argparse
import hashlib
import json
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from autoshorts.automation_store import AutomationStore
from autoshorts.creative.remote.common import file_lock
from autoshorts.production_store import ProductionStore
from autoshorts.script_delivery import job_from_script
from autoshorts.script_runner import SSHScriptProvider
from autoshorts.script_writer import _row, connect, generate, prepare
from autoshorts.topic_planner import plan

TERMINAL = {"READY_FOR_REVIEW", "FAILED", "CANCELLED", "NEEDS_RECONCILIATION"}


def runtime_config(data):
    keys = {
        "schema_version",
        "enabled",
        "allow_gemini",
        "allow_codex",
        "gemini_model",
        "codex_model",
        "script_timeout",
        "worker_id",
        "max_review_backlog",
        "script_runner",
    }
    if not isinstance(data, dict) or set(data) != keys or data["schema_version"] != 1:
        raise ValueError("Invalid editorial runtime config")
    for key in ("enabled", "allow_gemini", "allow_codex"):
        if type(data[key]) is not bool:
            raise ValueError("Runtime switches must be boolean")
    if (
        type(data["max_review_backlog"]) is not int
        or not 1 <= data["max_review_backlog"] <= 10
    ):
        raise ValueError("Review backlog must be 1..10")
    if (
        type(data["script_timeout"]) is not int
        or not 10 <= data["script_timeout"] <= 600
    ):
        raise ValueError("Invalid script timeout")
    if not isinstance(data["worker_id"], str) or not data["worker_id"]:
        raise ValueError("Worker identity required")
    for key in ("gemini_model", "codex_model"):
        if data[key] is not None and (
            not isinstance(data[key], str) or not data[key].strip()
        ):
            raise ValueError("Invalid configured model")
    if not isinstance(data["script_runner"], dict):
        raise ValueError("Script runner configuration must be an object")
    return data


def schedule(channel, now):
    local = now.astimezone(ZoneInfo(channel.posting_policy.timezone))
    week = local.date() - timedelta(days=local.weekday())
    elapsed = (
        (local.date() - week).days * 86400
        + local.hour * 3600
        + local.minute * 60
        + local.second
    )
    slot = int(elapsed * channel.production_profile.videos_per_week / (7 * 86400))
    return f"{week.isoformat()}:{slot}", week


class EditorialCycle:
    def __init__(
        self,
        state_db,
        config,
        runtime,
        *,
        topic_client=None,
        script_provider_factory=None,
    ):
        self.path = Path(state_db)
        self.config = config
        self.runtime = runtime_config(runtime)
        self.db = connect(self.path)
        self.production = ProductionStore(self.path)
        self.topic_client = topic_client
        self.script_provider_factory = script_provider_factory or (
            lambda script_id: SSHScriptProvider(
                self.runtime["script_runner"], script_id
            )
        )
        self.db.executescript("""CREATE TABLE IF NOT EXISTS editorial_cycles (
          cycle_id TEXT PRIMARY KEY, channel_id TEXT NOT NULL, slot_key TEXT NOT NULL,
          created_at REAL NOT NULL, updated_at REAL NOT NULL, state TEXT NOT NULL,
          plan_id TEXT NOT NULL UNIQUE, script_id TEXT NOT NULL UNIQUE,
          job_id TEXT, publication_id INTEGER, error_code TEXT,
          UNIQUE(channel_id,slot_key));
          CREATE TABLE IF NOT EXISTS editorial_cycle_events (
          id INTEGER PRIMARY KEY, cycle_id TEXT NOT NULL, at REAL NOT NULL,
          event TEXT NOT NULL, details_json TEXT NOT NULL);""")
        self.db.commit()

    def close(self):
        self.production.close()
        self.db.close()

    def row(self, cycle_id):
        r = self.db.execute(
            "SELECT * FROM editorial_cycles WHERE cycle_id=?", (cycle_id,)
        ).fetchone()
        if r is None:
            raise ValueError("Unknown editorial cycle")
        return dict(r)

    def event(self, cycle_id, event, details=None):
        self.db.execute(
            (
                "INSERT INTO editorial_cycle_events "
                "(cycle_id,at,event,details_json) VALUES (?,?,?,?)"
            ),
            (cycle_id, time.time(), event, json.dumps(details or {})),
        )

    def update(self, cycle_id, state, **fields):
        if set(fields) - {"job_id", "publication_id", "error_code"}:
            raise ValueError("Invalid cycle update")
        with self.db:
            previous = self.row(cycle_id)
            if previous["state"] in TERMINAL and state != previous["state"]:
                raise ValueError("Terminal editorial cycle is immutable")
            columns = ["state=?", "updated_at=?"] + [f"{k}=?" for k in fields]
            self.db.execute(
                "UPDATE editorial_cycles SET "
                + ",".join(columns)
                + " WHERE cycle_id=?",
                (state, time.time(), *fields.values(), cycle_id),
            )
            self.event(cycle_id, state, fields)
        return self.row(cycle_id)

    def gates(self, channel):
        p = channel.production_profile
        r = self.runtime
        reasons = []
        if not r["enabled"]:
            reasons.append("ORCHESTRATOR_PAUSED")
        if not channel.enabled or not p.enabled:
            reasons.append("CHANNEL_PRODUCTION_DISABLED")
        if not r["allow_gemini"]:
            reasons.append("GEMINI_DISABLED")
        if not r["allow_codex"] or not r["codex_model"]:
            reasons.append("SCRIPT_GENERATION_DISABLED")
        if (
            p.budget.gemini_per_video is not None and p.budget.gemini_per_video <= 0
        ) or (p.budget.daily_total is not None and p.budget.daily_total <= 0):
            reasons.append("GEMINI_BUDGET_ZERO")
        if p.budget.script_input_tokens <= 0 or p.budget.script_output_tokens < 1024:
            reasons.append("SCRIPT_TOKEN_BUDGET_ZERO")
        if not channel.youtube_channel_id:
            reasons.append("YOUTUBE_DESTINATION_MISSING")
        return reasons

    def review_backlog(self, channel):
        return self.db.execute(
            """SELECT COUNT(*) FROM publications
          WHERE publishing_channel_id=? AND status IN
          ('READY_FOR_REVIEW','APPROVED','SCHEDULED','PUBLISHING')""",
            (channel.channel_id,),
        ).fetchone()[0]

    def new_cycle(self, channel, now):
        if (
            self.gates(channel)
            or self.review_backlog(channel) >= self.runtime["max_review_backlog"]
        ):
            return None
        slot, week = schedule(channel, now)
        week_start = datetime.combine(
            week, datetime.min.time(), ZoneInfo(channel.posting_policy.timezone)
        ).timestamp()
        key = hashlib.sha256(f"{channel.channel_id}:{slot}".encode()).hexdigest()[:24]
        cycle_id = "editorial-" + key
        self.db.execute("BEGIN IMMEDIATE")
        try:
            active = self.db.execute(
                (
                    "SELECT 1 FROM editorial_cycles WHERE channel_id=? AND "
                    "state NOT IN ('READY_FOR_REVIEW','FAILED','CANCELLED')"
                ),
                (channel.channel_id,),
            ).fetchone()
            quota = self.db.execute(
                (
                    "SELECT COUNT(*) FROM editorial_cycles WHERE "
                    "channel_id=? AND created_at>=?"
                ),
                (channel.channel_id, week_start),
            ).fetchone()[0]
            exists = self.db.execute(
                "SELECT 1 FROM editorial_cycles WHERE channel_id=? AND slot_key=?",
                (channel.channel_id, slot),
            ).fetchone()
            if active or quota >= channel.production_profile.videos_per_week or exists:
                self.db.commit()
                return None
            self.db.execute(
                "INSERT INTO editorial_cycles VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                (
                    cycle_id,
                    channel.channel_id,
                    slot,
                    now.timestamp(),
                    now.timestamp(),
                    "THEME_PENDING",
                    "theme-" + key,
                    "script-" + key,
                    None,
                    None,
                    None,
                ),
            )
            self.event(cycle_id, "CREATED", {"slot_key": slot})
            self.db.commit()
        except BaseException:
            self.db.rollback()
            raise
        return self.row(cycle_id)

    def adopt(self, script_id):
        row = _row(self.db, script_id)
        job = job_from_script(row, worker_id=self.runtime["worker_id"])
        production = self.production.get(job["job_id"])
        if production["spec"] != job:
            raise ValueError("Existing job has different script")
        cycle_id = "adopt-" + hashlib.sha256(script_id.encode()).hexdigest()[:24]
        with self.db:
            self.db.execute(
                "INSERT OR IGNORE INTO editorial_cycles VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                (
                    cycle_id,
                    row["channel_id"],
                    "adopt:" + script_id,
                    time.time(),
                    time.time(),
                    "PRODUCING",
                    row["plan_id"],
                    script_id,
                    job["job_id"],
                    None,
                    None,
                ),
            )
        return self.row(cycle_id)

    def step(self, row, channel):
        cid = row["cycle_id"]
        state = row["state"]
        if state in TERMINAL:
            return row
        if state == "PRODUCING":
            result = self.production.get(row["job_id"])
            if result["state"] == "READY_FOR_REVIEW":
                return self.update(
                    cid,
                    "READY_FOR_REVIEW",
                    publication_id=result["publication_id"],
                    error_code=None,
                )
            if result["state"] in {"FAILED", "CANCELLED"}:
                return self.update(
                    cid, result["state"], error_code=result.get("error_code")
                )
            return row
        if (
            not self.runtime["enabled"]
            or not channel.enabled
            or not channel.production_profile.enabled
        ):
            return row
        gates = self.gates(channel)
        if state == "THEME_PENDING" and any(
            x in gates for x in ("GEMINI_DISABLED", "GEMINI_BUDGET_ZERO")
        ):
            return row
        if state == "SCRIPT_PENDING" and any(
            x in gates
            for x in ("SCRIPT_GENERATION_DISABLED", "SCRIPT_TOKEN_BUDGET_ZERO")
        ):
            return row
        if state == "THEME_PENDING":
            result = plan(
                self.db,
                channel,
                row["plan_id"],
                model=self.runtime["gemini_model"],
                client=self.topic_client,
            )
            if result["state"] == "AWAITING_SCRIPT":
                return self.update(cid, "SCRIPT_PENDING", error_code=None)
            if result["state"] in {"NO_VIABLE_TOPIC", "REJECTED_DUPLICATE"}:
                return self.update(cid, "FAILED", error_code=result["state"])
            return self.update(
                cid, "NEEDS_RECONCILIATION", error_code="UNCERTAIN_TOPIC_CALL"
            )
        if state == "SCRIPT_PENDING":
            script = prepare(self.db, channel, row["plan_id"], row["script_id"])
            if script["state"] == "READY_FOR_PRODUCTION":
                return self.update(cid, "PRODUCTION_PENDING", error_code=None)
            if script["state"] != "PREPARED":
                return self.update(
                    cid, "NEEDS_RECONCILIATION", error_code="UNCERTAIN_SCRIPT_CALL"
                )
            generate(
                self.db,
                channel,
                row["script_id"],
                model=self.runtime["codex_model"],
                allow_codex=True,
                timeout=self.runtime["script_timeout"],
                provider=self.script_provider_factory(row["script_id"]),
            )
            return self.update(cid, "PRODUCTION_PENDING", error_code=None)
        if state == "PRODUCTION_PENDING":
            job = job_from_script(
                _row(self.db, row["script_id"]), worker_id=self.runtime["worker_id"]
            )
            self.production.enqueue(job)
            return self.update(cid, "PRODUCING", job_id=job["job_id"], error_code=None)
        raise ValueError("Unknown cycle state")

    def tick(self, now=None):
        now = now or datetime.now(UTC)
        results = []
        with file_lock(self.path.parent / ".editorial-cycle.lock"):
            for theme in self.config.themes:
                for channel in theme.channels:
                    active = self.db.execute(
                        (
                            "SELECT * FROM editorial_cycles WHERE channel_id=? AND "
                            "state NOT IN ('READY_FOR_REVIEW','FAILED','CANCELLED','"
                            "NEEDS_RECONCILIATION') ORDER BY created_at LIMIT 1"
                        ),
                        (channel.channel_id,),
                    ).fetchone()
                    row = dict(active) if active else self.new_cycle(channel, now)
                    if not row:
                        continue
                    try:
                        results.append(self.step(row, channel))
                    except (OSError, RuntimeError, ValueError) as exc:
                        # Do not include provider text/credentials in history.
                        plan_row = self.db.execute(
                            "SELECT state FROM editorial_topic_plans WHERE plan_id=?",
                            (row["plan_id"],),
                        ).fetchone()
                        script_row = self.db.execute(
                            "SELECT state FROM editorial_scripts WHERE script_id=?",
                            (row["script_id"],),
                        ).fetchone()
                        uncertain = (
                            plan_row
                            and plan_row[0] in {"REQUESTING", "NEEDS_RECONCILIATION"}
                        ) or (
                            script_row
                            and script_row[0] in {"RUNNING", "NEEDS_RECONCILIATION"}
                        )
                        if uncertain:
                            results.append(
                                self.update(
                                    row["cycle_id"],
                                    "NEEDS_RECONCILIATION",
                                    error_code=type(exc).__name__,
                                )
                            )
                        else:
                            # Pre-call failure: preserve checkpoint.
                            with self.db:
                                self.event(
                                    row["cycle_id"],
                                    "STEP_BLOCKED",
                                    {"error_code": type(exc).__name__},
                                )
                            results.append(
                                {
                                    **self.row(row["cycle_id"]),
                                    "blocked": type(exc).__name__,
                                }
                            )
        return results

    def status(self):
        channels = []
        now = datetime.now(UTC)
        for theme in self.config.themes:
            for channel in theme.channels:
                if (
                    channel.production_profile.description
                    or self.db.execute(
                        "SELECT 1 FROM editorial_cycles WHERE channel_id=?",
                        (channel.channel_id,),
                    ).fetchone()
                ):
                    channels.append(
                        {
                            "channel_id": channel.channel_id,
                            "name": channel.name,
                            "gates": self.gates(channel),
                            "slot_key": schedule(channel, now)[0],
                            "review_backlog": self.review_backlog(channel),
                        }
                    )
        return {
            "channels": channels,
            "cycles": [
                dict(r)
                for r in self.db.execute(
                    "SELECT * FROM editorial_cycles ORDER BY created_at"
                )
            ],
        }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--state-db", required=True, type=Path)
    p.add_argument("--config", required=True, type=Path)
    p.add_argument("--runtime", required=True, type=Path)
    p.add_argument("--script-id")
    p.add_argument("command", choices=["run-once", "status", "adopt"])
    a = p.parse_args()
    engine = EditorialCycle(
        a.state_db, AutomationStore(a.config).load(), json.loads(a.runtime.read_text())
    )
    try:
        if a.command == "adopt":
            if not a.script_id:
                p.error("--script-id required")
            result = engine.adopt(a.script_id)
        elif a.command == "status":
            result = engine.status()
        else:
            result = engine.tick()
        print(json.dumps(result, ensure_ascii=False, indent=2))
    finally:
        engine.close()


if __name__ == "__main__":
    main()

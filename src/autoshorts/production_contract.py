"""Version 1 private SSH production contracts; no executable job payloads."""

from __future__ import annotations

import hashlib
import json
import re

ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,127}\Z")
TERMINAL = {"READY_FOR_REVIEW", "CANCELLED", "FAILED"}
STATES = {
    "QUEUED",
    "DISPATCHED",
    "RUNNING",
    "RECEIVING",
    "RETRY_WAIT",
    "CANCEL_REQUESTED",
} | TERMINAL


def canonical(data):
    return json.dumps(
        data, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode()


def digest(data):
    return hashlib.sha256(canonical(data)).hexdigest()


def identifier(value):
    if not isinstance(value, str) or not ID.fullmatch(value):
        raise ValueError("Invalid identifier")
    return value


def validate_job(data):
    if not isinstance(data, dict) or data.get("schema_version") != 1:
        raise ValueError("Unsupported job version")
    allowed = {
        "schema_version",
        "job_id",
        "channel_id",
        "youtube_channel_id",
        "pipeline",
        "worker_id",
        "parameters",
        "timeout_seconds",
        "max_attempts",
        "origin",
    }
    if set(data) - allowed:
        raise ValueError("Unknown job fields")
    for k in ["job_id", "channel_id", "youtube_channel_id", "worker_id"]:
        identifier(data.get(k))
    if data.get("pipeline") != "maquina-preguica-3d":
        raise ValueError("Unsupported pipeline")
    p = data.get("parameters")
    if not isinstance(p, dict) or p.get("mode") not in ["reuse", "render"]:
        raise ValueError("Invalid production mode")
    if set(p) - {"mode", "source", "voice_policy", "script", "recipe"}:
        raise ValueError("Jobs cannot supply paths or commands")
    identifier(p.get("source"))
    if p.get("voice_policy", "light-105-technical") != "light-105-technical":
        raise ValueError("Unknown voice policy")
    if (
        type(data.get("timeout_seconds")) is not int
        or not 10 <= data["timeout_seconds"] <= 7200
    ):
        raise ValueError("Invalid timeout")
    if type(data.get("max_attempts")) is not int or not 1 <= data["max_attempts"] <= 5:
        raise ValueError("Invalid attempts")
    if "recipe" in p:
        from autoshorts.recipe_handoff import validate_recipe_job

        validate_recipe_job(data)
    if p.get("script") is not None:
        from autoshorts.script_handoff import validate_handoff

        if p["mode"] != "render":
            raise ValueError("Script packages require render mode")
        validate_handoff(
            p["script"],
            channel_id=data["channel_id"],
            youtube_channel_id=data["youtube_channel_id"],
            recipe=p["source"],
        )
    if len(canonical(data)) > 65536:
        raise ValueError("Job exceeds protocol limit")
    if data.get("origin") is not None:
        o = data["origin"]
        if (
            set(o) != {"instance", "publication_id", "checksum"}
            or type(o["publication_id"]) is not int
            or o["publication_id"] < 1
        ):
            raise ValueError("Invalid origin")
        identifier(o["instance"])
        if not re.fullmatch("[a-f0-9]{64}", o["checksum"]):
            raise ValueError("Invalid origin checksum")
    return json.loads(canonical(data))


def load_workers(path):
    data = json.loads(path.read_text())
    if data.get("schema_version") != 1 or not isinstance(data.get("workers"), dict):
        raise ValueError("Invalid workers config")
    for key, w in data["workers"].items():
        identifier(key)
        if not isinstance(w.get("enabled"), bool):
            raise ValueError("Worker enabled must be boolean")
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9.@_-]{0,200}", w.get("host", "")):
            raise ValueError("Invalid SSH host")
        if w.get("enabled") and (
            not isinstance(w.get("command"), list)
            or not w["command"]
            or not all(isinstance(a, str) and "\x00" not in a for a in w["command"])
        ):
            raise ValueError("Missing worker command")
    return data["workers"]

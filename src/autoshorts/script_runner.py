"""Private SSH script runner with durable request IDs and no automatic retry."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

from autoshorts.codex_script_provider import run_codex
from autoshorts.creative.remote.common import atomic_write, file_lock
from autoshorts.production_contract import canonical, identifier


def execute(config, payload, *, provider=run_codex):
    if config.get("schema_version") != 1 or not isinstance(payload, dict):
        raise ValueError("Invalid script runner config/request")
    action = payload.get("action")
    if action not in {"generate", "status"}:
        raise ValueError("Invalid script runner action")
    request_id = identifier(payload.get("request_id"))
    root = Path(config["spool"])
    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    path = root / (request_id + ".json")
    if action == "status":
        return (
            json.loads(path.read_text())
            if path.exists()
            else {"state": "NOT_FOUND", "request_id": request_id}
        )
    if (
        set(payload)
        != {"schema_version", "action", "request_id", "prompt", "model", "timeout"}
        or payload["schema_version"] != 1
    ):
        raise ValueError("Invalid generation payload")
    prompt = payload["prompt"]
    model = payload["model"]
    timeout = payload["timeout"]
    if not isinstance(prompt, str) or len(prompt.encode()) > config.get(
        "max_prompt_bytes", 16000
    ):
        raise ValueError("Script prompt exceeds runner limit")
    if not isinstance(model, str) or not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", model):
        raise ValueError("Invalid script model")
    if type(timeout) is not int or not 10 <= timeout <= min(
        config.get("timeout_seconds", 180), 600
    ):
        raise ValueError("Invalid runner timeout")
    fingerprint = hashlib.sha256(canonical(payload)).hexdigest()
    with file_lock(root / (request_id + ".lock")):
        if path.exists():
            previous = json.loads(path.read_text())
            if previous.get("request_hash") != fingerprint:
                raise ValueError("Request ID has different immutable inputs")
            return previous
        if config.get("enabled") is not True or model not in config.get(
            "allowed_models", []
        ):
            raise ValueError("Script runner generation disabled/model not authorized")
        # Journal before Codex; uncertain interrupted calls never restart.
        state = {
            "schema_version": 1,
            "request_id": request_id,
            "request_hash": fingerprint,
            "state": "RUNNING",
        }
        atomic_write(path, canonical(state))
        try:
            script, usage = provider(
                prompt,
                executable=config.get("codex", "codex"),
                model=model,
                timeout=timeout,
            )
            state.update(state="DONE", script=script, usage=usage)
        except BaseException as exc:
            state.update(state="NEEDS_RECONCILIATION", error_code=type(exc).__name__)
            atomic_write(path, canonical(state))
            raise
        atomic_write(path, canonical(state))
        return state


class SSHScriptProvider:
    def __init__(self, config, request_id):
        self.config = config
        self.request_id = identifier(request_id)

    def rpc(self, payload, timeout):
        import shlex
        import subprocess

        config = self.config
        if not re.fullmatch(
            r"[A-Za-z0-9][A-Za-z0-9.@_-]{0,200}", config.get("host", "")
        ):
            raise ValueError("Invalid runner host")
        command = config.get("command")
        if (
            not isinstance(command, list)
            or not command
            or not all(isinstance(x, str) and "\x00" not in x for x in command)
        ):
            raise ValueError("Invalid trusted runner command")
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
        args += [config["host"], shlex.join(command)]
        response = subprocess.run(
            args, input=canonical(payload), capture_output=True, timeout=timeout
        )
        if response.returncode or len(response.stdout) > 128000:
            raise RuntimeError("Script runner SSH failed; request must be reconciled")
        result = json.loads(response.stdout)
        if result.get("request_id") != self.request_id:
            raise ValueError("Wrong runner request identity")
        return result

    def __call__(self, prompt, *, model, timeout):
        payload = {
            "schema_version": 1,
            "action": "generate",
            "request_id": self.request_id,
            "prompt": prompt,
            "model": model,
            "timeout": timeout,
        }
        result = self.rpc(payload, timeout + 20)
        if result.get("request_hash") != hashlib.sha256(canonical(payload)).hexdigest():
            raise ValueError("Runner result does not match request")
        if result["state"] != "DONE":
            raise RuntimeError("Runner requires reconciliation; no paid retry")
        return result["script"], result["usage"]

    def status(self):
        return self.rpc({"action": "status", "request_id": self.request_id}, 20)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--config", required=True, type=Path)
    a = p.parse_args()
    raw = sys.stdin.buffer.read(65537)
    try:
        if len(raw) > 65536:
            raise ValueError("Request too large")
        result = execute(json.loads(a.config.read_text()), json.loads(raw))
        print(json.dumps(result, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"error_code": type(exc).__name__}), file=sys.stderr)
        raise SystemExit(2) from None


if __name__ == "__main__":
    main()

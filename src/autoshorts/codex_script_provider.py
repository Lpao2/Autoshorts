"""Bounded Codex CLI adapter. Authentication is ChatGPT-only, no API fallback."""

from __future__ import annotations

import json
import os
import shutil
import signal
import subprocess
import tempfile
import time
from pathlib import Path

from autoshorts.script_contract import SCHEMA


class CodexUsageLimitError(RuntimeError):
    """The CLI explicitly rejected work because the account allowance ran out."""


def usage_limit_message(events):
    if events.stat().st_size > 8_000_000:
        return None
    parsed = []
    for line in events.read_text(errors="replace").splitlines():
        try:
            parsed.append(json.loads(line))
        except ValueError:
            continue
    if any(event.get("type") == "turn.completed" for event in parsed):
        return None  # Never replay completed work because a later event failed.
    for event in reversed(parsed):
        if event.get("type") != "turn.failed":
            continue
        error = event.get("error", {})
        if not isinstance(error, dict):
            return None
        message = error.get("message", "")
        if isinstance(message, str) and any(
            s in message.lower()
            for s in ("hit your usage limit", "usage_limit_reached")
        ):
            return message[:600]
        return None
    return None


def run_codex(
    prompt,
    *,
    executable="codex",
    model,
    timeout=180,
    reasoning_effort="low",
    response_schema=None,
    output_limit=64000,
    evidence_dir=None,
):
    if not isinstance(model, str) or not model.strip() or not 10 <= timeout <= 3600:
        raise ValueError("Explicit model and timeout 10..3600 required")
    if reasoning_effort not in {"low", "medium", "high", "xhigh", "max"}:
        raise ValueError("Unsupported reasoning effort")
    env = {
        k: v
        for k, v in os.environ.items()
        if k
        in {
            "HOME",
            "PATH",
            "CODEX_HOME",
            "LANG",
            "LC_ALL",
            "XDG_CONFIG_HOME",
            "SSL_CERT_FILE",
            "SSL_CERT_DIR",
        }
    }
    auth = subprocess.run(
        [executable, "login", "status"],
        env=env,
        capture_output=True,
        timeout=10,
        text=True,
    )
    if auth.returncode or "using ChatGPT" not in (auth.stdout + auth.stderr):
        raise ValueError("Codex must be logged in using ChatGPT; no API fallback")
    with tempfile.TemporaryDirectory(prefix="autoshorts-script-") as tmp:
        root = Path(tmp)
        schema = root / "schema.json"
        schema.write_text(
            json.dumps(SCHEMA if response_schema is None else response_schema)
        )
        output = root / "result.json"
        events = root / "events.jsonl"
        errors = root / "stderr.log"
        command = [
            executable,
            "exec",
            "--ignore-user-config",
            "--ephemeral",
            "--disable",
            "apps",
            "--disable",
            "plugins",
            "--disable",
            "shell_tool",
            "--disable",
            "unified_exec",
            "--skip-git-repo-check",
            "--sandbox",
            "read-only",
            "--model",
            model,
            "-c",
            "model_reasoning_effort=" + json.dumps(reasoning_effort),
            "--json",
            "--color",
            "never",
            "--output-schema",
            str(schema),
            "--output-last-message",
            str(output),
            "-",
        ]
        with events.open("wb") as stdout, errors.open("wb") as stderr:
            child = subprocess.Popen(
                command,
                cwd=root,
                env=env,
                stdin=subprocess.PIPE,
                stdout=stdout,
                stderr=stderr,
                start_new_session=True,
            )
            try:
                child.communicate(prompt.encode(), timeout=timeout)
            except BaseException:
                os.killpg(child.pid, signal.SIGTERM)
                try:
                    child.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    os.killpg(child.pid, signal.SIGKILL)
                    child.wait()
                if evidence_dir:
                    destination = Path(evidence_dir)
                    destination.mkdir(parents=True, exist_ok=True, mode=0o700)
                    shutil.copy2(events, destination / "codex-events.jsonl")
                    shutil.copy2(errors, destination / "codex-stderr.log")
                raise
        if evidence_dir:
            destination = Path(evidence_dir)
            destination.mkdir(parents=True, exist_ok=True, mode=0o700)
            shutil.copy2(events, destination / "codex-events.jsonl")
            shutil.copy2(errors, destination / "codex-stderr.log")
        if child.returncode != 0:
            if message := usage_limit_message(events):
                raise CodexUsageLimitError(message)
            # Keep diagnostics bounded. Do not include prompts or environment secrets.
            raise RuntimeError(
                f"Codex exited with code {child.returncode}; "
                "inspect the installed CLI/model configuration"
            )
        if not output.is_file() or output.stat().st_size > output_limit:
            raise ValueError("Codex output missing or too large")
        usage = None
        if events.stat().st_size <= 8_000_000:
            for line in events.read_text().splitlines():
                try:
                    event = json.loads(line)
                except ValueError:
                    continue
                if event.get("type") == "turn.completed":
                    item = event.get("usage")
                    if isinstance(item, dict):
                        if usage is None:
                            usage = {}
                        for name, count in item.items():
                            if type(count) is int and count >= 0:
                                usage[name] = usage.get(name, 0) + count
        return json.loads(output.read_text()), {
            "provider": "codex-cli-chatgpt",
            "model": model,
            "reasoning_effort": reasoning_effort,
            "usage": usage,
            "completed_at": time.time(),
        }

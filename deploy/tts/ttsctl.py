"""Manage only this installation's local TTS supervisors; never kill by port/name."""

import argparse
import fcntl
import json
import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def identity(pid, engine):
    try:
        parts = Path(f"/proc/{pid}/cmdline").read_bytes().split(b"\0")
        return (
            str(ROOT / "tts_service.py").encode() in parts and engine.encode() in parts
        )
    except (OSError, ValueError):
        return False


def main():
    p = argparse.ArgumentParser()
    p.add_argument("action", choices=["start", "stop", "restart", "status"])
    p.add_argument("--engine", choices=["chatterbox", "kokoro"], default="chatterbox")
    p.add_argument("--timeout", type=float, default=300)
    p.add_argument("--threads", type=int, default=4)
    p.add_argument("--backend", choices=["legacy", "ptbr-v03"], default="legacy")
    a = p.parse_args()
    state = ROOT / "run"
    state.mkdir(exist_ok=True)
    lock = open(state / (a.engine + ".lock"), "a")
    fcntl.flock(lock, fcntl.LOCK_EX)
    pidfile = state / (a.engine + ".pid")
    pid = int(pidfile.read_text()) if pidfile.exists() else 0
    alive = pid and identity(pid, a.engine)
    if a.action == "start" and alive:
        port = 3910 if a.engine == "chatterbox" else 3911
        with urllib.request.urlopen(
            f"http://127.0.0.1:{port}/health", timeout=3
        ) as response:
            backend = json.loads(response.read()).get("backend", "legacy")
        if backend != a.backend:
            raise SystemExit(
                "TTS backend differs; use explicit restart --backend " + a.backend
            )
    if a.action in ("stop", "restart") and alive:
        os.kill(pid, signal.SIGTERM)
        for _ in range(100):
            if not identity(pid, a.engine):
                break
            time.sleep(0.1)
        else:
            raise SystemExit(
                "Supervisor did not stop; inspect logs before forcing termination"
            )
        pidfile.unlink(missing_ok=True)
        alive = False
    if a.action in ("start", "restart") and not alive:
        logfile = open(state / (a.engine + ".log"), "ab", buffering=0)
        proc = subprocess.Popen(
            [
                sys.executable,
                "-u",
                str(ROOT / "tts_service.py"),
                "--engine",
                a.engine,
                "--timeout",
                str(a.timeout),
                "--threads",
                str(a.threads),
                "--backend",
                a.backend,
            ],
            stdin=subprocess.DEVNULL,
            stdout=logfile,
            stderr=logfile,
            start_new_session=True,
        )
        time.sleep(0.4)
        if proc.poll() is not None:
            raise SystemExit("Service failed to start; inspect " + str(logfile.name))
        pidfile.write_text(str(proc.pid))
        alive = True
        pid = proc.pid
    print(
        json.dumps(
            dict(
                engine=a.engine,
                running=bool(alive),
                pid=pid if alive else None,
                log=str(state / (a.engine + ".log")),
            )
        )
    )
    if a.action == "status" and alive:
        port = 3910 if a.engine == "chatterbox" else 3911
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=3) as r:
            print(r.read().decode())


if __name__ == "__main__":
    main()

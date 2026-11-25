"""SSH JSON worker adapter; no new ports, shell payloads or secrets in jobs."""

from __future__ import annotations

import hashlib
import json
import os
import shlex
import subprocess
import tempfile
import time
from pathlib import Path


class TransportError(RuntimeError):
    pass


class SSHWorker:
    def __init__(self, config):
        if not config["enabled"]:
            raise ValueError("Worker is disabled")
        self.config = config

    def argv(self, action):
        if action not in [
            "submit",
            "status",
            "cancel",
            "manifest",
            "download",
            "retry",
        ]:
            raise ValueError("Invalid protocol action")
        c = self.config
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
            "ConnectionAttempts=1",
            "-o",
            "ServerAliveInterval=5",
            "-o",
            "ServerAliveCountMax=2",
        ]
        if c.get("identity_file"):
            args += ["-i", c["identity_file"], "-o", "IdentitiesOnly=yes"]
        if c.get("port"):
            args += ["-p", str(c["port"])]
        args += [c["host"], shlex.join(c["command"] + [action])]
        return args

    def rpc(self, action, payload):
        try:
            r = subprocess.run(
                self.argv(action),
                input=json.dumps(payload).encode(),
                capture_output=True,
                timeout=20,
            )
        except (OSError, subprocess.TimeoutExpired) as e:
            raise TransportError(type(e).__name__) from None
        if r.returncode:
            raise TransportError("SSH_RPC_FAILED_" + str(r.returncode))
        if len(r.stdout) > 1024 * 1024:
            raise TransportError("SSH_RESPONSE_TOO_LARGE")
        try:
            return json.loads(r.stdout)
        except ValueError:
            raise TransportError("INVALID_WORKER_JSON") from None

    def download(self, job_id, role, destination, expected, on_tick=lambda: None):
        destination = Path(destination)
        if destination.exists() and self.checksum(destination) == expected:
            return
        part = destination.with_name("." + destination.name + ".part")
        identity = part.with_suffix(".identity")
        if not identity.exists() or identity.read_text() != expected:
            part.unlink(missing_ok=True)
            identity.write_text(expected)
        offset = part.stat().st_size if part.exists() else 0
        start = time.monotonic()
        with part.open("ab") as output, tempfile.TemporaryFile() as errors:
            proc = subprocess.Popen(
                self.argv("download"),
                stdin=subprocess.PIPE,
                stdout=output,
                stderr=errors,
            )
            try:
                proc.stdin.write(
                    json.dumps(
                        {"job_id": job_id, "role": role, "offset": offset}
                    ).encode()
                )
                proc.stdin.close()
                while proc.poll() is None:
                    on_tick()
                    if time.monotonic() - start > 120:
                        raise TransportError("TRANSFER_TIMEOUT")
                    time.sleep(0.1)
                if proc.returncode:
                    raise TransportError("TRANSFER_INTERRUPTED")
                output.flush()
                os.fsync(output.fileno())
            except BaseException:
                if proc.poll() is None:
                    proc.terminate()
                    proc.wait(timeout=5)
                raise
        if self.checksum(part) != expected:
            part.unlink(missing_ok=True)
            raise TransportError("TRANSFER_HASH_MISMATCH")
        part.replace(destination)
        identity.unlink(missing_ok=True)

    @staticmethod
    def checksum(path):
        h = hashlib.sha256()
        with Path(path).open("rb") as f:
            for b in iter(lambda: f.read(1024 * 1024), b""):
                h.update(b)
        return h.hexdigest()

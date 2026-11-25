"""Local CPU TTS supervisor. Model lives in a killable persistent child process."""

import argparse
import fcntl
import hashlib
import json
import math
import os
import select
import signal
import socket
import subprocess
import tempfile
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def log(event, **fields):
    print(
        json.dumps(dict(time=time.time(), event=event, **fields), ensure_ascii=False),
        flush=True,
    )


class WorkerFailure(RuntimeError):
    pass


class Supervisor:
    def __init__(
        self, command, startup_timeout=180, generation_timeout=300, resource_lock=None
    ):
        self.resource_lock = resource_lock
        self.command = command
        self.startup_timeout = startup_timeout
        self.generation_timeout = generation_timeout
        self.process = None
        self.state = "cold"
        self.restarts = 0
        self.lock = threading.Lock()
        self.stopping = threading.Event()
        self.buffer = b""

    def close_worker(self):
        p = self.process
        self.process = None
        if p:
            if p.poll() is None:
                try:
                    os.killpg(p.pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
                try:
                    p.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    os.killpg(p.pid, signal.SIGKILL)
                    p.wait(timeout=3)
            for stream in (p.stdin, p.stdout):
                stream.close()
        self.buffer = b""
        self.state = "stopped" if self.stopping.is_set() else "cold"

    def receive(self, timeout, cancelled=lambda: False):
        end = time.monotonic() + timeout
        while time.monotonic() < end:
            if self.stopping.is_set() or cancelled():
                raise WorkerFailure("cancelled")
            if b"\n" in self.buffer:
                line, self.buffer = self.buffer.split(b"\n", 1)
                return json.loads(line)
            p = self.process
            if p is None or p.poll() is not None:
                raise WorkerFailure("worker_exited")
            ready, _, _ = select.select(
                [p.stdout], [], [], min(0.2, max(0, end - time.monotonic()))
            )
            if ready:
                block = os.read(p.stdout.fileno(), 65536)
                if not block:
                    raise WorkerFailure("worker_pipe_closed")
                self.buffer += block
                if len(self.buffer) > 65536:
                    raise WorkerFailure("worker_protocol_overflow")
        raise WorkerFailure("timeout")

    def start(self, cancelled=lambda: False):
        if self.process and self.process.poll() is None:
            return
        self.close_worker()
        self.state = "loading"
        self.process = subprocess.Popen(
            self.command,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=None,
            start_new_session=True,
            bufsize=0,
        )
        log("worker_start", pid=self.process.pid)
        answer = self.receive(self.startup_timeout, cancelled)
        if answer.get("status") != "ready":
            raise WorkerFailure("worker_start_failed")
        self.state = "ready"
        self.identity = answer
        log("worker_ready", **answer)

    def generate(self, data, cancelled=lambda: False):
        if not self.lock.acquire(blocking=False):
            raise WorkerFailure("busy")
        cpu_lease = None
        if self.resource_lock:
            cpu_lease = open(self.resource_lock, "a")
            try:
                fcntl.flock(cpu_lease, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                cpu_lease.close()
                self.lock.release()
                raise WorkerFailure("busy") from None
        request_id = uuid.uuid4().hex
        started = time.monotonic()
        try:
            self.start(cancelled)
            self.state = "generating"
            log(
                "generation_start",
                request_id=request_id,
                pid=self.process.pid,
                characters=len(data.get("input", "")),
            )
            # Output path is chosen by the supervisor, never supplied by HTTP clients.
            with tempfile.TemporaryDirectory(prefix="tts-request-") as directory:
                output = Path(directory) / "speech.wav"
                payload = dict(data, output=str(output), request_id=request_id)
                self.process.stdin.write((json.dumps(payload) + "\n").encode())
                self.process.stdin.flush()
                answer = self.receive(
                    min(
                        self.generation_timeout,
                        data.get("inference_timeout", self.generation_timeout),
                    ),
                    cancelled,
                )
                if (
                    answer.get("request_id") != request_id
                    or answer.get("status") != "ok"
                ):
                    raise WorkerFailure("model_error")
                audio = output.read_bytes()
                if len(audio) < 44 or audio[:4] != b"RIFF" or audio[8:12] != b"WAVE":
                    raise WorkerFailure("invalid_audio")
            self.state = "ready"
            log(
                "generation_complete",
                request_id=request_id,
                elapsed=time.monotonic() - started,
                **{
                    k: v for k, v in answer.items() if k not in ("request_id", "status")
                },
            )
            return audio, answer
        except Exception as error:
            error.request_id = request_id
            self.restarts += 1
            self.close_worker()
            log(
                "generation_failed",
                request_id=request_id,
                error=type(error).__name__,
                reason=str(error),
                elapsed=time.monotonic() - started,
            )
            raise
        finally:
            if cpu_lease:
                cpu_lease.close()
            self.lock.release()

    def shutdown(self):
        self.stopping.set()
        with self.lock:
            self.close_worker()


def validate(data, engine, refs, backend="legacy"):
    if not isinstance(data, dict):
        raise ValueError("Expected JSON object")
    if data.get("model") not in (
        None,
        ("chatterbox-ptbr-v03" if backend == "ptbr-v03" else "chatterbox-multilingual")
        if engine == "chatterbox"
        else "Kokoro-82M",
    ):
        raise ValueError("Unsupported model for local engine")
    text = data.get("input")
    if not isinstance(text, str) or not text.strip() or len(text) > 1000:
        raise ValueError("input must contain 1..1000 characters")
    voice = data.get("voice", "default")
    import re

    if not isinstance(voice, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,80}", voice):
        raise ValueError("Invalid voice identifier")
    result = dict(input=text.strip(), voice=voice)
    for name, default, lower, upper in [
        ("speed", 1, 0.5, 2),
        ("exaggeration", 0.5, 0, 1),
        ("temperature", 0.8, 0.1, 1.5),
        ("cfg_weight", 0.5, 0, 1),
    ]:
        val = data.get(name, default)
        if (
            isinstance(val, bool)
            or not isinstance(val, (int, float))
            or not math.isfinite(val)
            or not lower <= val <= upper
        ):
            raise ValueError("Invalid " + name)
        result[name] = val
    if "seed" in data:
        if type(data["seed"]) is not int or not 0 <= data["seed"] < 2**32:
            raise ValueError("Invalid seed")
        result["seed"] = data["seed"]
    if engine == "chatterbox" and voice not in (
        "default",
        "local-default",
        "chatterbox",
    ):
        ref = (refs / (voice + ".wav")).resolve()
        if ref.parent != refs.resolve() or not ref.is_file():
            raise ValueError(
                "Voice reference not found inside authorized reference directory"
            )
        result["reference"] = str(ref)
        result["reference_sha256"] = hashlib.sha256(ref.read_bytes()).hexdigest()
        if data.get("reference_sha256") not in (None, result["reference_sha256"]):
            raise ValueError("Voice reference changed; retry with current hash")
    if engine == "kokoro" and voice not in (
        "default",
        "pm_alex",
        "pm_santa",
        "pf_dora",
    ):
        raise ValueError("Unsupported Portuguese Kokoro voice")
    if "inference_timeout" in data:
        value = data["inference_timeout"]
        if (
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not math.isfinite(value)
            or not 0.1 <= value <= 1800
        ):
            raise ValueError("Invalid inference timeout")
        result["inference_timeout"] = value
    if backend == "ptbr-v03":
        import sys

        sys.path.insert(0, "/home/lpao/Documents/ChatGPT/Autoshorts/src")
        from autoshorts.ptbr_v03 import intent, settings

        cfg = settings()
        if data.get("direction_version") != cfg["version"]:
            raise ValueError("Direction/model identity changed; refresh voice snapshot")
        result["direction_version"] = cfg["version"]
        result["intent"] = intent(result["input"], data.get("intent"))
        if "reference" not in result:
            raise ValueError(
                "PT-BR v0.3 requires the explicit approved voice reference"
            )
    return result


def run(engine, port, timeout, startup_timeout, threads, backend="legacy"):
    worker_python = Path.home() / "tts-lab" / ("venv-" + engine) / "bin/python"
    if backend == "ptbr-v03":
        import sys

        sys.path.insert(0, "/home/lpao/Documents/ChatGPT/Autoshorts/src")
        from autoshorts.ptbr_v03 import settings

        worker_python = Path(settings()["python"])
    command = [
        str(worker_python),
        "-u",
        str(Path(__file__).with_name("tts_worker.py")),
        "--engine",
        engine,
        "--threads",
        str(threads),
        "--backend",
        backend,
    ]
    supervisor = Supervisor(
        command, startup_timeout, timeout, Path(__file__).with_name("run") / "cpu.lock"
    )
    (Path(__file__).parent / "run").mkdir(exist_ok=True)
    refs = Path.home() / "tts-lab/referencias"

    class Handler(BaseHTTPRequestHandler):
        def setup(self):
            super().setup()
            self.connection.settimeout(10)

        def log_message(self, fmt, *args):
            pass

        def respond(self, code, body, kind="application/json", headers=None):
            if not isinstance(body, bytes):
                body = json.dumps(body).encode()
            try:
                self.send_response(code)
                self.send_header("Content-Type", kind)
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Connection", "close")
                for key, val in (headers or {}).items():
                    self.send_header(key, str(val))
                self.end_headers()
                self.wfile.write(body)
            except (TimeoutError, BrokenPipeError, ConnectionResetError):
                log("client_disconnected")

        def cancelled(self):
            try:
                ready, _, _ = select.select([self.connection], [], [], 0)
                return bool(
                    ready
                    and not self.connection.recv(
                        1, socket.MSG_PEEK | socket.MSG_DONTWAIT
                    )
                )
            except (ConnectionResetError, OSError):
                return True

        def do_GET(self):
            if self.path != "/health":
                return self.respond(404, {"error": "not_found"})
            self.respond(
                200,
                dict(
                    status=supervisor.state,
                    engine=engine,
                    backend=backend,
                    device="cpu",
                    worker_pid=supervisor.process.pid if supervisor.process else None,
                    restarts=supervisor.restarts,
                    generation_timeout=timeout,
                    threads=threads,
                    identity=getattr(supervisor, "identity", None),
                ),
            )

        def do_POST(self):
            if self.path != "/v1/audio/speech":
                return self.respond(404, {"error": "not_found"})
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 < length <= 32768:
                    return self.respond(413, {"error": "body_size"})
                data = validate(
                    json.loads(self.rfile.read(length)), engine, refs, backend
                )
            except (TimeoutError, ValueError, TypeError) as error:
                log(
                    "invalid_request",
                    engine=engine,
                    error=type(error).__name__,
                    reason=str(error),
                )
                return self.respond(
                    400, {"error": "invalid_request", "message": str(error)[:160]}
                )
            try:
                audio, metrics = supervisor.generate(data, self.cancelled)
                self.respond(
                    200,
                    audio,
                    "audio/wav",
                    {
                        "X-TTS-Engine": engine,
                        "X-TTS-Request-Id": metrics["request_id"],
                        "X-TTS-Generation-Seconds": metrics.get(
                            "generation_seconds", 0
                        ),
                        "X-TTS-Model-Version": metrics.get("model_version", "unknown"),
                    },
                )
            except WorkerFailure as error:
                code = (
                    429
                    if str(error) == "busy"
                    else 504
                    if str(error) == "timeout"
                    else 503
                )
                self.respond(
                    code,
                    {
                        "error": str(error),
                        "engine": engine,
                        "retryable": True,
                        "request_id": getattr(error, "request_id", None),
                    },
                )
            except Exception:
                self.respond(
                    503,
                    {"error": "generation_failed", "engine": engine, "retryable": True},
                )

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.daemon_threads = True

    # Shut down in another thread to avoid serve_forever deadlock.
    def stop(*_):
        supervisor.stopping.set()
        threading.Thread(target=server.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    log(
        "service_started",
        engine=engine,
        port=port,
        generation_timeout=timeout,
        threads=threads,
    )
    try:
        server.serve_forever(poll_interval=0.2)
    finally:
        supervisor.shutdown()
        server.server_close()
        log("service_stopped", engine=engine)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--engine", choices=["chatterbox", "kokoro"], default="chatterbox"
    )
    parser.add_argument("--port", type=int)
    parser.add_argument("--timeout", type=float, default=300)
    parser.add_argument("--startup-timeout", type=float, default=180)
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--backend", choices=["legacy", "ptbr-v03"], default="legacy")
    args = parser.parse_args()
    if args.timeout <= 0 or args.startup_timeout <= 0 or args.threads < 1:
        parser.error("limits must be positive")
    run(
        args.engine,
        args.port or (3910 if args.engine == "chatterbox" else 3911),
        args.timeout,
        args.startup_timeout,
        args.threads,
        args.backend,
    )

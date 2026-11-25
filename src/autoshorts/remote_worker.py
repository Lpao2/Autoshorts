"""Private SSH worker protocol. Execution journals are not a scheduler.

Commands are fixed in worker configuration; jobs contain only registered aliases."""

from __future__ import annotations

import argparse
import fcntl
import hashlib
import json
import os
import signal
import subprocess
import sys
import time
from pathlib import Path

from autoshorts.production_contract import canonical, digest, identifier, validate_job


class Cancelled(Exception):
    pass


def atomic(path, data):
    temp = path.with_name("." + path.name + ".part")
    with temp.open("wb") as f:
        f.write(canonical(data))
        f.flush()
        os.fsync(f.fileno())
    temp.replace(path)


def checksum(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def process_start(pid):
    try:
        fields = Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()
        return None if fields[0] == "Z" else fields[19]
    except OSError:
        return None


def alive(state):
    pid = state.get("pid")
    return bool(pid and process_start(pid) == state.get("process_start"))


class Worker:
    def __init__(self, config_path):
        self.config_path = Path(config_path).resolve(strict=True)
        self.config = json.loads(self.config_path.read_text())
        if self.config.get("schema_version") != 1:
            raise ValueError("Unsupported worker config")
        self.root = Path(self.config["spool"]).resolve()
        self.root.mkdir(parents=True, exist_ok=True, mode=0o700)

    def directory(self, job_id):
        return self.root / identifier(job_id)

    def state(self, d):
        try:
            return json.loads((d / "status.json").read_text())
        except FileNotFoundError:
            return {"status": "NOT_FOUND"}

    def cleanup_command(self, state):
        pid = state.get("command_pid")
        if pid and process_start(pid) == state.get("command_start"):
            try:
                os.killpg(pid, signal.SIGTERM)
            except ProcessLookupError:
                return
            end = time.monotonic() + 3
            while (
                process_start(pid) == state.get("command_start")
                and time.monotonic() < end
            ):
                time.sleep(0.1)
            if process_start(pid) == state.get("command_start"):
                try:
                    os.killpg(pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass

    def allow_qa_retry(self, job_id):
        d = self.directory(job_id)
        with (d / "submit.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            state = self.state(d)
            if (
                state.get("status") != "FAILED"
                or alive(state)
                or state.get("stage") != "speech_qa"
                or state.get("render_executions", 0)
                or "narration" not in state.get("completed_stages", [])
            ):
                raise ValueError(
                    "Only failed pre-render speech QA can be explicitly retried"
                )
            state["retryable"] = True
            state["operator_qa_retry"] = True
            atomic(d / "status.json", state)
            return state

    def submit(self, spec):
        spec = validate_job(spec)
        if spec["worker_id"] != self.config["worker_id"]:
            raise ValueError("Worker identity mismatch")
        if self.config.get("channel_sources") is not None:
            allowed = self.config["channel_sources"].get(spec["channel_id"], [])
            expected = self.config.get("youtube_targets", {}).get(spec["channel_id"])
            if (
                spec["parameters"]["source"] not in allowed
                or spec["youtube_channel_id"] != expected
            ):
                raise ValueError(
                    "Source is not registered for this destination channel"
                )
        sources = (
            self.config["bundles"]
            if spec["parameters"]["mode"] == "reuse"
            else self.config["templates"]
        )
        if spec["parameters"]["source"] not in sources:
            raise ValueError("Source alias is not registered")
        if spec["parameters"].get("script"):
            from autoshorts.script_handoff import resolve_voice

            profiles = json.loads(
                (Path(self.config["machine_root"]) / "canal/vozes.json").read_text()
            )
            resolve_voice(spec["parameters"]["script"], self.config, profiles)
        d = self.directory(spec["job_id"])
        d.mkdir(exist_ok=True, mode=0o700)
        with (d / "submit.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if (d / "job.json").exists():
                if (d / "job.json").read_bytes() != canonical(spec):
                    raise ValueError("Job ID has different immutable specification")
            else:
                atomic(d / "job.json", spec)
            state = self.state(d)
            if state.get("status") in ["DONE", "CANCELLED"] or alive(state):
                return state
            if (d / "cancel").exists():
                atomic(
                    d / "status.json",
                    dict(
                        status="CANCELLED",
                        job_id=spec["job_id"],
                        heartbeat_at=time.time(),
                        executions=state.get("executions", 0),
                    ),
                )
                return self.state(d)
            if state.get("status") == "FAILED" and not state.get("retryable", False):
                return state
            if "recipe" in spec["parameters"] and state.get("render_executions", 0) and "render" not in state.get("completed_stages", []):
                # A render may already have run when a worker disappeared. Require inspection.
                self.cleanup_command(state)
                atomic(d / "status.json", {**state, "status": "FAILED", "retryable": False, "error_code": "UNCERTAIN_RENDER", "heartbeat_at": time.time()})
                return self.state(d)
            self.cleanup_command(state)
            log = (d / "worker.log").open("ab", buffering=0)
            command = [
                sys.executable,
                "-m",
                "autoshorts.remote_worker",
                "--config",
                str(self.config_path),
                "run",
                "--job-id",
                spec["job_id"],
            ]
            if self.config.get("use_systemd"):
                env = dict(os.environ)
                env.setdefault("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}")
                env.setdefault(
                    "DBUS_SESSION_BUS_ADDRESS",
                    "unix:path=" + env["XDG_RUNTIME_DIR"] + "/bus",
                )
                unit = "autoshorts-3d-job-" + digest(spec)[:20]
                subprocess.run(
                    [
                        "systemd-run",
                        "--user",
                        "--quiet",
                        "--collect",
                        "--unit=" + unit,
                        "--property=Type=exec",
                        "--property=KillMode=control-group",
                        "--property=TimeoutStopSec=10",
                        "--property=RuntimeMaxSec=" + str(spec["timeout_seconds"] + 60),
                        "--property=UMask=0077",
                        "--property=StandardOutput=append:" + str(d / "worker.log"),
                        "--property=StandardError=append:" + str(d / "worker.log"),
                        *command,
                    ],
                    check=True,
                    capture_output=True,
                    timeout=10,
                    env=env,
                )
                pid = int(
                    subprocess.check_output(
                        [
                            "systemctl",
                            "--user",
                            "show",
                            unit,
                            "--property=MainPID",
                            "--value",
                        ],
                        env=env,
                        timeout=5,
                    )
                )
                if pid < 1:
                    raise RuntimeError("Worker unit did not start")
            else:
                p = subprocess.Popen(
                    command,
                    stdin=subprocess.DEVNULL,
                    stdout=log,
                    stderr=log,
                    start_new_session=True,
                )
                pid = p.pid
            state = dict(
                status="STARTING",
                job_id=spec["job_id"],
                pid=pid,
                process_start=process_start(pid),
                executions=state.get("executions", 0),
                heartbeat_at=time.time(),
            )
            if "recipe" in spec["parameters"]:
                prior = self.state(d)
                for key in ("completed_stages", "render_executions", "work_dir"):
                    if key in prior:
                        state[key] = prior[key]
            atomic(d / "status.json", state)
            return state

    def status(self, job_id):
        d = self.directory(job_id)
        s = self.state(d)
        if s.get("status") in ["RUNNING", "STARTING"] and not alive(s):
            return {**s, "status": "INTERRUPTED", "retryable": True}
        if "heartbeat_at" in s:
            s["heartbeat_age_seconds"] = max(0, time.time() - s["heartbeat_at"])
        return s

    def cancel(self, job_id):
        d = self.directory(job_id)
        d.mkdir(exist_ok=True, mode=0o700)
        (d / "cancel").touch(mode=0o600)
        s = self.state(d)
        if s.get("status") in ["DONE", "CANCELLED"]:
            return s
        if (
            alive(s)
            and time.time() - s.get("heartbeat_at", 0) > 15
            and self.config.get("use_systemd")
        ):
            # Bound cancellation even if the heartbeat loop is stuck.
            job = json.loads((d / "job.json").read_text())
            unit = "autoshorts-3d-job-" + digest(job)[:20]
            env = dict(os.environ)
            env.setdefault("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}")
            env.setdefault(
                "DBUS_SESSION_BUS_ADDRESS",
                "unix:path=" + env["XDG_RUNTIME_DIR"] + "/bus",
            )
            subprocess.run(
                ["systemctl", "--user", "stop", "--no-block", unit],
                check=True,
                capture_output=True,
                timeout=5,
                env=env,
            )
        if not alive(s):
            self.cleanup_command(s)
            # A cancelled job is never relaunched by submit.
            atomic(
                d / "status.json",
                {**s, "status": "CANCELLED", "heartbeat_at": time.time()},
            )
        return self.state(d)

    def bundle(self, job_id):
        s = self.status(job_id)
        if s.get("status") != "DONE":
            raise ValueError("Job has no completed outputs")
        root = Path(s["bundle"])
        manifest = json.loads((root / "manifest.json").read_text())
        if checksum(root / "manifest.json") != s["manifest_sha256"]:
            raise ValueError("Manifest changed after completion")
        return root, manifest

    def download(self, job_id, role, offset):
        root, m = self.bundle(job_id)
        name = "manifest.json" if role == "manifest" else m["output_files"].get(role)
        if not name or Path(name).name != name:
            raise ValueError("Invalid artifact role")
        path = root / name
        if path.is_symlink() or not 0 <= offset <= path.stat().st_size:
            raise ValueError("Invalid artifact/offset")
        with path.open("rb") as f:
            f.seek(offset)
            for chunk in iter(lambda: f.read(256 * 1024), b""):
                sys.stdout.buffer.write(chunk)

    def run(self, job_id):
        d = self.directory(job_id)
        spec = validate_job(json.loads((d / "job.json").read_text()))
        s = self.state(d)
        # Submit owns this lock until STARTING is durable; avoid journal races.
        with (d / "submit.lock").open("a") as gate:
            fcntl.flock(gate, fcntl.LOCK_EX)
        with (self.root / "render.lock").open("a") as lease:
            try:
                fcntl.flock(lease, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                atomic(
                    d / "status.json",
                    {
                        **s,
                        "status": "FAILED",
                        "retryable": True,
                        "error_code": "WORKER_BUSY",
                        "heartbeat_at": time.time(),
                    },
                )
                return
            # Per-job lock prevents two orphan runners from executing after
            # simultaneous retries.
            with (d / "execution.lock").open("a") as job_lock:
                try:
                    fcntl.flock(job_lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                except BlockingIOError:
                    return
                s = self.state(d)
                if s.get("status") == "DONE":
                    return
                executions = s.get("executions", 0) + 1
                self.s = {
                    **s,
                    "status": "RUNNING",
                    "pid": os.getpid(),
                    "process_start": process_start(os.getpid()),
                    "executions": executions,
                    "started_at": time.time(),
                    "heartbeat_at": time.time(),
                    "stage": "prepare",
                }
                self.d = d
                self.deadline = time.monotonic() + spec["timeout_seconds"]
                self.retryable = True

                def sig(*_):
                    raise Cancelled()

                signal.signal(signal.SIGTERM, sig)
                signal.signal(signal.SIGINT, sig)
                try:
                    self.heartbeat()
                    if spec["parameters"]["mode"] == "reuse":
                        bundle = self.reuse(spec)
                    else:
                        bundle = self.render(spec)
                    if (d / "cancel").exists():
                        raise Cancelled()
                    self.s.update(
                        status="DONE",
                        stage="done",
                        bundle=str(bundle),
                        manifest_sha256=checksum(bundle / "manifest.json"),
                        completed_at=time.time(),
                    )
                except Cancelled:
                    self.s.update(
                        status="CANCELLED", stage="cancelled", retryable=False
                    )
                except Exception as e:
                    self.s.update(
                        status="FAILED",
                        error_code=type(e).__name__,
                        retryable=self.retryable,
                    )
                    print(
                        json.dumps(
                            {
                                "event": "stage_failed",
                                "stage": self.s.get("stage"),
                                "error_type": type(e).__name__,
                            }
                        ),
                        flush=True,
                    )
                finally:
                    self.heartbeat()

    def heartbeat(self):
        self.s["heartbeat_at"] = time.time()
        atomic(self.d / "status.json", self.s)

    def check(self):
        if (self.d / "cancel").exists():
            raise Cancelled()
        if time.monotonic() > self.deadline:
            raise TimeoutError("Job deadline")

    def command(self, stage, args, cwd=None, permanent=False):
        self.check()
        self.s["stage"] = stage
        self.heartbeat()
        self.retryable = not permanent
        proc = subprocess.Popen(
            args,
            cwd=cwd,
            stdin=subprocess.DEVNULL,
            stdout=None,
            stderr=None,
            start_new_session=True,
        )
        self.s.update(command_pid=proc.pid, command_start=process_start(proc.pid))
        self.heartbeat()
        try:
            while proc.poll() is None:
                self.check()
                self.heartbeat()
                time.sleep(0.5)
            if proc.returncode:
                raise RuntimeError("Stage command failed")
        except BaseException:
            if proc.poll() is None:
                os.killpg(proc.pid, signal.SIGTERM)
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    os.killpg(proc.pid, signal.SIGKILL)
                    proc.wait(timeout=5)
            raise
        finally:
            self.s.pop("command_pid", None)
            self.s.pop("command_start", None)
            self.heartbeat()

    def reuse(self, spec):
        source = Path(self.config["bundles"][spec["parameters"]["source"]]).resolve(
            strict=True
        )
        m = json.loads((source / "manifest.json").read_text())
        if any(
            m.get(k) != spec[k] for k in ["job_id", "channel_id", "youtube_channel_id"]
        ):
            raise ValueError("Reused bundle destination mismatch")
        self.verify(source, m)
        self.s["render_executions"] = 0
        return source

    def verify(self, root, m):
        if (
            m.get("schema_version") != 1
            or m.get("status") != "validated"
            or m.get("quality_result", {}).get("passed") is not True
        ):
            raise ValueError("Invalid bundle")
        for role, name in m["output_files"].items():
            if (
                Path(name).name != name
                or not identifier(name)
                or (root / name).is_symlink()
                or checksum(root / name) != m["checksums"][role]
            ):
                raise ValueError("Artifact checksum mismatch")

    def render(self, spec):
        if "recipe" in spec["parameters"]:
            from autoshorts.recipe_worker import render_recipe

            return render_recipe(self, spec)
        import shutil

        node = self.config.get("node", "node")
        if not shutil.which(node):
            self.retryable = False
            raise FileNotFoundError("Configured Node executable is unavailable")

        machine = Path(self.config["machine_root"]).resolve()
        source = Path(self.config["templates"][spec["parameters"]["source"]]).resolve(
            strict=True
        )
        # Never render into the registered source or published pilot.
        work = machine / "videos" / ("worker-" + spec["job_id"])
        self.s["work_dir"] = str(work)
        self.heartbeat()
        marker = work / "worker-spec.sha256"
        if work.exists() and (
            not marker.exists() or marker.read_text() != digest(spec)
        ):
            raise ValueError("Work directory belongs to another input")
        if not work.exists():
            import tempfile

            stage = Path(
                tempfile.mkdtemp(prefix="." + work.name + "-", dir=work.parent)
            )
            try:
                (stage / "worker-spec.sha256").write_text(digest(spec))
                (stage / "testes").mkdir()
                shutil.copy2(source / "cena.js", stage / "cena.js")
                if (
                    not spec["parameters"].get("script")
                    and (source / "narracao").is_dir()
                ):
                    shutil.copytree(source / "narracao", stage / "narracao")
                script = json.loads((source / "roteiro.json").read_text())
                script["voz"].pop("alinhamento", None)
                script["voz"].update(acelerar="auto", limiteAceleracao=1.05)
                # A fixed, reviewed recipe: captions remain original; only the technical
                # phrase changes speech preparation.
                if len(script["frases"]) != 14:
                    raise ValueError("Template recipe expects fourteen phrases")
                script["frases"][8].update(
                    exaggeration=0.35,
                    temperature=0.65,
                    cfg_weight=0.5,
                    seed=42,
                    preparacaoTexto={
                        "ativar": True,
                        "pronuncias": {"Torque": "Tórque", "torque": "tórque"},
                    },
                )
                atomic(stage / "roteiro.json", script)
                metadata = json.loads((source / "metadata.json").read_text())
                metadata.update(
                    title="[P0.3 teste] Engrenagens — produção remota",
                    privacy_status="private",
                    publish_at=None,
                )
                package = spec["parameters"].get("script")
                if package:
                    from autoshorts.script_handoff import adapt, resolve_voice

                    profiles = json.loads((machine / "canal/vozes.json").read_text())
                    voice = resolve_voice(package, self.config, profiles)
                    script, code, metadata = adapt(
                        package,
                        script,
                        (source / "cena.js").read_text(),
                        metadata,
                        voice,
                    )
                    # A new script starts without inherited narration cache or timing.
                    if (stage / "narracao").exists():
                        shutil.rmtree(stage / "narracao")
                    atomic(stage / "roteiro.json", script)
                    (stage / "cena.js").write_text(code)
                    atomic(stage / "script-input.json", package)
                    self.s["script_id"] = package["script_id"]
                    self.s["plan_id"] = package["plan_id"]
                atomic(stage / "metadata.json", metadata)
                stage.rename(work)
            finally:
                if stage.exists():
                    shutil.rmtree(stage)
        helpers = Path(self.config["helpers"])
        py = self.config["asr_python"]
        render = [node, str(machine / "motor/render.js"), str(work)]
        # Completed stages are kept; only an explicit worker restart resumes failed
        # stages.
        completed = set(self.s.get("completed_stages", []))

        def step(name, args, permanent=False):
            if name not in completed:
                self.command(name, args, cwd=machine, permanent=permanent)
                completed.add(name)
                self.s["completed_stages"] = sorted(completed)
                self.heartbeat()

        if self.config.get("tts_control"):
            self.command(
                "tts_service",
                [
                    "python3",
                    self.config["tts_control"],
                    "start",
                    "--engine",
                    json.loads((work / "roteiro.json").read_text())["voz"]["motor"],
                    "--timeout",
                    "300",
                    "--threads",
                    "4",
                ],
            )
        voice = json.loads((work / "roteiro.json").read_text())["voz"]
        if voice.get("fallback") and self.config.get("tts_control"):
            self.command(
                "tts_fallback_service",
                [
                    "python3",
                    self.config["tts_control"],
                    "start",
                    "--engine",
                    "kokoro",
                    "--timeout",
                    "300",
                    "--threads",
                    "4",
                ],
            )
        step("scene_check", [node, "--check", str(work / "cena.js")], True)
        step("narration", render + ["--so-narracao", "--sem-painel"])
        step("speech_qa", [py, str(helpers / "validar_narracao.py"), str(work)], True)
        script = json.loads((work / "roteiro.json").read_text())
        step(
            "caption_alignment",
            [py, "-m", "autoshorts.speech_alignment", str(work)],
            True,
        )
        script["voz"]["alinhamento"] = "testes/qa-alinhamento.json"
        atomic(work / "roteiro.json", script)
        self.s["render_executions"] = self.s.get("render_executions", 0) + (
            0 if "render" in completed else 1
        )
        step("render", render + ["--sem-painel", "--guardar-audio"])
        step(
            "mixed_speech_qa",
            [py, str(helpers / "validar_fala_mix.py"), str(work)],
            True,
        )
        step("video_qa", [py, str(helpers / "validar_video.py"), str(work)], True)
        step(
            "package",
            [
                sys.executable,
                str(helpers / "exportar_entrega.py"),
                str(work),
                "--job-id",
                spec["job_id"],
                "--channel-id",
                spec["channel_id"],
                "--youtube-channel-id",
                spec["youtube_channel_id"],
                "--topic-id",
                spec["parameters"]
                .get("script", {})
                .get("plan_id", spec["parameters"]["source"]),
                "--worker-id",
                self.config["worker_id"],
            ],
            True,
        )
        bundle = work / "entrega"
        m = json.loads((bundle / "manifest.json").read_text())
        self.verify(bundle, m)
        return bundle


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True, type=Path)
    parser.add_argument(
        "action",
        choices=["submit", "status", "cancel", "manifest", "download", "run", "retry"],
    )
    parser.add_argument("--job-id")
    parser.add_argument("--role")
    parser.add_argument("--offset", type=int, default=0)
    args = parser.parse_args()
    os.umask(0o077)
    worker = Worker(args.config)
    try:
        if args.action == "run":
            worker.run(identifier(args.job_id))
            return
        raw = sys.stdin.buffer.read(65537)
        if len(raw) > 65536:
            raise ValueError("Request exceeds limit")
        payload = json.loads(raw or "{}")
        if args.action == "submit":
            result = worker.submit(payload)
        else:
            job_id = identifier(payload.get("job_id"))
            if args.action == "retry":
                result = worker.allow_qa_retry(job_id)
            elif args.action == "status":
                result = worker.status(job_id)
            elif args.action == "cancel":
                result = worker.cancel(job_id)
            elif args.action == "manifest":
                result = worker.bundle(job_id)[1]
            else:
                worker.download(job_id, payload.get("role"), payload.get("offset", 0))
                return
        print(json.dumps(result, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error_code": type(e).__name__}), file=sys.stderr)
        raise SystemExit(2) from None


if __name__ == "__main__":
    main()

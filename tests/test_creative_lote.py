import json
import subprocess
from pathlib import Path

import pytest

from autoshorts.creative import desktop_commands as desktop
from autoshorts.creative.remote.apply_brief import apply_brief
from autoshorts.creative.remote.queue_mark import queue_mark
from autoshorts.creative.remote.queue_read import queue_read

PNG = b"\x89PNG\r\n\x1a\nsynthetic test fixture"


class Bridge:
    def __init__(self, tmp_path, monkeypatch, count, failure=None):
        self.root = tmp_path
        self.failure = failure
        self.current = None
        self.generation_calls = []
        self.rows = [
            {
                "id": str(i + 1) * 24,
                "brief": f"Synthetic scene {i}",
                "movimento": f"Synthetic movement {i}",
                "state": "PENDING",
            }
            for i in range(count)
        ]
        (tmp_path / "fila").mkdir()
        self.queue_path = tmp_path / "fila/01-test.json"
        self.queue_path.write_text(json.dumps(self.rows))
        self.config = tmp_path / "config.json"
        self.config.write_text('{"seed": 42, "safe_mode": true, "duration": "15s"}')
        monkeypatch.setattr(Path, "home", lambda: tmp_path)
        monkeypatch.setattr(desktop, "modelo", lambda args: 0)
        monkeypatch.setattr(desktop, "remote_helper", self.helper)
        monkeypatch.setattr(desktop, "run_video_job", self.generate)
        monkeypatch.setattr(desktop.subprocess, "run", self.run)

    def helper(self, module, *args, payload=None):
        if module == "queue_read":
            return subprocess.CompletedProcess(
                [], 0, stdout=json.dumps(queue_read(self.root, args[0], int(args[1])))
            )
        if module == "apply_brief":
            self.current = next(
                i
                for i, b in enumerate(self.rows)
                if b["brief"] == payload["prompt_inicial"]
            )
            if self.current == 0 and self.failure == "apply":
                return subprocess.CompletedProcess(
                    [], 255, stderr="SSH fixture denied: " + payload["prompt_inicial"]
                )
            apply_brief(self.config, payload)
        elif module == "queue_mark":
            queue_mark(self.root, args[0], args[1], payload)
        else:
            raise AssertionError(module)
        return subprocess.CompletedProcess([], 0, stdout="{}", stderr="")

    def generate(self, remote, marker, *, private_values=()):
        assert "--only-images" in remote and marker == "IMAGE_READY"
        self.generation_calls.append(self.current)
        if self.current == 0 and self.failure == "generation":
            desktop.remote_failure(
                "Geração remota",
                subprocess.CompletedProcess(
                    [], 1, stderr="Generation fixture error: " + self.rows[0]["brief"]
                ),
                private_values,
            )
            return 1, None
        return 0, "/srv/autoshorts/data/creative/01-test/" + str(self.current + 1) * 24

    def run(self, args, **kwargs):
        command = args[-1]
        if "autoshorts.creative.library" in command:
            return subprocess.CompletedProcess(
                [], 0, stdout=json.dumps({"queued": len(self.rows)}), stderr=""
            )
        if command.startswith("cat "):
            if self.current == 0 and self.failure == "download":
                return subprocess.CompletedProcess(
                    [], 1, stderr=b"Download fixture error"
                )
            kwargs["stdout"].write(PNG)
            return subprocess.CompletedProcess([], 0, stderr=b"")
        raise AssertionError("Unexpected call, including xdg-open with --manter")


def test_successful_batch_creates_png_manifest_and_marks_used(
    tmp_path, monkeypatch, capsys
):
    bridge = Bridge(tmp_path, monkeypatch, 1)
    assert desktop.lote(["01-test", "1", "--manter"]) == 0
    root = tmp_path / "autoshorts-review/01-test"
    files = list(root.glob("*.png"))
    assert len(files) == 1 and files[0].read_bytes() == PNG
    manifest = (root / "manifesto.txt").read_text()
    assert files[0].name in manifest and bridge.rows[0]["id"] in manifest
    assert json.loads(bridge.queue_path.read_text())[0]["state"] == "USED"
    assert "Synthetic scene 0" in capsys.readouterr().out
    config = json.loads(bridge.config.read_text())
    assert config["seed"] == 42 and config["duration"] == "15s" and config["safe_mode"]


@pytest.mark.parametrize("failure", ["apply", "generation", "download"])
def test_failed_item_reports_stderr_continues_and_marks_per_item(
    tmp_path,
    monkeypatch,
    capsys,
    failure,
):
    bridge = Bridge(tmp_path, monkeypatch, 3, failure)
    assert desktop.lote(["01-test", "3", "--manter"]) == 1
    assert [b["state"] for b in json.loads(bridge.queue_path.read_text())] == [
        "FAILED",
        "USED",
        "USED",
    ]
    output = capsys.readouterr()
    assert "fixture" in output.err
    assert "Synthetic scene 0" not in output.err
    assert bridge.generation_calls[-2:] == [1, 2]
    root = tmp_path / "autoshorts-review/01-test"
    assert len(list(root.glob("*.png"))) == 2
    assert not list(root.glob("*.part"))
    assert len((root / "manifesto.txt").read_text().splitlines()) == 2


def test_generation_stderr_is_captured_redacted_and_truncated(
    tmp_path, monkeypatch, capsys
):
    executable = tmp_path / "fake-generator"
    executable.write_text(
        "#!/usr/bin/env python3\nimport sys\n"
        'sys.stderr.write("x"*5000 + "\\nBearer TOPSECRET\\nPRIVATE BRIEF\\nBoom")\n'
        "raise SystemExit(1)\n"
    )
    executable.chmod(0o700)
    monkeypatch.setattr(desktop, "SSH", [])
    assert desktop.run_video_job(
        str(executable), "IMAGE_READY", private_values=("PRIVATE BRIEF",)
    ) == (1, None)
    err = capsys.readouterr().err
    assert len(err) < 1300 and "Boom" in err
    assert "PRIVATE BRIEF" not in err and "TOPSECRET" not in err


@pytest.mark.parametrize("count", ["0", "21"])
def test_batch_bounds_checked_before_ssh(count):
    with pytest.raises(SystemExit):
        desktop.lote(["01-test", count, "--manter"])

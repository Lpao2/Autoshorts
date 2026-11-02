import io
import json
from types import SimpleNamespace

from autoshorts.creative.desktop_commands import UPDATE, prompt, video


def test_prompt_text_uses_stdin_not_shell(monkeypatch):
    calls = []

    def run(args, **kwargs):
        calls.append((args, kwargs))
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr("autoshorts.creative.desktop_commands.subprocess.run", run)
    text = 'Cena "com aspas"; $(touch /tmp/never); `id`\nSegunda linha'
    assert prompt([text]) == 0
    args, kwargs = calls[0]
    assert text not in args[-1]
    assert json.loads(kwargs["input"])["text"] == text


def test_prompt_without_text_opens_remote_nano(monkeypatch):
    calls = []
    monkeypatch.setattr(
        "autoshorts.creative.desktop_commands.subprocess.run",
        lambda args, **kwargs: calls.append(args) or SimpleNamespace(returncode=0),
    )
    assert prompt([]) == 0
    assert "-t" in calls[0]
    assert calls[0][-1] == "nano /srv/autoshorts/config/creative.test.json"


def test_remote_update_preserves_other_fields_and_backup(tmp_path, monkeypatch):
    config = tmp_path / "config.json"
    original = {"prompt_inicial": "old", "diretrizes": "keep", "audio": True}
    config.write_text(json.dumps(original))
    text = 'New "quoted"\nmultiline'
    monkeypatch.setattr(
        "sys.stdin", io.StringIO(json.dumps({"field": "prompt_inicial", "text": text}))
    )
    code = UPDATE.replace("/srv/autoshorts/config/creative.test.json", str(config))
    exec(compile(code, "<remote-update-test>", "exec"), {})
    result = json.loads(config.read_text())
    assert result == {**original, "prompt_inicial": text}
    assert json.loads(config.with_suffix(".json.bak").read_text()) == original
    assert config.stat().st_mode & 0o777 == 0o600


def test_video_without_per_job_cap_and_optional_budget(monkeypatch):
    calls = []
    monkeypatch.setattr(
        "autoshorts.creative.desktop_commands.run_video_job",
        lambda remote: (
            calls.append(remote) or (0, "/srv/autoshorts/data/creative/" + "a" * 24)
        ),
    )
    opened = []
    monkeypatch.setattr(
        "autoshorts.creative.desktop_commands.download_and_open",
        lambda folder: opened.append(folder) or 0,
    )
    monkeypatch.setattr(
        "autoshorts.creative.desktop_commands.subprocess.run",
        lambda args, **kwargs: calls.append(args[-1]) or SimpleNamespace(returncode=0),
    )
    assert video([]) == 0
    assert len(calls) == 1 and len(opened) == 1
    assert "--run" in calls[0] and "--confirm-cost" not in calls[0]
    assert video(["--planejar"]) == 0
    assert "--run" not in calls[1]
    assert len(opened) == 1
    assert video(["1.20"]) == 0
    assert "--confirm-cost 1.20" in calls[2]


def test_failed_generation_never_opens_old_video(monkeypatch):
    monkeypatch.setattr(
        "autoshorts.creative.desktop_commands.run_video_job",
        lambda remote: (2, None),
    )

    def unexpected(*args):
        raise AssertionError("Must not open or download on failure")

    monkeypatch.setattr(
        "autoshorts.creative.desktop_commands.download_and_open",
        unexpected,
    )
    assert video([]) == 2


def test_download_validates_checksum_before_opening(tmp_path, monkeypatch):
    import hashlib
    from pathlib import Path

    from autoshorts.creative.desktop_commands import download_and_open

    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    raw = b"fake-video-for-test"
    checksum = hashlib.sha256(raw).hexdigest()
    calls = []

    def run(args, **kwargs):
        calls.append(args)
        if args[0] == "ssh":
            return SimpleNamespace(
                returncode=0,
                stdout=json.dumps(
                    {
                        "name": "video-original.mp4",
                        "sha256": checksum,
                    }
                ),
            )
        if args[0] == "scp":
            Path(args[-1]).write_bytes(raw)
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr("autoshorts.creative.desktop_commands.subprocess.run", run)
    folder = "/srv/autoshorts/data/creative/" + "a" * 24
    assert download_and_open(folder) == 0
    assert calls[-1][0] == "xdg-open"
    calls.clear()
    assert download_and_open(folder) == 0
    assert not any(call[0] == "scp" for call in calls)  # Reuse verified local copy.


def test_bad_checksum_never_opens_player(tmp_path, monkeypatch):
    from pathlib import Path

    from autoshorts.creative.desktop_commands import download_and_open

    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    calls = []

    def run(args, **kwargs):
        calls.append(args)
        if args[0] == "ssh":
            return SimpleNamespace(
                returncode=0,
                stdout=json.dumps(
                    {
                        "name": "video-original.mp4",
                        "sha256": "0" * 64,
                    }
                ),
            )
        if args[0] == "scp":
            Path(args[-1]).write_bytes(b"incorrect")
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr("autoshorts.creative.desktop_commands.subprocess.run", run)
    assert download_and_open("/srv/autoshorts/data/creative/" + "a" * 24) == 2
    assert not any(call[0] == "xdg-open" for call in calls)
    assert not list(tmp_path.rglob("*.part"))

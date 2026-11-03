import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from autoshorts import execution, privacy_runtime


def server(monkeypatch, enabled):
    monkeypatch.setattr(
        execution.socket, "gethostname", lambda: "autotech" if enabled else "desktop"
    )
    monkeypatch.setattr(execution.Path, "is_file", lambda self: True)
    monkeypatch.delenv("AUTOSHORTS_EXECUTION", raising=False)


def test_pc_keeps_remote_even_with_local_repo(monkeypatch):
    server(monkeypatch, False)
    assert execution.mode() == "remote"
    assert execution.shell_argv("echo ok")[0] == "ssh"
    assert execution.transfer_argv("/source", "/target")[0] == "scp"


def test_server_generation_transport_and_copy_are_local(monkeypatch):
    from autoshorts.creative import desktop_commands as d

    server(monkeypatch, True)
    monkeypatch.setattr(d, "SSH", execution.prefix())
    seen = []
    monkeypatch.setattr(
        d.subprocess,
        "run",
        lambda argv, **kw: seen.append(argv) or SimpleNamespace(returncode=0),
    )
    assert d.sortear(["--modelo", "01-test"]) == 0
    assert seen[0][:2] == ["bash", "-c"] and "ssh" not in seen[0]
    assert execution.transfer_argv("/source", "/target") == [
        "cp",
        "--",
        "/source",
        "/target",
    ]


def test_captions_shell_uses_same_local_decision(monkeypatch):
    server(monkeypatch, True)
    seen = []
    monkeypatch.setattr(
        execution.subprocess,
        "run",
        lambda argv, **kw: seen.append(argv) or SimpleNamespace(returncode=0),
    )
    assert execution.main(["--shell", "printf neutral"]) == 0
    assert seen == [["bash", "-c", "printf neutral"]]
    source = (Path(__file__).parents[1] / "deploy/commands/legenda.sh").read_text()
    assert "autoshorts.execution --shell" in source
    assert "ssh servidor" not in source


def test_chat_uses_same_local_decision(monkeypatch):
    from autoshorts import chat

    server(monkeypatch, True)
    seen = []
    monkeypatch.setattr(
        chat.subprocess,
        "run",
        lambda argv, **kw: seen.append(argv) or SimpleNamespace(stdout="neutral reply"),
    )
    assert chat.responder(["hello"], "neutral fictional persona") == "neutral reply"
    assert seen[0][:2] == ["bash", "-c"] and "ssh" not in seen[0]


def test_screenshot_without_desktop_and_fallback(tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    monkeypatch.setenv("XDG_STATE_HOME", str(tmp_path / "state"))
    path = privacy_runtime.screenshot_path()
    assert path.parent == tmp_path / "state/autoshorts"
    assert not (tmp_path / "Desktop").exists()
    (tmp_path / "blocked").write_text("file")
    monkeypatch.setenv("XDG_STATE_HOME", str(tmp_path / "blocked"))
    assert privacy_runtime.screenshot_path().parent.is_dir()


def test_agenda_always_passes_headless_for_publication_and_chat():
    from autoshorts.agenda import command

    for stage in ["postar", "chat-pre", "chat-post"]:
        assert "--headless" in command(stage, "01-test", "2026-11-03")


def test_profile_lock_excludes_other_context(tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    with privacy_runtime.profile_lock():
        with pytest.raises(BlockingIOError):
            with privacy_runtime.profile_lock():
                pass


def test_migration_proof_rejects_active_or_stale(tmp_path):
    from autoshorts.deployment import verify_receipt

    p = tmp_path / "proof.json"
    data = {
        "source_host": "desktop",
        "target_host": "autotech",
        "checked_at": 100,
        "timer_active": False,
        "timer_enabled": False,
        "service_active": False,
        "timer_masked": True,
    }
    p.write_text(json.dumps(data))
    p.chmod(0o600)
    assert verify_receipt(p, now=150)
    with pytest.raises(ValueError):
        verify_receipt(p, now=500)
    data["timer_active"] = True
    p.write_text(json.dumps(data))
    with pytest.raises(ValueError):
        verify_receipt(p, now=150)

"""Installer integration using fake systemctl/loginctl; never changes real services."""

import os
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


@pytest.mark.skipif(os.geteuid() == 0, reason="Installer intentionally rejects root")
@pytest.mark.parametrize("linger_fails", [False, True])
def test_installer_linger_and_timer(tmp_path, linger_fails):
    home = tmp_path / "home"
    config = home / ".config/autoshorts"
    config.mkdir(parents=True)
    (config / "calendario.json").write_text('{"dias": {}}')
    (config / "pacotes.json").write_text("{}")
    binary = tmp_path / "bin"
    binary.mkdir()
    for command in ("dia", "postar"):
        p = binary / command
        p.write_text('#!/bin/sh\necho BLACK_BOX_EXECUTED >> "$INSTALL_LOG"\nexit 99\n')
        p.chmod(0o755)
    p = binary / "systemctl"
    p.write_text("""#!/bin/sh
printf 'systemctl %s\\n' "$*" >> "$INSTALL_LOG"
case "$*" in
  *"enable --now agenda.timer"*) touch "$INSTALL_LOG.active"; exit 0 ;;
  *"is-active --quiet agenda.service"*) exit 1 ;;
  *"is-active --quiet agenda.timer"*) test -f "$INSTALL_LOG.active"; exit $? ;;
  *) exit 0 ;;
esac
""")
    p.chmod(0o755)
    p = binary / "loginctl"
    p.write_text("""#!/bin/sh
printf 'loginctl %s\\n' "$*" >> "$INSTALL_LOG"
case "$1" in
 enable-linger) test "$FAIL_LINGER" = no; exit $? ;;
 show-user) echo yes ;;
esac
""")
    p.chmod(0o755)
    log = tmp_path / "calls.log"
    env = {
        **os.environ,
        "HOME": str(home),
        "PATH": str(binary) + ":" + os.environ["PATH"],
        "INSTALL_LOG": str(log),
        "FAIL_LINGER": "yes" if linger_fails else "no",
    }
    result = subprocess.run(
        ["bash", str(ROOT / "deploy/install.sh"), "--modelo", "01-test"],
        env=env,
        capture_output=True,
        text=True,
    )
    calls = log.read_text()
    assert "BLACK_BOX_EXECUTED" not in calls
    assert (home / ".config/systemd/user/agenda.timer").is_file()
    assert (home / ".local/bin/agenda").stat().st_mode & 0o777 == 0o755
    assert (config / "agenda.env").read_text() == "AUTOSHORTS_MODELO=01-test\n"
    assert "loginctl enable-linger" in calls
    if linger_fails:
        assert result.returncode == 1
        assert "sudo loginctl enable-linger" in result.stderr
        assert "enable --now agenda.timer" not in calls
    else:
        assert result.returncode == 0
        assert "daemon-reload" in calls and "enable --now agenda.timer" in calls
        assert calls.index("enable-linger") < calls.index("daemon-reload")
        assert "linger=yes" in result.stdout

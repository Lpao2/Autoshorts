"""Shared profile exclusion and portable operational screenshots."""

import fcntl
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path


def screenshot_path(name="post-ensaio.png"):
    preferred = (
        Path(os.environ.get("XDG_STATE_HOME", Path.home() / ".local/state"))
        / "autoshorts"
    )
    try:
        preferred.mkdir(parents=True, exist_ok=True, mode=0o700)
        fd = os.open(preferred / ".write-check", os.O_CREAT | os.O_WRONLY, 0o600)
        os.close(fd)
        (preferred / ".write-check").unlink()
        return preferred / Path(name).name
    except OSError:
        fallback = Path(tempfile.mkdtemp(prefix="autoshorts-state-"))
        return fallback / Path(name).name


@contextmanager
def profile_lock():
    root = Path.home() / ".config/autoshorts"
    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (root / "postar.lock").open("a") as lock:
        os.fchmod(lock.fileno(), 0o600)
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield

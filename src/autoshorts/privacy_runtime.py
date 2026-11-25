"""Shared profile exclusion and portable operational screenshots."""

import fcntl
import json
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit

from autoshorts.creative.identities import INITIAL, atomic_json
from autoshorts.creative.profiles import canonical_slug


def session_paths(slug, config):
    slug = canonical_slug(slug)
    profile = config / f"perfil-{slug}"
    snapshot = config / f"sessao-privacy-{slug}.json"
    legacy = config / "sessao-privacy.json"
    if slug == INITIAL[0] and not snapshot.exists() and legacy.is_file():
        snapshot = legacy
    if profile.is_symlink() or snapshot.is_symlink():
        raise ValueError("O perfil e a sessão precisam ter caminhos próprios.")
    return profile, snapshot


def restore_session(context, snapshot):
    if not snapshot.is_file():
        return
    if hasattr(context, "set_storage_state"):
        context.set_storage_state(snapshot)
        return
    state = json.loads(snapshot.read_text(encoding="utf-8"))
    if state.get("cookies"):
        context.add_cookies(state["cookies"])
    if state.get("origins"):
        context.add_init_script(
            "(() => { const origins = %s;"
            " const entry = origins.find(x => x.origin === location.origin);"
            " for (const {name, value} of entry?.localStorage || [])"
            " if (localStorage.getItem(name) === null)"
            " localStorage.setItem(name, value); })()" % json.dumps(state["origins"])
        )


def _privacy_domain(host):
    return host == "privacy.com.br" or host.endswith(".privacy.com.br")


def save_session(context, snapshot, *, privacy_only=False):
    state = context.storage_state(indexed_db=True)
    if privacy_only:
        state = {
            "cookies": [c for c in state["cookies"] if _privacy_domain(c["domain"])],
            "origins": [
                origin for origin in state["origins"]
                if _privacy_domain(urlsplit(origin["origin"]).hostname or "")
            ],
        }
    atomic_json(snapshot, state)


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

"""Atomic private files and locks shared by the remote batch helpers."""

import fcntl
import json
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path

from autoshorts.creative.identities import check_slug

CONFIG = Path("/srv/autoshorts/config/creative.test.json")
LIBRARY = Path("/srv/autoshorts/config/library")


def atomic_write(path, content):
    path = Path(path)
    descriptor, temporary = tempfile.mkstemp(dir=path.parent, prefix=".batch-")
    try:
        with os.fdopen(descriptor, "wb") as stream:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
        # Persist the rename as well as the contents on Linux.
        descriptor = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(descriptor)
        finally:
            os.close(descriptor)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def json_bytes(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


@contextmanager
def file_lock(path):
    descriptor = os.open(path, os.O_CREAT | os.O_RDWR, 0o600)
    with os.fdopen(descriptor, "a") as stream:
        os.fchmod(stream.fileno(), 0o600)
        fcntl.flock(stream, fcntl.LOCK_EX)
        yield


def queue_path(root, slug):
    return Path(root) / "fila" / (check_slug(slug) + ".json")


def read_queue(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list) or not all(isinstance(item, dict) for item in data):
        raise ValueError("Fila precisa ser um array de objetos.")
    return data


def recover_pending_commit(root, slug):
    """Finish the sampler's durable transaction under its existing per-slug lock."""
    root = Path(root)
    path = root / ("." + check_slug(slug) + ".transaction.json")
    if not path.exists():
        return
    journal = json.loads(path.read_text(encoding="utf-8"))
    records, pending = journal["history"], journal.get("queue")
    if not isinstance(records, list) or (
        pending is not None and not isinstance(pending, list)
    ):
        raise ValueError("Transação de fila inválida; nenhum item foi marcado.")
    if pending is not None:
        atomic_write(queue_path(root, slug), json_bytes(pending))
    history = root / "historico"
    history.mkdir(exist_ok=True, mode=0o700)
    atomic_write(
        history / (slug + ".json"), json_bytes({"version": 1, "records": records})
    )
    path.unlink()


def run_safely(function):
    """Do not include payloads, JSON documents or credentials in error output."""
    import sys

    try:
        function()
    except (ValueError, KeyError, TypeError):
        print(
            "ValidationError: pedido ou arquivo inválido; conteúdo omitido.",
            file=sys.stderr,
        )
        return 2
    except OSError as exc:
        print(
            f"OSError: {exc.strerror or type(exc).__name__}; errno={exc.errno}.",
            file=sys.stderr,
        )
        return 2
    return 0

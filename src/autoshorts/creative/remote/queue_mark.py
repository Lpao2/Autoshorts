"""Mark only explicitly selected queue items, under the sampler's own lock."""

import argparse
import json
import sys
from pathlib import Path

from autoshorts.creative.identities import check_slug
from autoshorts.creative.remote.common import (
    LIBRARY,
    atomic_write,
    file_lock,
    json_bytes,
    queue_path,
    read_queue,
    recover_pending_commit,
    run_safely,
)


def queue_mark(root, slug, state, request):
    root = Path(root)
    check_slug(slug)
    if state not in ("USED", "FAILED"):
        raise ValueError("Estado deve ser USED ou FAILED.")
    # A list remains supported; batches also carry expected IDs to catch reordering.
    if isinstance(request, dict):
        if set(request) != {"indices", "expected_ids"}:
            raise ValueError("Pedido de marcação inválido.")
        indices, expected = request["indices"], request["expected_ids"]
        if (
            not isinstance(expected, list)
            or not isinstance(indices, list)
            or (
                len(expected) != len(indices)
                or not all(isinstance(x, str) for x in expected)
            )
        ):
            raise ValueError("IDs esperados inválidos.")
    else:
        indices, expected = request, None
    if (
        not isinstance(indices, list)
        or not all(type(i) is int and i >= 0 for i in indices)
        or len(set(indices)) != len(indices)
    ):
        raise ValueError("Índices inválidos.")
    with file_lock(root / ("." + slug + ".lock")):
        recover_pending_commit(root, slug)
        path = queue_path(root, slug)
        data = read_queue(path)
        for position, index in enumerate(indices):
            if index >= len(data):
                raise ValueError("Índice inexistente; nada foi marcado.")
            if expected is not None and data[index].get("id") != expected[position]:
                raise ValueError("A fila mudou de ordem; nada foi marcado.")
            if data[index].get("state") not in ("PENDING", state):
                raise ValueError(
                    "Item já finalizado com outro estado; nada foi marcado."
                )
        if indices:
            for index in indices:
                data[index]["state"] = state
            atomic_write(path, json_bytes(data))
    return {"updated": indices, "state": state}


def main():
    parser = argparse.ArgumentParser(
        description="Marcar índices de fila por stdin JSON"
    )
    parser.add_argument("slug")
    parser.add_argument("state", choices=("USED", "FAILED"))
    parser.add_argument("--root", type=Path, default=LIBRARY)
    args = parser.parse_args()

    def execute():
        result = queue_mark(args.root, args.slug, args.state, json.load(sys.stdin))
        print(json.dumps(result))

    return run_safely(execute)


if __name__ == "__main__":
    raise SystemExit(main())

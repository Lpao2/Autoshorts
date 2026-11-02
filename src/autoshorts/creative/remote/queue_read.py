"""Return the newest N pending entries, preserving queue order and indices."""

import argparse
import json
from pathlib import Path

from autoshorts.creative.identities import check_slug
from autoshorts.creative.remote.common import (
    LIBRARY,
    file_lock,
    queue_path,
    read_queue,
    recover_pending_commit,
    run_safely,
)


def queue_read(root, slug, count):
    root = Path(root)
    check_slug(slug)
    if type(count) is not int or not 1 <= count <= 20:
        raise ValueError("Quantidade deve estar entre 1 e 20.")
    with file_lock(root / ("." + slug + ".lock")):
        recover_pending_commit(root, slug)
        data = read_queue(queue_path(root, slug))
        pending = [i for i, item in enumerate(data) if item.get("state") == "PENDING"]
        indices = pending[-count:]
        return {"indices": indices, "briefs": [data[i] for i in indices]}


def main():
    parser = argparse.ArgumentParser(description="Ler PENDING mais recentes")
    parser.add_argument("slug")
    parser.add_argument("count", type=int)
    parser.add_argument("--root", type=Path, default=LIBRARY)
    args = parser.parse_args()

    def execute():
        print(
            json.dumps(queue_read(args.root, args.slug, args.count), ensure_ascii=False)
        )

    return run_safely(execute)


if __name__ == "__main__":
    raise SystemExit(main())

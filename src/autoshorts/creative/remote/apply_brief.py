"""Atomically apply exactly scene and motion, preserving all other config keys."""

import argparse
import json
import sys
from pathlib import Path

from autoshorts.creative.remote.common import (
    CONFIG,
    atomic_write,
    file_lock,
    json_bytes,
    run_safely,
)


def apply_brief(path, request):
    if not isinstance(request, dict) or set(request) != {"prompt_inicial", "movimento"}:
        raise ValueError("Informe exatamente prompt_inicial e movimento.")
    for key in ("prompt_inicial", "movimento"):
        if not isinstance(request[key], str) or not request[key].strip():
            raise ValueError("Texto obrigatório não pode estar vazio.")
        if len(request[key].encode("utf-8")) > 10000:
            raise ValueError("Texto excede 10000 bytes.")
    path = Path(path)
    with file_lock(path.with_suffix(".edit.lock")):
        original = path.read_bytes()
        data = json.loads(original)
        if not isinstance(data, dict):
            raise ValueError("Config precisa ser um objeto JSON.")
        data.update(request)
        encoded = json_bytes(data)
        atomic_write(path.with_suffix(".json.bak"), original)
        atomic_write(path, encoded)


def main():
    parser = argparse.ArgumentParser(
        description="Aplicar cena e movimento por stdin JSON"
    )
    parser.add_argument("--config", type=Path, default=CONFIG)
    args = parser.parse_args()

    def execute():
        apply_brief(args.config, json.load(sys.stdin))
        print("Brief aplicado.")

    return run_safely(execute)


if __name__ == "__main__":
    raise SystemExit(main())

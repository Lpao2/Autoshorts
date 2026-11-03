"""Remote executor for one explicitly confirmed, non-explicit calendar item."""

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from types import SimpleNamespace

from autoshorts.creative.identities import (
    ModelLibrary,
    check_slug,
    prepare_config,
    validate_identity,
)
from autoshorts.creative.pipeline import STEPS, CreativePipeline
from autoshorts.creative.remote.common import atomic_write, file_lock, json_bytes
from autoshorts.creative.venice import (
    VeniceAdapters,
    VeniceClient,
    load_key,
    preflight,
    validate_config,
)

REQUESTS = Path("/srv/autoshorts/data/editorial-requests")


def prepare(payload):
    slug = check_slug(payload["slug"])
    if not re.fullmatch("[0-9a-f]{24}", payload["day_id"]):
        raise ValueError("ID do dia inválido.")
    if not re.fullmatch("(image|video)-[0-9]{2}", payload["task_id"]):
        raise ValueError("ID do item inválido.")
    task = payload["task"]
    if task["kind"] not in ("image", "video") or not isinstance(task["scene"], str):
        raise ValueError("Item inválido.")
    if task["kind"] == "video" and task["duration"] not in ("10s", "15s", "20s", "30s"):
        raise ValueError("Preset de vídeo inválido.")
    identity = {k: payload[k] for k in ("slug", "day_id", "task_id")}
    request_id = hashlib.sha256(
        json.dumps(identity, sort_keys=True).encode()
    ).hexdigest()[:24]
    REQUESTS.mkdir(parents=True, exist_ok=True, mode=0o700)
    path = REQUESTS / (request_id + ".json")
    with file_lock(REQUESTS / ".prepare.lock"):
        if not path.exists():
            # Snapshot per item: never change active identity or shared creative config.
            base = json.loads(
                Path("/srv/autoshorts/config/creative.test.json").read_text()
            )
            base.pop("base", None)
            base.update(
                prompt_inicial=task["scene"],
                diretrizes="Non-explicit everyday lifestyle content. "
                "Fully clothed adults. "
                "No nudity, sexual activity or sexualized poses. Natural light.",
                movimento="Gentle natural movement in the non-explicit scene.",
                safe_mode=True,
                duration=task["duration"] or "10s",
                editorial_item=request_id,
            )
            library = ModelLibrary(Path("/srv/autoshorts/config/models"))
            config = validate_config(
                prepare_config(
                    base,
                    SimpleNamespace(
                        active=lambda: validate_identity(library.read(slug))
                    ),
                )
            )
            atomic_write(
                path,
                json_bytes(
                    {
                        "config": config,
                        "kind": task["kind"],
                        "scene": task["scene"],
                        "guidelines": base["diretrizes"],
                    }
                ),
            )
        elif json.loads(path.read_text())["scene"] != task["scene"]:
            raise ValueError("Item persistido mudou; revisão necessária.")
    return path


def execute(path):
    path = Path(path).resolve()
    if path.parent != REQUESTS.resolve() or not re.fullmatch(
        "[0-9a-f]{24}.json", path.name
    ):
        raise ValueError("Request fora da pasta permitida.")
    request = json.loads(path.read_text())
    config = validate_config(request["config"])
    client = VeniceClient()
    quote = preflight(client, config)
    print(json.dumps(quote), flush=True)
    client.key = load_key()
    client.json("/api_keys/rate_limits")
    pipeline = CreativePipeline(Path("/srv/autoshorts/data/creative"))
    folder = pipeline.create(request["scene"], request["guidelines"], config=config)
    adapters = VeniceAdapters(client, config, pipeline.save).mapping()
    steps = STEPS[:2] if request["kind"] == "image" else STEPS
    result = pipeline.run(folder, adapters, steps)
    print("Estado:", result["status"], flush=True)
    print("Arquivos:", folder, flush=True)
    return 0 if result["status"] in ("IMAGE_READY", "VIDEO_READY") else 1


def main():
    p = argparse.ArgumentParser(description=__doc__)
    modes = p.add_mutually_exclusive_group(required=True)
    modes.add_argument("--prepare", action="store_true")
    modes.add_argument("--execute")
    args = p.parse_args()
    try:
        if args.prepare:
            print(json.dumps({"request": str(prepare(json.load(sys.stdin)))}))
            return 0
        return execute(args.execute)
    except Exception as exc:
        # Never print private configuration, scene, identity or provider error body.
        print(
            f"Etapa editorial interrompida: {type(exc).__name__}; "
            "revisar antes de repetir.",
            file=sys.stderr,
        )
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

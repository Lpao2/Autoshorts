"""Venice creative CLI: quote by default, paid execution only with confirmation."""

import argparse
import inspect
import json
import shutil
from decimal import Decimal
from pathlib import Path

from autoshorts.creative.durations import duration_plan, normalize_duration

from autoshorts.creative.identities import ModelLibrary, prepare_config
from autoshorts.creative.pipeline import STEPS, CreativePipeline, ReviewRequired
from autoshorts.creative.venice import (
    VeniceAdapters,
    VeniceClient,
    load_key,
    preflight,
    validate_config,
)


def main():
    parser = argparse.ArgumentParser(description="Venice: prompt → imagem → vídeo")
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("data/creative"))
    parser.add_argument(
        "--models", type=Path, default=Path("/srv/autoshorts/config/models")
    )
    parser.add_argument("--run", action="store_true", help="Executar gerações pagas")
    parser.add_argument(
        "--confirm-cost",
        "--confirm-plan",
        dest="confirm_cost",
        type=Decimal,
        help="Teto autorizado em USD",
    )
    parser.add_argument("--check-auth", action="store_true")
    parser.add_argument(
        "--only-images", action="store_true", help="Parar apos a imagem"
    )
    parser.add_argument(
        "--duration",
        type=normalize_duration,
        help="Duração só deste job: v10/v15/v20/v30; não altera o config",
    )
    args = parser.parse_args()
    try:
        raw_config = json.loads(args.config.read_text())
        if args.duration is not None:
            raw_config["duration"] = args.duration
        config = validate_config(prepare_config(raw_config, ModelLibrary(args.models)))
        client = VeniceClient()
        quote = preflight(client, config)
        print(json.dumps(quote, ensure_ascii=False, indent=2))
        if args.check_auth:
            client.json("/api_keys/rate_limits")
            print("Credencial: PASS")
        pipeline = CreativePipeline(args.output)
        folder = pipeline.create(
            config["prompt_inicial"], config["diretrizes"], config=config
        )
        print(f"Job: {folder}")
        if not args.run:
            print("Somente planejamento/cotação. Gerações pagas: 0")
            return 0
        if args.confirm_cost is not None and (
            not args.confirm_cost.is_finite()
            or args.confirm_cost <= 0
            or args.confirm_cost < Decimal(str(quote["estimated_total_usd"]))
        ):
            raise ValueError(
                "Informe --confirm-cost com teto suficiente para a cotação."
            )
        if not shutil.which("ffprobe") or (
            (config.get("audio", True) is False or len(duration_plan(config)[1]) > 1)
            and not shutil.which("ffmpeg")
        ):
            raise ValueError("ffprobe/ffmpeg necessários antes de gerar mídia.")
        client.key = load_key()
        client.json("/api_keys/rate_limits")  # Read-only authentication precheck.
        adapters = VeniceAdapters(client, config, pipeline.save).mapping()
        if "steps" in inspect.signature(pipeline.run).parameters:
            steps = STEPS[:2] if args.only_images else STEPS
            data = pipeline.run(folder, adapters, steps)
        elif args.only_images:
            # Support the older local controller without editing pipeline.py.
            data = pipeline.run(folder, {key: adapters[key] for key in STEPS[:2]})
            if all(
                data["steps"].get(key, {}).get("state") == "DONE" for key in STEPS[:2]
            ):
                data["status"] = "IMAGE_READY"
                pipeline.save(folder / "manifest.json", data)
        else:
            data = pipeline.run(folder, adapters)
        print(f"Estado: {data['status']}\nArquivos: {folder}")
        return 0
    except (ValueError, OSError, RuntimeError, ReviewRequired) as exc:
        # Do not expose network exception payloads or response bodies.
        print(
            f"Não concluído: {exc}"
            if isinstance(exc, (ValueError, ReviewRequired))
            else "Não concluído: conexão, credencial ou arquivo indisponível."
        )
        return 2


if __name__ == "__main__":
    raise SystemExit(main())

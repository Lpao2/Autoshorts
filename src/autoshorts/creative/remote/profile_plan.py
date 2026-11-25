"""Validate a server profile and quote its clip without generating media."""

import argparse
import json
import sys
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory

from autoshorts.creative.durations import duration_plan
from autoshorts.creative.identities import ModelLibrary, prepare_config
from autoshorts.creative.profiles import canonical_slug
from autoshorts.creative.venice import (
    VIDEO_MODEL,
    VeniceAdapters,
    VeniceClient,
    validate_config,
)
from autoshorts.execution import is_server

CONFIG = Path("/srv/autoshorts/config/creative.test.json")
MODELS = CONFIG.parent / "models"


class LocalScene:
    """Supply a neutral test scene to the real prompt assembler."""

    def __init__(self, card):
        self.card = card

    def json(self, endpoint, payload):
        if endpoint != "/chat/completions":
            raise RuntimeError("Rota inesperada na montagem de teste.")
        fields = json.loads(payload["messages"][1]["content"])
        if fields["identidade_protegida"] != self.card["identidade"]:
            raise RuntimeError("A identidade do pedido difere da ficha.")
        content = json.dumps({
            "scene_prompt": "A neutral studio with soft lighting",
            "motion_prompt": "Hold the pose and look at the camera.",
        })
        return {"choices": [{"message": {"content": content}}]}


def plan(slug):
    config = prepare_config(
        json.loads(CONFIG.read_text(encoding="utf-8")),
        ModelLibrary(MODELS),
        slug=slug,
    )
    validate_config(config)
    with TemporaryDirectory(prefix="autoshorts-prompt-") as temp:
        VeniceAdapters(LocalScene(config["persona"]), config, None).rewrite(
            {}, Path(temp)
        )

    duration, parts = duration_plan(config)
    resolution = config.get("resolution", "720p")
    quotes = []
    for part in parts:
        response = VeniceClient().json(
            "/video/quote",
            {"model": VIDEO_MODEL, "duration": part, "resolution": resolution},
            auth=False,
        )["quote"]
        quotes.append(Decimal(str(response[part] if isinstance(response, dict) else response)))
    if any(not cost.is_finite() or cost < 0 for cost in quotes):
        raise ValueError("Cotação inválida.")
    return {
        "slug": slug,
        "ficha": str(MODELS / f"{slug}.json"),
        "prompt": "validado com cena de teste local",
        "duracao": duration,
        "resolucao": resolution,
        "cotacao_video_usd": str(sum(quotes, Decimal("0"))),
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug", type=canonical_slug)
    args = parser.parse_args(argv)
    if not is_server():
        parser.error("A ficha de produção deve ser lida no servidor.")
    try:
        print(json.dumps(plan(args.slug), ensure_ascii=False))
    except (OSError, ValueError, KeyError, ArithmeticError, RuntimeError) as exc:
        status = getattr(exc, "status_code", None)
        detail = f"HTTP {status}" if status is not None else type(exc).__name__
        print(f"Não foi possível validar ficha, prompt ou cotação ({detail}).",
              file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

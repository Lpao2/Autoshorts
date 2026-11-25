"""Canonical profile names shared by the creative desktop commands."""

import argparse
import sys

from autoshorts.creative.identities import INITIAL

LEGACY = {
    "04-morena-olho-azul": "01-morena-olho-azul",
    "01-ruiva": "02-ruiva",
    "08-latina": "04-latina",
}
NUMERIC = {str(index): slug for index, slug in enumerate(INITIAL, 1)}


def canonical_slug(slug):
    canonical = LEGACY.get(slug, NUMERIC.get(slug, slug))
    if canonical not in INITIAL:
        raise ValueError("Perfil fora do elenco ativo.")
    return canonical


def personality_path(config, slug):
    path = config / f"personalidade-{canonical_slug(slug)}.txt"
    if not path.is_file():
        raise ValueError(f"Personalidade ausente: {path.name}")
    return path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug")
    args = parser.parse_args()
    try:
        print(canonical_slug(args.slug))
    except ValueError as exc:
        print(exc, file=sys.stderr)
        raise SystemExit(2) from None

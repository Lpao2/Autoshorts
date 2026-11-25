"""Private identity library and persisted model selection."""

import argparse
import json
import os
import re
import sys
import tempfile
from pathlib import Path

from autoshorts.creative.durations import duration_plan

SLUG = re.compile(r"[0-9]{2}-[a-z0-9]+(?:-[a-z0-9]+)*")
INITIAL = (
    "01-morena-olho-azul",
    "02-ruiva",
    "03-loirinha-academia",
    "04-latina",
)


def check_slug(slug):
    if not isinstance(slug, str) or not SLUG.fullmatch(slug):
        raise ValueError("Slug inválido: use prefixo numérico e letras sem acento.")
    return slug


def validate_identity(card):
    check_slug(card.get("slug"))
    if not isinstance(card.get("identidade"), str) or not card["identidade"].strip():
        raise ValueError("Ficha sem identidade. Preencha antes de gerar.")
    if not isinstance(card.get("nome"), str) or not card["nome"].strip():
        raise ValueError("Preencha nome na ficha.")
    age = card.get("idade_aparente")
    if type(age) is not int or age < 18:
        raise ValueError("Informe idade_aparente adulta (18 ou mais).")
    if card.get("ativo") is not True:
        raise ValueError("Ficha desativada.")
    if card.get("aspect_ratio") not in ("3:4", "9:16"):
        raise ValueError("Aspecto da ficha deve ser 3:4 ou 9:16.")
    locks = card.get("travas")
    if not isinstance(locks, list) or not all(
        isinstance(v, str) and v.strip() for v in locks
    ):
        raise ValueError("travas deve ser uma lista de textos não vazios.")
    return card


def atomic_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, temporary = tempfile.mkstemp(dir=path.parent, prefix=".identity-")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            json.dump(data, stream, ensure_ascii=False, indent=2)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


class ModelLibrary:
    def __init__(self, root):
        self.root = Path(root)
        self.state = self.root.parent / "creative-model-state.json"

    def create(self, slug):
        check_slug(slug)
        self.root.mkdir(parents=True, exist_ok=True, mode=0o700)
        path = self.root / (slug + ".json")
        data = {
            "slug": slug,
            "nome": "",
            "idade_aparente": None,
            "identidade": "",
            "travas": [],
            "aspect_ratio": "3:4",
            "ativo": True,
        }
        try:
            fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError:
            raise ValueError("Ficha já existe; não foi sobrescrita.") from None
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            json.dump(data, stream, ensure_ascii=False, indent=2)
        return path

    def read(self, slug):
        path = self.root / (check_slug(slug) + ".json")
        if path.is_symlink():
            raise ValueError("Ficha não pode ser um link simbólico.")
        data = json.loads(path.read_text())
        if data.get("slug") != slug:
            raise ValueError("Slug da ficha difere do nome do arquivo.")
        return data

    def selected(self):
        return (
            json.loads(self.state.read_text()).get("slug")
            if self.state.exists()
            else None
        )

    def select(self, slug):
        card = self.read(slug)
        if card.get("ativo") is not True:
            raise ValueError("Ficha desativada.")
        atomic_json(self.state, {"slug": slug})

    def active(self):
        slug = self.selected()
        if not slug:
            raise ValueError("Nenhuma modelo selecionada. Use modelo <slug>.")
        return validate_identity(self.read(slug))


def prepare_config(config, library, *, slug=None):
    card = library.active() if slug is None else validate_identity(library.read(slug))
    config = dict(config)
    # Materialize the shared duration contract without duplicating default logic.
    config["duration"] = duration_plan(config)[0]
    config["persona"] = card
    # Explicit scene override wins; otherwise use identity preset.
    config["aspect_ratio"] = config.get("aspecto") or card["aspect_ratio"]
    if config["aspect_ratio"] not in ("3:4", "9:16"):
        raise ValueError("Aspecto da cena deve ser 3:4 ou 9:16.")
    return config


def validate_prompts(config, prompts):
    card = validate_identity(config["persona"])
    identity = card["identidade"]
    if prompts.get("identidade") != identity or not prompts.get(
        "image_prompt", ""
    ).startswith(identity + ". "):
        raise ValueError("Identidade protegida foi alterada ou não está no início.")
    if identity not in prompts.get("motion_prompt", ""):
        raise ValueError("Identidade ausente do prompt de movimento.")
    if (prompts.get("travas") or []) != (card.get("travas") or []):
        raise ValueError("Travas de identidade foram alteradas.")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Biblioteca de identidades")
    parser.add_argument(
        "--root", type=Path, default=Path("/srv/autoshorts/config/models")
    )
    parser.add_argument("action")
    parser.add_argument("slug", nargs="?")
    args = parser.parse_args(argv)
    library = ModelLibrary(args.root)
    try:
        if args.action == "list":
            selected = library.selected()
            for path in sorted(library.root.glob("*.json")):
                card = library.read(path.stem)
                mark = "*" if card["slug"] == selected else " "
                filled = "preenchida" if card.get("identidade", "").strip() else "VAZIA"
                enabled = "" if card.get("ativo") is True else " / DESATIVADA"
                print(
                    f"{mark} {card['slug']} — {card.get('nome') or 'sem nome'}"
                    f" [{filled}{enabled}]"
                )
        elif args.action == "ver":
            print(json.dumps(library.read(args.slug), ensure_ascii=False, indent=2))
        elif args.action == "novo":
            print("Ficha criada:", library.create(args.slug))
        else:
            library.select(args.action)
            print("Modelo selecionada:", args.action)
        return 0
    except (ValueError, OSError, TypeError):
        print(
            "Não concluído: verifique slug, ficha ou identidade selecionada.",
            file=sys.stderr,
        )
        return 2


if __name__ == "__main__":
    raise SystemExit(main())

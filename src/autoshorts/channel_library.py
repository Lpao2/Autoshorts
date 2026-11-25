"""Offline, immutable channel profiles loaded from the canonical editorial JSON."""

from __future__ import annotations

import csv
import hashlib
import json
import os
import re
from dataclasses import dataclass
from pathlib import Path


def default_profiles():
    configured = os.getenv("AUTOSHORTS_3D_PROFILES")
    return (
        Path(configured).expanduser().resolve()
        if configured
        else Path(__file__).resolve().parents[2]
        / "branding/maquina-preguica-3d/preparacao-local/perfis-editoriais-propostos.json"  # noqa: E501
    )


def local_state_root():
    return (
        Path(
            os.getenv("XDG_STATE_HOME", str(Path.home() / ".local/state"))
        ).expanduser()
        / "autoshorts/editorial3d"
    )


@dataclass(frozen=True)
class ChannelProfile:
    slug: str
    name: str
    original_name: str
    youtube_id: str
    channel_id: str
    oauth_identity: str
    prompt: str
    record_json: str

    @property
    def record(self):
        return json.loads(self.record_json)

    @property
    def fingerprint(self):
        return hashlib.sha256(self.record_json.encode()).hexdigest()


class ChannelLibrary:
    def __init__(self, path=None, *, include_legacy=False, catalog_path=None):
        self.path = Path(path).expanduser().resolve() if path else default_profiles()
        try:
            payload = self.path.read_bytes()
            data = json.loads(payload)
        except (OSError, ValueError) as error:
            raise ValueError(
                f"Biblioteca editorial ausente/inválida: {self.path}"
            ) from error
        rows = data.get("canais") if isinstance(data, dict) else None
        if not isinstance(rows, list) or len(rows) != 19:
            raise ValueError("A biblioteca precisa conter exatamente 19 canais")
        records = []
        seen = {k: set() for k in ("slug", "youtube_id", "uuid", "canal_novo")}
        for row in rows:
            if not isinstance(row, dict):
                raise ValueError("Registro de canal inválido")
            for k in (
                "slug",
                "canal_novo",
                "canal_antigo",
                "youtube_id",
                "uuid",
                "conta_oauth",
            ):
                if not isinstance(row.get(k), str) or not row[k].strip():
                    raise ValueError(f"Campo obrigatório: {k}")
            if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", row["slug"]):
                raise ValueError("Slug inválido")
            if not re.fullmatch(r"UC[A-Za-z0-9_-]{22}", row["youtube_id"]):
                raise ValueError("ID YouTube inválido")
            if not isinstance(row.get("perfil_editorial"), dict):
                raise ValueError("Perfil editorial deve ser um objeto JSON")
            prompt = row["perfil_editorial"].get("instrucao_roteiro")
            if not isinstance(prompt, str) or not prompt.strip():
                raise ValueError("Instrução editorial vazia")
            for k, values in seen.items():
                if row[k] in values:
                    raise ValueError(f"Valor duplicado: {k}")
                values.add(row[k])
            records.append(
                ChannelProfile(
                    row["slug"],
                    row["canal_novo"],
                    row["canal_antigo"],
                    row["youtube_id"],
                    row["uuid"],
                    row["conta_oauth"],
                    prompt,
                    json.dumps(row, ensure_ascii=False, sort_keys=True),
                )
            )
        # The prepared ID mapping is an independent guard against editing an ID by mistake.  # noqa: E501
        mapping = self.path.with_name("mapeamento-com-ids.csv")
        self.mapping_verified = False
        if mapping.is_file():
            with mapping.open(newline="", encoding="utf-8-sig") as f:
                mapped = list(csv.DictReader(f))
            if any(
                not {"slug", "youtube_id", "uuid", "conta_oauth"} <= r.keys()
                for r in mapped
            ):
                raise ValueError("Colunas essenciais ausentes no mapeamento CSV")
            index = {r["slug"]: r for r in mapped}
            if len(mapped) != 19 or len(index) != 19 or set(index) != seen["slug"]:
                raise ValueError("Mapeamento CSV não corresponde aos 19 perfis")
            for p in records:
                if any(
                    index[p.slug].get(k) != v
                    for k, v in (
                        ("youtube_id", p.youtube_id),
                        ("uuid", p.channel_id),
                        ("conta_oauth", p.oauth_identity),
                    )
                ):
                    raise ValueError(
                        f"ID/credencial divergente no mapeamento: {p.slug}"
                    )
            self.mapping_verified = True
        self._profiles = {p.slug: p for p in records}
        self.source_sha256 = hashlib.sha256(payload).hexdigest()
        if include_legacy:
            self._append_engineering(catalog_path)

    def _append_engineering(self, catalog_path):
        """Load the existing twentieth channel from central configuration."""
        from autoshorts.automation_config import load_automation_config
        from autoshorts.creative_channels import ENGINEERING

        source = (
            Path(catalog_path)
            if catalog_path
            else (Path.home() / ".local/state/autoshorts/original-cycle/catalog.json")
        )
        if not source.exists():
            return
        config = load_automation_config(source)
        matches = [
            c for t in config.themes for c in t.channels if c.channel_id == ENGINEERING
        ]
        if len(matches) != 1:
            raise ValueError("Canonical engineering channel missing or ambiguous")
        channel = matches[0]
        production = channel.production_profile
        if (
            not channel.enabled
            or not production.enabled
            or "original-3d" not in production.recipes
        ):
            return
        prompt = "\n".join(
            [
                production.description,
                production.editorial_line,
                "Público: " + production.audience,
                "Produção autoral em animação 3D, em português brasileiro.",
            ]
        )
        row = dict(
            slug="engenharia-em-3d",
            name=channel.name,
            youtube_id=channel.youtube_channel_id,
            channel_id=channel.channel_id,
            oauth_identity=channel.google_identity_id,
            prompt=prompt,
        )
        self._profiles[row["slug"]] = ChannelProfile(
            row["slug"],
            channel.name,
            channel.name,
            row["youtube_id"],
            row["channel_id"],
            row["oauth_identity"],
            prompt,
            json.dumps(row, ensure_ascii=False, sort_keys=True),
        )

    def list(self):
        return tuple(self._profiles.values())

    def get(self, slug):
        try:
            return self._profiles[slug]
        except KeyError:
            raise ValueError(f"Canal fora da biblioteca de produção: {slug}") from None

    def select(self, slug, state_root=None):
        profile = self.get(slug)
        root = Path(state_root) if state_root else local_state_root()
        root.mkdir(parents=True, exist_ok=True)
        from autoshorts.remote_worker import atomic

        atomic(
            root / "active-channel.json",
            dict(
                slug=slug,
                channel_id=profile.channel_id,
                youtube_id=profile.youtube_id,
                profile_sha256=profile.fingerprint,
            ),
        )
        return profile

    def active(self, state_root=None):
        path = (
            Path(state_root) if state_root else local_state_root()
        ) / "active-channel.json"
        if not path.exists():
            return None
        try:
            state = json.loads(path.read_text())
            if not isinstance(state, dict):
                raise ValueError("Seleção local inválida")
            p = self.get(state["slug"])
            if (state["channel_id"], state["youtube_id"]) != (
                p.channel_id,
                p.youtube_id,
            ):
                raise ValueError("Identidade da seleção local mudou")
            return p
        except (OSError, KeyError, json.JSONDecodeError) as e:
            raise ValueError("Seleção local inválida") from e

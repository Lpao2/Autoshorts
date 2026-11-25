"""Direção vocal v0.3 para o laboratório PT-BR, sem dependências pesadas.

O Chatterbox NÃO interpreta prompts SSML nem aceita um controle exato de pitch.
Os perfis abaixo são parâmetros reais do modelo a serem avaliados por escuta.
"""
from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import tts_lab as lab

PROFILE_KEYS = {"exaggeration", "temperature", "cfg_weight"}
PAUSE_KEYS = {"virgula", "ponto", "pergunta_exclamacao", "entre_cenas"}
PUNCTUATION = {"?", "!"}


@dataclass(frozen=True)
class Chunk:
    text: str
    pause_after: str | None
    effective_intent: str
    params: dict[str, float]


def load_config(src: str | Path) -> dict[str, Any]:
    config = json.loads(Path(src).read_text(encoding="utf-8"))
    expected = {"schema_version", "pausas_ms", "min_palavras_clausula", "dividir_virgulas", "silencio_limiar_dbfs", "perfis", "substituicoes_por_pontuacao"}
    if set(config) != expected or config["schema_version"] != 1:
        raise ValueError("Configuração v0.3 inválida ou campos desconhecidos")
    pauses = config["pausas_ms"]
    if not isinstance(pauses, dict) or set(pauses) != PAUSE_KEYS:
        raise ValueError("Pausas devem definir virgula, ponto, pergunta_exclamacao e entre_cenas")
    for key, value in pauses.items():
        if type(value) is not int or not 0 <= value <= 2000:
            raise ValueError(f"Pausa inválida: {key}={value}")
    min_words = config["min_palavras_clausula"]
    if type(min_words) is not int or not 1 <= min_words <= 15:
        raise ValueError("min_palavras_clausula deve estar entre 1 e 15")
    if type(config["dividir_virgulas"]) is not bool:
        raise ValueError("dividir_virgulas deve ser booleano")
    threshold = config["silencio_limiar_dbfs"]
    if type(threshold) not in (int, float) or not math.isfinite(threshold) or not -65 <= threshold <= -20:
        raise ValueError("silencio_limiar_dbfs fora do intervalo [-65, -20]")
    profiles = config["perfis"]
    if not isinstance(profiles, dict) or set(profiles) != set(lab.INTENTS):
        raise ValueError("perfis devem definir todas as intenções existentes")
    overrides = config["substituicoes_por_pontuacao"]
    if not isinstance(overrides, dict) or set(overrides) != PUNCTUATION:
        raise ValueError("substituicoes_por_pontuacao deve conter apenas ? e !")
    for label, params in {**profiles, **overrides}.items():
        if not isinstance(params, dict) or set(params) != PROFILE_KEYS:
            raise ValueError(f"Perfil {label}: exige exaggeration, temperature, cfg_weight")
        for k, value in params.items():
            if type(value) not in (int, float) or not math.isfinite(value) or not 0 <= value <= 1:
                raise ValueError(f"Parâmetro inválido: {label}.{k}")
    return config


def _words(s: str) -> int:
    return len(s.split())


def _within_sentence(sentence: str, min_words: int, split_commas: bool) -> list[str]:
    if not split_commas or ", " not in sentence:
        return [sentence]
    # Não separar uma oração minúscula: isolá-la costuma piorar a prosódia.
    raw = re.split(r"(?<=,)\s+", sentence)
    if len(raw) == 1:
        return raw
    chunks: list[str] = []
    buffer = ""
    for i, part in enumerate(raw):
        buffer = (buffer + " " + part).strip() if buffer else part.strip()
        remaining = " ".join(raw[i+1:]).strip()
        if remaining and _words(buffer) >= min_words and _words(remaining) >= min_words:
            chunks.append(buffer)
            buffer = ""
    if buffer:
        chunks.append(buffer)
    return chunks


def chunk_text(text: str, intent: str, cfg: dict[str, Any]) -> list[Chunk]:
    if intent not in lab.INTENTS:
        raise ValueError(f"Intenção desconhecida: {intent}")
    # Pontuação final preservada em cada fragmento. Não reescrever números ou negações.
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s.strip()]
    parts: list[str] = []
    for sentence in sentences:
        parts.extend(_within_sentence(sentence, cfg["min_palavras_clausula"], cfg["dividir_virgulas"]))
    if not parts or " ".join(parts) != " ".join(text.split()):
        raise ValueError("Segmentação alterou o texto de síntese")
    result = []
    for i, part in enumerate(parts):
        ending = part[-1]
        if ending == "?":
            eff_intent = "curiosidade"
            params = dict(cfg["substituicoes_por_pontuacao"]["?"])
            gap = "pergunta_exclamacao"
        elif ending == "!":
            eff_intent = "descoberta" if intent != "alerta" else "alerta"
            params = dict(cfg["substituicoes_por_pontuacao"]["!"])
            gap = "pergunta_exclamacao"
        else:
            eff_intent = intent
            params = dict(cfg["perfis"][intent])
            gap = "virgula" if ending == "," else "ponto" if ending in ".;" else None
        result.append(Chunk(part, gap if i < len(parts) - 1 else None, eff_intent, params))
    return result

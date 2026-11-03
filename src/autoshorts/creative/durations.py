"""Durações fixas aceitas pelo provedor de vídeo."""

import re

MIN_SECONDS = 10
MAX_SECONDS = 30
PROVIDER_MAX_SECONDS = 30
PROVIDER_DURATIONS = (10, 15, 20, 30)
DURATION_PRESETS = {"v10": 10, "v15": 15, "v20": 20, "v30": 30}
DURATION_OPTIONS = "duration: use v10, v15, v20 ou v30."

_PATTERN = re.compile(r"^v?(\d+)s?$", re.IGNORECASE)


def parse_seconds(value):
    if isinstance(value, bool):
        raise ValueError("duração inválida: use v10, v15, v20 ou v30.")
    if isinstance(value, int):
        return value
    if not isinstance(value, str):
        raise ValueError("duração inválida: use v10, v15, v20 ou v30.")
    match = _PATTERN.match(value.strip())
    if not match:
        raise ValueError("duração inválida: use v10, v15, v20 ou v30.")
    return int(match.group(1))


def snap_seconds(seconds):
    for allowed in PROVIDER_DURATIONS:
        if allowed >= seconds:
            return allowed
    return PROVIDER_MAX_SECONDS


def normalize_duration(value):
    seconds = max(MIN_SECONDS, min(MAX_SECONDS, parse_seconds(value)))
    return f"{snap_seconds(seconds)}s"


def duration_plan(config):
    """Default only a missing key; explicit empty/null values remain invalid."""
    duration = normalize_duration(config["duration"] if "duration" in config else "v15")
    return duration, [duration]


def duration_bounds(duration):
    seconds = int(normalize_duration(duration)[:-1])
    return seconds - 1, seconds + 1


def duracao_efetiva(base):
    return normalize_duration(base)

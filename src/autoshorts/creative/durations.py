"""Duration parsing and provider-sized segmentation; no media or text rewriting."""

import re

MIN_SECONDS = 5
MAX_SECONDS = 70
PROVIDER_MAX_SECONDS = 15
DURATION_OPTIONS = "duration: use um inteiro de 5 a 70 segundos (ex.: 8s)."


def normalize_duration(value):
    if type(value) is int:
        seconds = value
    elif isinstance(value, str) and re.fullmatch(r"[0-9]+s?", value):
        seconds = int(value.removesuffix("s"))
    else:
        raise ValueError(DURATION_OPTIONS)
    if not MIN_SECONDS <= seconds <= MAX_SECONDS:
        raise ValueError(DURATION_OPTIONS)
    return f"{seconds}s"


def duration_plan(config):
    duration = normalize_duration(config.get("duration", "15s"))
    seconds = int(duration[:-1])
    count = (seconds + PROVIDER_MAX_SECONDS - 1) // PROVIDER_MAX_SECONDS
    base, extra = divmod(seconds, count)
    parts = [f"{base + (index < extra)}s" for index in range(count)]
    return duration, parts


def duration_bounds(duration):
    seconds = int(normalize_duration(duration)[:-1])
    return seconds - 1, seconds + 1

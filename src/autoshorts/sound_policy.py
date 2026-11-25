"""Quiet, sparse physical effects; UI/cartoon sounds are excluded by default."""

from __future__ import annotations

import hashlib
import json
import math

LEGACY = dict(
    version=1,
    allowed=["agua", "esguicho", "motor"],
    min_spacing=8,
    max_per_minute=4,
    max_per_name=2,
    max_duration=1.2,
)
DEFAULT = dict(LEGACY, version=2, allowed=[])


def select(sounds, duration, policy):
    if policy not in (DEFAULT, LEGACY):
        raise ValueError("Unsupported sound policy")
    selected = []
    counts = {}
    limit = max(1, math.ceil(duration / 60 * policy["max_per_minute"]))
    for event in sorted(sounds, key=lambda s: (s["em"], s["nome"])):
        name, when = event["nome"], event["em"]
        if (
            name not in policy["allowed"]
            or not isinstance(when, (int, float))
            or not math.isfinite(when)
            or not 0 <= when < duration
        ):
            continue
        if selected and when - selected[-1]["em"] < policy["min_spacing"]:
            continue
        if counts.get(name, 0) >= policy["max_per_name"] or len(selected) >= limit:
            continue
        gain = event.get("ganho", 1)
        length = event.get("dur", policy["max_duration"])
        if not all(
            isinstance(v, (int, float)) and math.isfinite(v) and v > 0
            for v in (gain, length)
        ):
            continue
        selected.append(
            dict(
                nome=name,
                em=when,
                ganho=min(gain, 0.35),
                dur=min(length, policy["max_duration"]),
            )
        )
        counts[name] = counts.get(name, 0) + 1
    return selected


def verify_mix(policy, timeline, report):
    expected = select(timeline.get("sons", []), timeline["total"], policy)
    fingerprint = hashlib.sha256(
        json.dumps(policy, sort_keys=True).encode()
    ).hexdigest()
    return (
        report.get("audio_policy_sha256") == fingerprint
        and report.get("effects_selected") == expected
        and report.get("effects_used") == len(expected)
        and not report.get("missing_effects")
    )

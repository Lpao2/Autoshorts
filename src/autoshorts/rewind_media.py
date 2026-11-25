"""Original procedural scratch, mixed only in declared rewind intervals."""

from __future__ import annotations

import hashlib
import math
import shutil
import wave
from pathlib import Path

import numpy as np


def scratch(rate, count, seed=731):
    """No sampled material: deterministic noisy chirp with short fades."""
    t = np.arange(count) / rate
    p = t / max(count / rate, 1 / rate)
    rng = np.random.default_rng(seed)
    noise = rng.uniform(-1, 1, count)
    frequency = 110 + 620 * (1 - p) ** 1.7 + 110 * np.sin(2 * math.pi * 3 * p)
    phase = 2 * math.pi * np.cumsum(frequency) / rate
    texture = (
        0.55 * np.sin(phase)
        + 0.24 * np.sin(2.3 * phase)
        + 0.28 * (noise - np.roll(noise, 1))
    )
    envelope = np.minimum(1, t / 0.035) * np.minimum(
        1, np.maximum(0, (count / rate - t)) / 0.07
    )
    pulse = 0.45 + 0.55 * np.sin(math.pi * np.minimum(1, p * 2.2)) ** 2
    return texture * envelope * pulse * 0.4


def mix(narration: Path, output: Path, compiled):
    if output.resolve() == narration.resolve():
        raise ValueError("Never overwrite source narration")
    events = (compiled or {}).get("events", [])
    enabled = [
        e for e in events if e.get("audio", {}).get("kind") == "original_synthetic"
    ]
    if not enabled:
        shutil.copy2(narration, output)
        return dict(changed=False, events=[])
    with wave.open(str(narration), "rb") as w:
        params = w.getparams()
        if params.sampwidth != 2 or params.comptype != "NONE":
            raise ValueError("Scratch mixer requires uncompressed PCM16 source")
        original = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").reshape(
            -1, params.nchannels
        )
    result = original.copy()
    records = []
    for index, event in enumerate(enabled):
        gain = event.get("audio", {}).get("gain", 0.18)
        if (
            type(gain) not in (int, float)
            or not math.isfinite(gain)
            or not 0 <= gain <= 0.3
        ):
            raise ValueError("Scratch must remain below narration (gain0..0.3)")
        first = round(event["start"] * params.framerate)
        last = round(event["end"] * params.framerate)
        if not 0 <= first < last <= len(result) or last - first > math.ceil(
            params.framerate * 1.5
        ):
            raise ValueError("Invalid scratch interval")
        voice = original[first:last].astype(np.float64) / 32768
        effect = scratch(params.framerate, last - first, 731 + index)[:, None] * gain
        # Duck only the effect around voice peaks; no compressor/time warp on voice.
        available = np.maximum(0, 0.985 - np.abs(voice))
        effect = np.clip(effect, -available, available)
        result[first:last] = (
            np.rint((voice + effect) * 32768).clip(-32768, 32767).astype("<i2")
        )
        records.append(
            dict(
                id=event["id"],
                start=event["start"],
                end=event["end"],
                gain=gain,
                origin="original procedural synthesis; no sampled reference audio",
            )
        )
    temp = output.with_suffix(".partial.wav")
    with wave.open(str(temp), "wb") as w:
        w.setparams(params)
        w.writeframes(result.tobytes())
    temp.replace(output)
    return dict(
        changed=True,
        events=records,
        narration_sha256=hashlib.sha256(narration.read_bytes()).hexdigest(),
        output_sha256=hashlib.sha256(output.read_bytes()).hexdigest(),
        duration=len(result) / params.framerate,
        peak=float(np.max(np.abs(result.astype(np.float64))) / 32768),
    )

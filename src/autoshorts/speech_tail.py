"""Conservative gate for detached energetic bursts after recognized speech.

Flags audio for review; never edits, trims, or labels it as a particular word.
"""

from __future__ import annotations

import math
import subprocess


def analyze(samples, sample_rate, recognized_end):
    import numpy as np

    if sample_rate <= 0 or not math.isfinite(recognized_end) or recognized_end < 0:
        raise ValueError("Invalid speech timing")
    values = np.asarray(samples, dtype=np.float64)
    if values.ndim != 1 or not np.isfinite(values).all():
        raise ValueError("Invalid audio samples")
    size = max(1, round(sample_rate * 0.02))
    frames = []
    for start in range(0, len(values) - size + 1, size):
        rms = float(np.sqrt(np.mean(values[start : start + size] ** 2)))
        frames.append((start / sample_rate, 20 * math.log10(max(rms, 1e-10))))
    regions = []
    silence = 0
    active = None

    def close(end):
        nonlocal active
        if active is not None and end - active["start"] >= 0.039:
            regions.append({**active, "end": round(end, 3)})
        active = None

    for time, db in frames:
        if time < recognized_end + 0.18:
            silence = 0
            continue
        if db < -38:
            if active is not None:
                close(time)
            silence += size / sample_rate
        else:
            if active is not None:
                active["peak_rms_dbfs"] = max(active["peak_rms_dbfs"], round(db, 2))
            elif time >= recognized_end + 0.5 and silence >= 0.20 and db >= -24:
                active = {"start": round(time, 3), "peak_rms_dbfs": round(db, 2)}
            # Quiet attack frames can precede a strong pulse; keep that gap.
            if db >= -24:
                silence = 0
    if active is not None:
        close(len(values) / sample_rate)
    return {
        "schema_version": 1,
        "passed": not regions,
        "recognized_end": recognized_end,
        "duration": len(values) / sample_rate,
        "regions": regions,
        "reason": None if not regions else "DETACHED_ENERGETIC_TAIL",
        "note": "Signal heuristic; review/regenerate, never silently trim speech.",
    }


def analyze_file(path, recognized_end):
    import numpy as np

    pcm = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-ar",
            "16000",
            "-ac",
            "1",
            "-f",
            "f32le",
            "-",
        ],
        timeout=30,
    )
    return analyze(np.frombuffer(pcm, dtype="<f4"), 16000, recognized_end)


def check_record(record, path):
    words = record.get("words", [])
    if not words:
        record["tail_check"] = {"passed": False, "reason": "MISSING_WORD_TIMESTAMPS"}
    else:
        record["tail_check"] = analyze_file(path, max(word["end"] for word in words))
    record["passed"] = bool(record["passed"] and record["tail_check"]["passed"])
    return record

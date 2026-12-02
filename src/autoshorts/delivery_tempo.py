"""Spoken pace for PT-BR v0.3 narration, applied after synthesis.

Synthesis stays at speed 1 and the approved voice identity (ptbr_v03) is untouched:
each generated phrase is time-stretched with pitch and formants preserved, then handed
to the unchanged ptbr_v03.boundaries(). Speech QA, alignment and the renderer all read
the resulting boundary WAVs, so captions and scene timing follow the faster delivery.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path

from autoshorts import ptbr_v03

FILTER = "rubberband=tempo={tempo}:formant=preserved:pitchq=quality:window=short"
FOLDER = "ptbr-v03-tempo"


def tempo_for(spec):
    tempo = spec.get("tempo")
    if tempo is None:
        tempo = json.loads(ptbr_v03.CONFIG.read_text()).get("delivery_tempo", 1)
    if type(tempo) not in (int, float) or not 1 <= tempo <= 1.35:
        raise ValueError("Delivery tempo must be between 1 and 1.35")
    return tempo


def stretch(source: Path, tempo) -> Path:
    """Deterministic, cached stretch of one phrase; the raw synthesis file is never modified."""
    key = hashlib.sha256(json.dumps([ptbr_v03.sha(source), tempo, FILTER]).encode()).hexdigest()
    dest = source.parent.parent / FOLDER / (key + ".wav")
    if dest.is_file() and dest.stat().st_size > 44:
        return dest
    dest.parent.mkdir(exist_ok=True)
    part = dest.with_suffix(f".{os.getpid()}.part.wav")
    try:
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(source), "-af", FILTER.format(tempo=tempo),
             "-c:a", "pcm_s16le", "-ac", "1", str(part)],
            check=True, capture_output=True,
        )
        if part.stat().st_size <= 44:
            raise ValueError("Delivery tempo produced empty audio")
        with part.open("rb") as f:
            os.fsync(f.fileno())
        os.replace(part, dest)
    finally:
        part.unlink(missing_ok=True)
    return dest


def episode_tempo(episode):
    """Pace the episode's narration actually used; 1 for natural or pre-tempo episodes."""
    path = Path(episode) / "testes/v03-boundaries.json"
    if not path.is_file():
        return 1
    tempos = {row.get("metadata", {}).get("delivery_tempo", 1) for row in json.loads(path.read_text())["rows"]}
    if len(tempos) != 1:
        raise ValueError("Mixed delivery tempo in one narration")
    return tempos.pop()


def scaled_duration(duration_range, episode):
    """Duration targets were set for natural speech; the word budget is what stays fixed."""
    tempo = episode_tempo(episode)
    return tuple(round(limit / tempo, 3) for limit in duration_range)


def boundaries(spec):
    tempo = tempo_for(spec)
    rows = spec["rows"]
    if tempo != 1:
        rows = [{**row, "wav": str(stretch(Path(row["wav"]), tempo))} for row in rows]
    out = ptbr_v03.boundaries({**spec, "rows": rows})
    for original, row in zip(spec["rows"], out, strict=True):
        row["metadata"] = {**row["metadata"], "delivery_tempo": tempo, "synthesis_wav": original["wav"]}
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["gaps"])
    parser.add_argument("path")
    args = parser.parse_args()
    print(json.dumps(boundaries(json.loads(Path(args.path).read_text()))))


if __name__ == "__main__":
    main()

"""Existing P0.1 final-mix recognizer, exposed as a reusable local module."""

import argparse
import difflib
import hashlib
import json
import time
from pathlib import Path

from autoshorts.speech_validation import words as norm


def main():
    p = argparse.ArgumentParser()
    p.add_argument("episode", type=Path)
    p.add_argument("--video", type=Path)
    args = p.parse_args()
    root = args.episode
    video = args.video or root / "video.mp4"
    from faster_whisper import WhisperModel

    start = time.monotonic()
    model = WhisperModel(
        "small", device="cpu", compute_type="int8", cpu_threads=2, local_files_only=True
    )
    segments, info = model.transcribe(
        str(video),
        language="pt",
        word_timestamps=True,
        vad_filter=True,
        beam_size=5,
        condition_on_previous_text=False,
    )
    segments = list(segments)
    recognized = [w for s in segments for w in (s.words or [])]
    timeline = json.loads((root / "timeline.json").read_text())
    records = []
    for index, phrase in enumerate(timeline["frases"]):
        if not phrase["texto"]:
            continue
        observed = " ".join(
            w.word.strip()
            for w in recognized
            if phrase["inicio"] - 0.15 <= (w.start + w.end) / 2 <= phrase["fim"] + 0.15
        )
        expected = norm(phrase["texto"])
        heard = norm(observed)
        matcher = difflib.SequenceMatcher(None, expected, heard, autojunk=False)
        coverage = sum(b.size for b in matcher.get_matching_blocks()) / len(expected)
        records.append(
            dict(
                frase=index + 1,
                expected=phrase["texto"],
                heard=observed,
                coverage=coverage,
                passed=coverage >= 0.65,
            )
        )
    full_expected = norm(" ".join(r["expected"] for r in records))
    full_heard = norm(" ".join(s.text for s in segments))
    global_coverage = sum(
        b.size
        for b in difflib.SequenceMatcher(
            None, full_expected, full_heard, autojunk=False
        ).get_matching_blocks()
    ) / len(full_expected)
    report = dict(
        sha256=hashlib.sha256(video.read_bytes()).hexdigest(),
        passed=global_coverage >= 0.85 and all(r["passed"] for r in records),
        global_coverage=global_coverage,
        elapsed=time.monotonic() - start,
        frases=records,
        note=(
            "Whisper offline on final MP4; checks content within timeline windows, "
            "allowing 150 ms boundary tolerance. Not a human listening review."
        ),
    )
    (root / "testes/qa-fala-mix.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    raise SystemExit(0 if report["passed"] else 2)


if __name__ == "__main__":
    main()

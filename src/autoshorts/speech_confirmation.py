"""Optional second offline recognizer; never prompts it with expected narration."""

from __future__ import annotations

import copy
import hashlib
import json
from pathlib import Path

from autoshorts.remote_worker import atomic
from autoshorts.speech_tail import check_record
from autoshorts.speech_validation import EQUIVALENCE_VERSION


def confirm(root: Path, failed):
    from faster_whisper import WhisperModel

    from autoshorts.creative_speech import fidelity

    model = None
    path = root / "testes/qa-narracao.json"
    report = json.loads(path.read_text())
    for index in failed:
        current = report["frases"][index - 1]
        audio = root / current["audio"]
        sha = hashlib.sha256(audio.read_bytes()).hexdigest()
        evidence = root / "testes" / f"asr-medium-v{EQUIVALENCE_VERSION}-{sha}.json"
        previous = root / "testes" / f"asr-medium-{sha}.json"
        older = sorted(root.glob(f"testes/asr-medium-v*-{sha}.json"))

        def compatible(path, audio_sha, expected):
            try:
                saved = json.loads(path.read_text())
            except (OSError, ValueError):
                return False
            return (
                saved.get("verification_model") == "faster-whisper-medium-int8"
                and saved.get("sha256") == audio_sha
                and saved.get("expected") == expected
            )

        cached = next(
            (
                path
                for path in [evidence, previous, *older]
                if path.exists() and compatible(path, sha, current["expected"])
            ),
            None,
        )
        if cached is not None:
            candidate = json.loads(cached.read_text())
        else:
            if model is None:
                try:
                    model = WhisperModel(
                        "medium",
                        device="cpu",
                        compute_type="int8",
                        cpu_threads=2,
                        local_files_only=True,
                    )
                except (OSError, ValueError, RuntimeError):
                    return False
            segments, _ = model.transcribe(
                str(audio),
                language="pt",
                beam_size=5,
                temperature=0,
                word_timestamps=True,
                vad_filter=False,
                condition_on_previous_text=False,
            )
            segments = list(segments)
            candidate = copy.deepcopy(current)
            candidate["primary_recognition"] = current["heard"]
            candidate["heard"] = " ".join(s.text for s in segments).strip()
            candidate["words"] = [
                dict(
                    text=w.word.strip(),
                    start=w.start,
                    end=w.end,
                    probability=w.probability,
                )
                for s in segments
                for w in s.words or []
            ]
            candidate["verification_model"] = "faster-whisper-medium-int8"
            # Re-evaluate content and the waveform tail; do not inherit a failed flag.
            candidate["passed"] = True
            candidate = check_record(candidate, audio)
            candidate["passed"] = fidelity(candidate)["passed"]
        candidate["critical_terms"] = current.get("critical_terms", [])
        candidate["content_check"] = fidelity(candidate)
        candidate["passed"] = candidate["content_check"]["passed"]
        candidate["coverage"] = candidate["content_check"]["coverage"]
        candidate["equivalence_version"] = EQUIVALENCE_VERSION
        atomic(evidence, candidate)
        if (
            candidate.get("sha256") == sha
            and candidate["expected"] == current["expected"]
            and candidate.get("passed") is True
        ):
            report["frases"][index - 1] = candidate
    report["passed"] = all(fidelity(r)["passed"] for r in report["frases"])
    report["secondary_verifier"] = (
        "faster-whisper-medium-int8 (offline, no reference transcript prompt)"
    )
    atomic(path, report)
    return report["passed"]

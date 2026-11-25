"""Library transcript diagnostics, separate from mandatory audio/media integrity."""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

POLICY = "library-transcript-diagnostic-v1"
CONFIG = (
    Path(__file__).resolve().parents[2] / "config/production/library-speech-qa.json"
)
DIAGNOSTIC_CHECKS = frozenset({"speech_content", "speech_in_mix"})
REQUIRED = frozenset(
    {
        "speech_audio_technical",
        "resolution",
        "fps",
        "duration",
        "audio",
        "no_black_gaps",
        "audible_audio",
        "not_clipping",
        "native_visual_review",
        "branding_matches_channel",
        "cache_integrity",
        "speech_qa_current",
        "timeline_matches",
        "narration_in_final_mix",
    }
)


def mix_signal_check(source, mixed, sample_rate=16000):
    """Waveform presence/time check; independent of recognized words."""
    import numpy as np

    source, mixed = np.asarray(source, dtype=float), np.asarray(mixed, dtype=float)
    if (
        not len(source)
        or not len(mixed)
        or not np.isfinite(source).all()
        or not np.isfinite(mixed).all()
    ):
        raise ValueError("Invalid mix signal")
    window, margin = min(2 * sample_rate, len(source)), round(0.15 * sample_rate)
    records = []
    for start in np.linspace(0, max(0, len(source) - window), 12).astype(int):
        ref = source[start : start + window]
        if float(np.sqrt(np.mean(ref**2))) < 10 ** (-55 / 20):
            continue
        lo = max(0, start - margin)
        signal = mixed[lo : min(len(mixed), start + window + margin)]
        if len(signal) < len(ref):
            records.append(
                {
                    "time": start / sample_rate,
                    "correlation": 0,
                    "lag": None,
                    "passed": False,
                }
            )
            continue
        size = 1 << (len(signal) + len(ref) - 2).bit_length()
        convolution = np.fft.irfft(
            np.fft.rfft(signal, size) * np.fft.rfft(ref[::-1], size), size
        )
        corr = convolution[len(ref) - 1 : len(signal)]
        energy = np.concatenate([[0.0], np.cumsum(signal**2)])
        energy = energy[len(ref) :] - energy[: -len(ref)]
        normalized = corr / np.sqrt(np.maximum(1e-20, energy * np.sum(ref**2)))
        best = int(np.argmax(normalized))
        score, lag = float(normalized[best]), (lo + best - start) / sample_rate
        records.append(
            {
                "time": start / sample_rate,
                "correlation": score,
                "lag": lag,
                "passed": score >= 0.15,
            }
        )
    fraction = sum(r["passed"] for r in records) / max(1, len(records))
    return {
        "passed": bool(records) and fraction >= 0.8,
        "matched_fraction": fraction,
        "maximum_allowed_lag": 0.15,
        "samples": records,
    }


def narration_in_mix(root, video):
    import numpy as np

    def read(path):
        return np.frombuffer(
            subprocess.check_output(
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
                timeout=120,
            ),
            dtype="<f4",
        )

    return mix_signal_check(read(Path(root) / "narracao.wav"), read(video))


def mode():
    value = os.environ.get("AUTOSHORTS_LIBRARY_SPEECH_QA")
    if value is None:
        value = json.loads(CONFIG.read_text())["mode"]
    if value not in {"strict", "diagnostic"}:
        raise ValueError("Unknown library speech QA policy")
    return value


def signal_check(path):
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
        timeout=120,
    )
    samples = np.frombuffer(pcm, dtype="<f4")
    if not len(samples) or not np.isfinite(samples).all():
        raise ValueError("Empty or invalid audio samples")
    frames = samples[: len(samples) // 320 * 320].reshape(-1, 320)
    rms = float(np.sqrt(np.mean(samples.astype(float) ** 2)))
    active = np.sqrt(np.mean(frames.astype(float) ** 2, axis=1)) > 10 ** (-55 / 20)
    silence, longest = 0, 0
    for voiced in active:
        silence = 0 if voiced else silence + 1
        longest = max(longest, silence)
    checks = {
        "valid_duration": len(samples) / 16000 >= 0.35,
        "decodable": True,
        "audible": rms > 10 ** (-55 / 20),
        "not_clipping": float(np.max(np.abs(samples))) < 1,
        "no_abnormal_silence": longest * 0.02 <= 3.0,
    }
    return {
        "passed": all(checks.values()),
        "checks": checks,
        "duration": len(samples) / 16000,
        "longest_silence": longest * 0.02,
        "sha256": hashlib.sha256(Path(path).read_bytes()).hexdigest(),
    }


def technical_audio(root, speech):
    root = Path(root).resolve()
    script = json.loads((root / "roteiro.json").read_text())
    narration = json.loads((root / "narracao-relatorio.json").read_text())
    rows = speech.get("frases", [])
    if (
        not rows
        or len(rows) != len(script["frases"])
        or len(rows) != len(narration["frases"])
    ):
        raise ValueError("Incomplete speech/audio evidence")
    results = []
    identity = script["voz"]["versaoModelo"]
    for i, (q, audio, phrase) in enumerate(
        zip(rows, narration["frases"], script["frases"], strict=True), 1
    ):
        path = (root / audio["wav"]).resolve(strict=True)
        if not path.is_relative_to(root):
            raise ValueError("Audio escaped episode")
        meta = audio["metadata"]
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if (
            q["sha256"] != digest
            or meta["sha256"] != digest
            or q["expected"] != phrase["texto"].replace("*", "")
            or audio["engine"] != "chatterbox"
            or audio.get("fallback_reason")
            or meta.get("actual_engine") != "chatterbox"
            or meta.get("actual_model_version") != identity
            or meta.get("cfg", {}).get("model") != script["voz"]["modelo"]
        ):
            raise ValueError("Audio hash, script or synthesis identity mismatch")
        result = signal_check(path)
        result["frase"] = i
        # This heuristic depends on where ASR thinks speech ended. Preserve it
        # as evidence, not as an independent waveform failure.
        result["asr_tail_diagnostic"] = q.get("tail_check", {})
        results.append(result)
    assembled = signal_check(root / "narracao.wav")
    return {
        "passed": assembled["passed"] and all(r["passed"] for r in results),
        "checks": {
            "provenance_and_hashes": True,
            "assembled_audio": assembled["passed"],
            "phrase_audio": all(r["passed"] for r in results),
        },
        "assembled": assembled,
        "frases": results,
    }


def gate(root, speech, policy_mode):
    from autoshorts.library_archive import write_json

    technical = technical_audio(root, speech)
    warnings = [
        {"frase": r["frase"], "diagnostic": r.get("content_check", {})}
        for r in speech["frases"]
        if r.get("passed") is not True
    ]
    report = {
        "policy": POLICY,
        "mode": policy_mode,
        "transcript_passed": speech["passed"],
        "technical": technical,
        "warnings": warnings,
        "human_review": "sampling",
    }
    write_json(Path(root) / "testes/qa-fala-politica.json", report)
    if not technical["passed"]:
        raise ValueError("Technical narration checks failed")
    if policy_mode == "strict" and not speech["passed"]:
        raise ValueError("Strict speech fidelity requires correction")
    return report


def delivery_advisory(quality, speech):
    """Only the explicit library envelope may carry failed transcript diagnostics."""
    checks = quality.get("checks", {})
    policy = quality.get("speech_policy", {})
    return (
        mode() == "diagnostic"
        and isinstance(policy, dict)
        and policy.get("policy") == POLICY
        and policy.get("mode") == "diagnostic"
        and policy.get("human_review") == "sampling"
        and type(speech.get("passed")) is bool
        and policy.get("transcript_passed") is speech["passed"]
        and policy.get("technical", {}).get("passed") is True
        and technical_envelope(policy.get("technical", {}), speech)
        and isinstance(policy.get("technical", {}).get("checks"), dict)
        and bool(policy["technical"]["checks"])
        and all(v is True for v in policy["technical"]["checks"].values())
        and REQUIRED <= set(checks)
        and checks.get("speech_content") is speech["passed"]
        and all(
            type(v) is bool and (v or k in DIAGNOSTIC_CHECKS) for k, v in checks.items()
        )
    )


def technical_envelope(technical, speech):
    rows, evidence = speech.get("frases"), technical.get("frases")
    if (
        not isinstance(rows, list)
        or not rows
        or not isinstance(evidence, list)
        or len(rows) != len(evidence)
    ):
        return False
    if speech.get("passed") is not all(r.get("passed") is True for r in rows):
        return False
    if technical.get("checks", {}).get("provenance_and_hashes") is not True:
        return False
    for i, (row, audio) in enumerate(zip(rows, evidence, strict=True), 1):
        if (
            row.get("frase") != i
            or audio.get("frase") != i
            or type(row.get("passed")) is not bool
            or not re.fullmatch(r"[a-f0-9]{64}", row.get("sha256", ""))
            or audio.get("sha256") != row["sha256"]
            or audio.get("passed") is not True
            or not isinstance(audio.get("checks"), dict)
            or not audio["checks"]
            or not all(v is True for v in audio["checks"].values())
        ):
            return False
    return True


def worker_advisory(manifest, quality, speech):
    return (
        bool(re.fullmatch(r"original-[a-f0-9]{24}", manifest.get("job_id", "")))
        and manifest.get("worker_id") == "principal"
        and manifest.get("topic_id") == manifest.get("job_id")
        and manifest.get("pipeline") == "maquina-preguica-3d"
        and delivery_advisory(quality, speech)
    )

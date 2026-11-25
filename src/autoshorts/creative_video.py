"""Deterministic episode QA; no upload/network calls."""

import argparse
import hashlib
import json
import re
import subprocess
import time
from pathlib import Path


def valid_timeline_words(timeline):
    """A declared zero-length closing card is a marker, not spoken content."""
    from autoshorts.timeline_contract import is_closing_tail

    try:
        total = timeline["total"]
        if total <= 0:
            return False
        for index, phrase in enumerate(timeline["frases"]):
            if (
                is_closing_tail(timeline, index)
                and abs(phrase["inicio"] - total) <= 1e-6
                and abs(phrase["fim"] - total) <= 1e-6
            ):
                continue
            if not (
                0 <= phrase["inicio"] < phrase["fim"] <= total
                and all(
                    phrase["inicio"] - 0.001
                    <= w["inicio"]
                    <= w["fim"]
                    <= phrase["fim"] + 0.001
                    for w in phrase["palavras"]
                )
            ):
                return False
        return bool(timeline["frases"])
    except (KeyError, TypeError, ValueError):
        return False


def run(args, timeout=300):
    return subprocess.run(
        args, check=True, capture_output=True, text=True, timeout=timeout
    )


def validate(episode):
    start = time.monotonic()
    video = episode / "video.mp4"
    timeline = json.loads((episode / "timeline.json").read_text())
    script = json.loads((episode / "roteiro.json").read_text())
    narration = json.loads((episode / "narracao-relatorio.json").read_text())
    speech = json.loads((episode / "testes/qa-narracao.json").read_text())
    probe = json.loads(
        run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_format",
                "-show_streams",
                "-of",
                "json",
                str(video),
            ]
        ).stdout
    )
    v = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
    checks = {}
    if script.get("rewindDirector"):
        from autoshorts.rewind_policy import resolve

        try:
            resolved = resolve(episode)
            receipt = json.loads((episode / "testes/rewind-audio.json").read_text())
            requested = [
                e
                for e in resolved["events"]
                if e.get("audio", {}).get("kind") == "original_synthetic"
            ]
            checks["rewind_contract"] = True
            expected = [
                (e["id"], e["start"], e["end"], e.get("audio", {}).get("gain", 0.18))
                for e in requested
            ]
            actual = [
                (e["id"], e["start"], e["end"], e["gain"]) for e in receipt["events"]
            ]
            checks["rewind_sound"] = actual == expected and (
                not requested
                or (
                    receipt["output_sha256"]
                    == hashlib.sha256(
                        (episode / "testes/mix-narracao-rewind.wav").read_bytes()
                    ).hexdigest()
                    and receipt["narration_sha256"]
                    == hashlib.sha256(
                        (episode / "testes/mix-narracao.wav").read_bytes()
                    ).hexdigest()
                )
            )
        except (OSError, ValueError, KeyError, StopIteration):
            checks["rewind_contract"] = False
            checks["rewind_sound"] = False
    dense = {}
    from autoshorts.visual_repair import assert_review

    try:
        assert_review(episode)
        dense = json.loads((episode / "testes/visual-dense.json").read_text())
        checks["visual_review_current"] = True
        if script.get("montagemGuiada"):
            checks["guided_assembly"] = dense.get("assembly", {}).get("passed") is True
        checks["dense_visual_layout"] = dense.get("passed") is True and (
            dense.get("deterministic") is True
            or (
                dense.get("bounded_camera_drift") is True
                and bool(dense.get("determinism_differences"))
                and all(
                    re.fullmatch(r"\.cam\.pos\.[012]", d["key"])
                    and abs(d["before"] - d["after"]) <= 0.005
                    for d in dense["determinism_differences"]
                )
            )
        )
    except (OSError, ValueError, RuntimeError, KeyError):
        checks["visual_review_current"] = False
        checks["dense_visual_layout"] = False
    checks["vertical_1080x1920"] = bool(
        v and v["width"] == 1080 and v["height"] == 1920
    )
    checks["video_and_audio"] = bool(v and a)
    seconds = float(probe["format"]["duration"])
    checks["duration_matches_timeline"] = abs(seconds - timeline["total"]) < 0.1
    checks["shorts_duration"] = 0 < seconds <= 180
    checks["all_script_phrases"] = (
        len(script["frases"]) == len(narration["frases"]) == len(speech["frases"])
        and 6 <= len(script["frases"]) <= 18
    )
    checks["all_chatterbox"] = all(
        f["engine"] == "chatterbox" for f in narration["frases"]
    )
    checks["speech_content"] = speech["passed"]
    fidelity = json.loads((episode / "testes/qa-fidelity.json").read_text())
    checks["speech_fidelity"] = fidelity.get("passed") is True
    checks["cache_integrity"] = all(
        hashlib.sha256((episode / f["wav"]).read_bytes()).hexdigest()
        == f["metadata"]["sha256"]
        for f in narration["frases"]
    )
    checks["speech_qa_current"] = all(
        q["sha256"] == f["metadata"]["sha256"]
        for q, f in zip(speech["frases"], narration["frases"], strict=True)
    )
    from autoshorts.closing_policy import verify as verify_closing

    checks["spoken_channel_closing"] = verify_closing(script, timeline)
    checks["visible_follow_card"] = dense.get("closing_card", {}).get("passed") is True
    checks["timeline_words"] = valid_timeline_words(timeline)
    checks["timeline_text"] = all(
        f["texto"] == s["texto"].replace("*", "")
        for f, s in zip(
            timeline["frases"][: len(script["frases"])], script["frases"], strict=True
        )
    )
    mixed_speech = json.loads((episode / "testes/qa-fala-mix.json").read_text())
    checks["speech_present_in_final_mix"] = (
        mixed_speech.get("passed") is True
        and mixed_speech.get("sha256") == hashlib.sha256(video.read_bytes()).hexdigest()
    )
    checks["cover_present"] = (episode / "capa.png").is_file()
    mix = json.loads((episode / "testes/mix-relatorio.json").read_text())
    checks["music_mixed"] = bool(mix["music"])
    checks["effects_mixed"] = mix["effects_used"] > 0 and not mix["missing_effects"]
    checks["mix_duration"] = abs(mix["duration"] - timeline["total"]) < 0.1
    checks["effects_registered"] = len(timeline.get("sons", [])) > 0
    if script_policy := json.loads((episode / "roteiro.json").read_text()).get(
        "audioPolicy"
    ):
        from autoshorts.sound_policy import verify_mix

        verified = verify_mix(script_policy, timeline, mix)
        checks["effects_mixed"] = verified
        checks["effects_registered"] = verified
    # Decode every stream, not only container headers.
    run(["ffmpeg", "-v", "error", "-xerror", "-i", str(video), "-f", "null", "-"])
    checks["full_decode"] = True
    black = run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(video),
            "-vf",
            "blackdetect=d=0.25:pix_th=0.02",
            "-an",
            "-f",
            "null",
            "-",
        ]
    ).stderr
    black_spans = re.findall(
        r"black_start:([\d.]+) black_end:([\d.]+) black_duration:([\d.]+)", black
    )
    checks["no_black_gaps"] = not black_spans
    audio_stats = run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(video),
            "-vn",
            "-af",
            "volumedetect",
            "-f",
            "null",
            "-",
        ]
    ).stderr
    mean = re.search(r"mean_volume: ([-\d.inf]+) dB", audio_stats)
    peak = re.search(r"max_volume: ([-\d.inf]+) dB", audio_stats)
    checks["audible_audio"] = bool(mean and float(mean[1]) > -45)
    checks["not_clipping"] = bool(peak and float(peak[1]) < 0)
    from autoshorts.educational_policy import duration_observation

    educational_duration = duration_observation(script, seconds)
    result = dict(
        educational_duration=educational_duration,
        schema_version=1,
        passed=all(checks.values()),
        checks=checks,
        duration=seconds,
        resolution=[v["width"], v["height"]],
        codecs=[v["codec_name"], a["codec_name"]],
        black_spans=black_spans,
        mean_volume_db=float(mean[1]) if mean else None,
        max_volume_db=float(peak[1]) if peak else None,
        sha256=hashlib.sha256(video.read_bytes()).hexdigest(),
        elapsed_seconds=time.monotonic() - start,
        speech_quality_status=speech.get("quality_status", "APPROVED"),
        speech_warnings=speech.get("warnings", []),
        visual_warnings=dense.get("warnings", [])
        if checks["visual_review_current"]
        else [],
        mixed_speech_warnings=mixed_speech.get("warnings", []),
        notes=[
            "ASR fornece evidência probabilística de cobertura e tempos.",
            "Música e efeitos são conferidos pelos registros do mix.",
        ],
    )
    result["quality_status"] = (
        "APPROVED_WITH_RESERVATIONS"
        if result["passed"]
        and (
            (educational_duration and educational_duration["warning"])
            or result["visual_warnings"]
            or result["mixed_speech_warnings"]
            or speech.get("quality_status") == "APPROVED_WITH_RESERVATIONS"
        )
        else "APPROVED"
        if result["passed"]
        else "REJECTED"
    )
    target = episode / "testes/qa-video.json"
    tmp = target.with_suffix(".part")
    tmp.write_text(json.dumps(result, ensure_ascii=False, indent=2))
    tmp.replace(target)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return result["passed"]


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("episode", type=Path)
    a = p.parse_args()
    raise SystemExit(0 if validate(a.episode) else 2)

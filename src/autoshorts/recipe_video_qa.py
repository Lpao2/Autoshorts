"""Deterministic episode QA; no upload/network calls."""

import argparse
import hashlib
import json
import re
import subprocess
import time
from pathlib import Path


def run(args, timeout=300):
    return subprocess.run(
        args, check=True, capture_output=True, text=True, timeout=timeout
    )


def phrase_count_matches(expected, script, narration, speech, timeline):
    # Count declared by the validated adapter, never inferred from output.
    return (type(expected) is int and expected in (4, 14)
            and all(isinstance(doc.get("frases"), list) and len(doc["frases"]) == expected
                    for doc in (script, narration, speech, timeline)))


def validate(episode, expected_phrases=14):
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
    checks["vertical_1080x1920"] = bool(
        v and v["width"] == 1080 and v["height"] == 1920
    )
    checks["video_and_audio"] = bool(v and a)
    seconds = float(probe["format"]["duration"])
    checks["duration_matches_timeline"] = abs(seconds - timeline["total"]) < 0.1
    checks["shorts_duration"] = 0 < seconds <= 180
    checks["fourteen_phrases" if expected_phrases == 14 else "declared_phrase_count"] = phrase_count_matches(
        expected_phrases, script, narration, speech, timeline
    )
    checks["all_chatterbox"] = all(
        f["engine"] == "chatterbox" for f in narration["frases"]
    )
    checks["speech_content"] = speech.get("passed") is True and all(q.get("passed") is True for q in speech["frases"])
    checks["cache_integrity"] = all(
        hashlib.sha256((episode / f["wav"]).read_bytes()).hexdigest()
        == f["metadata"]["sha256"]
        for f in narration["frases"]
    )
    checks["speech_qa_current"] = all(
        q["sha256"] == f["metadata"]["sha256"]
        for q, f in zip(speech["frases"], narration["frases"])
    )
    checks["timeline_words"] = all(
        f["inicio"] >= 0
        and f["fim"] <= timeline["total"]
        and f["inicio"] < f["fim"]
        and all(
            f["inicio"] - 0.001 <= w["inicio"] <= w["fim"] <= f["fim"] + 0.001
            for w in f["palavras"]
        )
        for f in timeline["frases"]
    )
    checks["timeline_text"] = all(
        f["texto"] == s["texto"].replace("*", "")
        for f, s in zip(timeline["frases"], script["frases"])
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
    from autoshorts.recipe_speech_policy import decision, POLICY
    advisory = expected_phrases == 4 and decision(speech)
    result = dict(
        schema_version=1,
        passed=all(v is True for k,v in checks.items() if not (advisory and k=="speech_content")),
        checks=checks,
        duration=seconds,
        resolution=[v["width"], v["height"]],
        codecs=[v["codec_name"], a["codec_name"]],
        black_spans=black_spans,
        mean_volume_db=float(mean[1]) if mean else None,
        max_volume_db=float(peak[1]) if peak else None,
        sha256=hashlib.sha256(video.read_bytes()).hexdigest(),
        elapsed_seconds=time.monotonic() - start,
        notes=[
            "ASR verifica cobertura e fornece tempos estimados; não substitui revisão humana de pronúncia.",
            "Música e efeitos também requerem conferência dos stems/recursos usados no mix.",
        ],
    )
    if advisory:
        result["speech_policy"] = POLICY
        result["manual_review_required"] = True
    target = episode / "testes/qa-video.json"
    tmp = target.with_suffix(".part")
    tmp.write_text(json.dumps(result, ensure_ascii=False, indent=2))
    tmp.replace(target)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return result["passed"]


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("episode", type=Path)
    p.add_argument("--expected-phrases", type=int, choices=(4, 14), default=14)
    a = p.parse_args()
    raise SystemExit(0 if validate(a.episode, a.expected_phrases) else 2)

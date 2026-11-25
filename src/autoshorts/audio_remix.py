"""Recover missing channel music from saved stems, preserving encoded video."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

from autoshorts.remote_worker import atomic
from autoshorts.sound_policy import DEFAULT, select

DEFAULT_MUSIC = dict(arquivo="trilha", ganho=0.15)


def run(argv):
    return subprocess.run(
        argv, capture_output=True, text=True, check=True, timeout=600
    ).stdout


def video_hash(path):
    return run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-map",
            "0:v:0",
            "-c",
            "copy",
            "-f",
            "hash",
            "-hash",
            "sha256",
            "-",
        ]
    ).strip()


def remix(root, machine):
    report_path = root / "testes/mix-relatorio.json"
    report = json.loads(report_path.read_text())
    script = json.loads((root / "roteiro.json").read_text())
    policy = script.get("audioPolicy")
    if script.get("canalAutoShorts", {}).get("version") == 1:
        policy = DEFAULT.copy()
        script["audioPolicy"] = policy
    from autoshorts.rewind_policy import resolve

    rewind = resolve(root)
    fingerprint = (
        hashlib.sha256(
            json.dumps(
                dict(policy=policy, rewind=rewind) if rewind else policy, sort_keys=True
            ).encode()
        ).hexdigest()
        if policy or rewind
        else None
    )
    if report.get("music") and (
        (not policy and not rewind)
        or (
            report.get("audio_policy_sha256") == fingerprint
            and (not policy or report.get("master_gain_db") == -3)
        )
    ):
        atomic(root / "testes/music-remix.json", dict(changed=False))
        return
    if (root / "testes/central-receipt.json").exists() or (root / "entrega").exists():
        raise ValueError("Delivered or packaged output is immutable")
    cfg = script.get("trilha") or DEFAULT_MUSIC.copy()
    name = cfg.get("arquivo", "")
    if not re.fullmatch(r"[A-Za-z0-9_-]+", name):
        raise ValueError("Music must name a registered local sound")
    tracks = [
        machine / "motor/sons" / f"{name}.{suffix}" for suffix in ["wav", "ogg", "mp3"]
    ]
    track = next((p for p in tracks if p.is_file()), None)
    gain = cfg.get("ganho", 0.15)
    if track is None or not isinstance(gain, (int, float)) or not 0 <= gain <= 0.3:
        raise ValueError("Missing/invalid channel music")
    voice = root / "testes/mix-narracao.wav"
    effects = root / "testes/mix-efeitos.wav"
    if not voice.is_file() or not effects.is_file():
        raise ValueError("Saved stems required for audio-only recovery")
    total = json.loads((root / "timeline.json").read_text())["total"]
    chosen = None
    if policy:
        timeline = json.loads((root / "timeline.json").read_text())
        if "sons" not in timeline and policy.get("allowed"):
            raise ValueError(
                "Original effect events required; never guess from mixed audio"
            )
        chosen = select(timeline.get("sons", []), total, policy)
        effects = root / "testes/quiet-effects.wav"
        inputs, filters = [], []
        used = []
        for event in chosen:
            variants = sorted(
                p
                for p in (machine / "motor/sons").iterdir()
                if p.suffix in {".wav", ".ogg", ".mp3"}
                and re.sub(r"-\d+$", "", p.stem) == event["nome"]
            )
            if not variants:
                continue
            track_effect = variants[int(event["em"] * 7.31) % len(variants)]
            i = len(used)
            used.append(event)
            inputs += ["-i", str(track_effect)]
            filters.append(
                f"[{i}]aformat=sample_rates=48000:channel_layouts=stereo,"
                f"atrim=0:{event['dur']},"
                f"afade=t=out:st={max(0, event['dur'] - 0.25)}:d=0.25,"
                f"volume={event['ganho']},"
                f"adelay={round(event['em'] * 1000)}:all=1[e{i}]"
            )
        if used:
            filters.append(
                "".join(f"[e{i}]" for i in range(len(used)))
                + f"amix=inputs={len(used)}:normalize=0,apad,atrim=0:{total}[out]"
            )
            run(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-y",
                    *inputs,
                    "-filter_complex",
                    ";".join(filters),
                    "-map",
                    "[out]",
                    "-ar",
                    "48000",
                    "-ac",
                    "2",
                    str(effects),
                ]
            )
        else:
            run(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-y",
                    "-f",
                    "lavfi",
                    "-i",
                    "anullsrc=r=48000:cl=stereo",
                    "-t",
                    str(total),
                    str(effects),
                ]
            )
        chosen = used
    if rewind:
        from autoshorts.rewind_media import mix

        rewound_voice = root / "testes/mix-narracao-rewind.wav"
        receipt = mix(voice, rewound_voice, rewind)
        atomic(root / "testes/rewind-audio.json", receipt)
        voice = rewound_voice
    cfg_ef = script.get("efeitos", {})
    if policy:
        cfg_ef = dict(ganho=0.12, abaixa=True)
        script["efeitos"] = cfg_ef
    gain_ef = cfg_ef.get("ganho", 1.2 if cfg_ef.get("abaixa") else 0.855)
    graph = (
        (
            "[0]aformat=channel_layouts=stereo,asplit=3[voz][sc][scEf];"
            f"[1]volume={gain_ef},acompressor=threshold=0.06:ratio=4:attack=5:release=150,"
            "alimiter=limit=0.18:attack=3:release=80:level=false[efc];"
            "[efc][scEf]sidechaincompress=threshold=0.012:ratio=3:attack=8:release=350[ef];"
        )
        if cfg_ef.get("abaixa")
        else (
            "[0]aformat=channel_layouts=stereo,asplit[voz][sc];"
            f"[1]volume={gain_ef}[ef];"
        )
    )
    graph += (
        f"[2]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total:.3f},volume={gain},"
        f"afade=t=in:d=0.6,afade=t=out:st={total - 1.5:.3f}:d=1.5[tr];"
        "[tr][sc]sidechaincompress=threshold=0.04:ratio=3:attack=30:release=400[trd];"
        "[voz][ef][trd]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-3:LRA=11,"
        "aresample=48000,alimiter=limit=0.66:level=false:attack=1"
        + (",volume=-3dB" if policy else "")
        + "[out]"
    )
    output = root / "testes/music-recovery.wav"
    video = root / "video.mp4"
    partial = root / ".music-recovery.mp4"
    archive = (
        root
        / "versoes"
        / (
            "mix-before-"
            + (fingerprint[:12] + "-master-minus3" if policy else "music-v1")
        )
    )
    archive.mkdir(parents=True, exist_ok=True)
    before = video_hash(video)
    run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(voice),
            "-i",
            str(effects),
            "-stream_loop",
            "-1",
            "-i",
            str(track),
            "-filter_complex",
            graph,
            "-map",
            "[out]",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(output),
        ]
    )
    run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(video),
            "-i",
            str(output),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-t",
            f"{total:.3f}",
            "-movflags",
            "+faststart",
            str(partial),
        ]
    )
    if before != video_hash(partial):
        raise ValueError("Encoded video changed during audio recovery")
    for name in [
        "mix-relatorio.json",
        "mix-final.wav",
        "qa-video.json",
        "qa-fala-mix.json",
    ]:
        source = root / "testes" / name
        if source.exists():
            shutil.copy2(source, archive / name)
    shutil.copy2(root / "roteiro.json", archive / "roteiro.json")
    shutil.copy2(video, archive / "video.mp4")
    partial.replace(video)
    output.replace(root / "testes/mix-final.wav")
    script["trilha"] = cfg
    atomic(root / "roteiro.json", script)
    report["music"] = dict(
        path=str(track.relative_to(machine)),
        sha256=hashlib.sha256(track.read_bytes()).hexdigest(),
    )
    if rewind:
        report["audio_policy_sha256"] = fingerprint
    if policy:
        report.update(
            audio_policy_sha256=fingerprint,
            master_gain_db=-3,
            effects_used=len(chosen),
            effects_selected=chosen,
            effects_gain=gain_ef,
            effects_ducking=bool(cfg_ef.get("abaixa")),
        )
    report["duration"] = float(
        run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "csv=p=0",
                str(root / "testes/mix-final.wav"),
            ]
        )
    )
    atomic(report_path, report)
    atomic(
        root / "testes/music-remix.json",
        dict(changed=True, video_stream_unchanged=True, music=report["music"]),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("episode", type=Path)
    parser.add_argument("--machine", required=True, type=Path)
    args = parser.parse_args()
    remix(args.episode, args.machine)

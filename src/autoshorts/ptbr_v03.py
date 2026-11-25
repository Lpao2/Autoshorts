"""Thin production binding to the approved PT-BR v0.3 lab; no model/engine rewrite."""

from __future__ import annotations

import argparse
import hashlib
import importlib
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import wave
from functools import lru_cache
from pathlib import Path
from types import SimpleNamespace

from autoshorts import voice_director_v05 as director
from autoshorts.remote_worker import atomic

REPO = Path(__file__).resolve().parents[2]
CONFIG = REPO / "config/production/tts-ptbr-v03.json"
VENDOR = Path(__file__).with_name("vendor") / "tts_ptbr_v03"
MODEL = "chatterbox-ptbr-v03"


@lru_cache
def lab_modules():
    # Bind the original absolute lab imports locally; another installed lab must
    # never shadow the production snapshot (including its strict decoder guard).
    saved = {name: sys.modules.get(name) for name in ("tts_lab", "direction_v03")}
    loaded = []
    try:
        for name in ("tts_lab", "direction_v03", "tts_v03"):
            spec = importlib.util.spec_from_file_location(
                "autoshorts_ptbr_v03_" + name, VENDOR / (name + ".py")
            )
            module = importlib.util.module_from_spec(spec)
            sys.modules[spec.name] = module
            spec.loader.exec_module(module)
            loaded.append(module)
            if name in saved:
                sys.modules[name] = module
        return tuple(loaded)
    finally:
        for name, module in saved.items():
            if module is None:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = module


def sha(p):
    with Path(p).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


@lru_cache(maxsize=32)
def model_file_sha(path, size, mtime):
    return sha(path)


def settings():
    cfg = json.loads(CONFIG.read_text())
    director.enabled(cfg)
    # The existing lab validator, including the five real profiles, is authoritative.
    with tempfile.TemporaryDirectory() as directory:
        p = Path(directory) / "direction.json"
        p.write_text(json.dumps(cfg["direction"]))
        lab_modules()[1].load_config(p)
    weights = []
    for name in [
        "t3_pt_br.safetensors",
        "s3gen.pt",
        "ve.pt",
        "grapheme_mtl_merged_expanded_v1.json",
    ]:
        p = (Path(cfg["model_dir"]) / name).resolve(strict=True)
        s = p.stat()
        weights.append([name, model_file_sha(str(p), s.st_size, s.st_mtime_ns)])
    identity = dict(
        model=MODEL,
        weights=weights,
        config=cfg["direction"],
        voice_director=cfg.get("voice_director", {}),
        director_source=sha(director.__file__),
        sources=[
            sha(VENDOR / n) for n in ["tts_lab.py", "direction_v03.py", "tts_v03.py"]
        ],
        bridge=sha(__file__),
    )
    cfg["version"] = hashlib.sha256(
        json.dumps(identity, sort_keys=True).encode()
    ).hexdigest()
    cfg["weights"] = weights
    return cfg


def voice(current, language="pt"):
    if (
        language.lower().replace("_", "-") not in ("pt", "pt-br")
        or current.get("motor") != "chatterbox"
    ):
        return current
    cfg = settings()
    if not cfg["enabled"] or current.get("modelo") == "chatterbox-multilingual":
        return current
    out = {
        **current,
        "modelo": MODEL,
        "versaoModelo": cfg["version"],
        "id": cfg["reference"],
        "referencia": cfg["reference"],
        "acelerar": 1,
        "limiteAceleracao": 1,
        "velocidade": 1,
    }
    for name in [
        "exaggeration",
        "cfg_weight",
        "temperature",
        "fallback",
        "emocao",
        "preset",
    ]:
        out.pop(name, None)
    if director.enabled(cfg):
        out["voiceDirector"] = director.VERSION
    return out


def intent(text, explicit=None):
    if explicit in ["neutro", "neutra", "neutral"]:
        return "explicacao"
    if explicit:
        if explicit not in lab_modules()[0].INTENTS:
            raise ValueError("Unknown vocal intent: " + explicit)
        return explicit
    low = text.lower()
    if any(w in low for w in ["cuidado", "atenção", "atencao", "perigo", "nunca "]):
        return "alerta"
    if "?" in text:
        return "curiosidade"
    if any(w in low for w in ["porém", "porem", "enquanto", "mas ", "em vez"]):
        return "contraste"
    if "!" in text:
        return "descoberta"
    return "explicacao"


def load_model():
    cfg = settings()
    lab = lab_modules()[0]
    return lab.load_chatterbox(
        SimpleNamespace(
            engine="chatterbox-ptbr", model_dir=Path(cfg["model_dir"]), device="cpu"
        )
    )


def synthesize(model, request, output):
    """Resume segment cache; use the selected AutoShorts direction and PCM join."""
    cfg = settings()
    lab, direction, tts = lab_modules()
    if request.get("direction_version") != cfg["version"]:
        raise ValueError("Direction/model identity changed; refresh voice snapshot")
    if request["speed"] != 1:
        raise ValueError(
            "v0.3 synthesis speed must be 1; timing is measured after generation"
        )
    ref = Path(request["reference"])
    reference_sha = sha(ref)
    active = director.enabled(cfg)
    kinds = []
    if active:
        chunks, pauses, kinds = director.plan(request["input"], cfg, direction.Chunk)
    else:
        chunks = direction.chunk_text(
            request["input"],
            intent(request["input"], request.get("intent")),
            cfg["direction"],
        )
        pauses = [
            cfg["direction"]["pausas_ms"][c.pause_after] if c.pause_after else 0
            for c in chunks[:-1]
        ]
    paths = []
    segments = []
    folder = Path(cfg["cache"]) / "segments"
    folder.mkdir(parents=True, exist_ok=True)
    seed = request.get("seed", 42)
    for chunk in chunks:
        spec = dict(
            text=chunk.text,
            params=chunk.params,
            intent=chunk.effective_intent,
            weights=cfg["weights"],
            reference=reference_sha,
            seed=seed,
            lab_sources=[
                sha(VENDOR / n)
                for n in ["tts_lab.py", "direction_v03.py", "tts_v03.py"]
            ],
        )
        if active:
            spec["seed_policy"] = "fixed-per-block"
        key = hashlib.sha256(
            json.dumps(spec, sort_keys=True, ensure_ascii=False).encode()
        ).hexdigest()
        path = folder / (key + ".wav")
        info = path.with_suffix(".json")
        cached = False
        if path.exists() and info.exists():
            try:
                cached = (
                    sha(path) == json.loads(info.read_text())["sha256"]
                    and lab.wav_metrics(path)["duration_sec"] >= 0.35
                )
            except (ValueError, KeyError, OSError, wave.Error):
                cached = False
        if not cached:
            tmp = path.with_name("." + key + "." + str(os.getpid()) + ".partial.wav")
            try:
                lab.set_seed(seed if active else (seed + int(key[:8], 16)) % (2**32))
                tts.speak(model, SimpleNamespace(reference_wav=ref), chunk, tmp)
                metrics = lab.wav_metrics(tmp)
                if metrics["duration_sec"] < 0.35 or metrics["rms_dbfs"] < -55:
                    raise ValueError("Incomplete/silent segment")
                os.replace(tmp, path)
                atomic(info, {**spec, **metrics})
            finally:
                tmp.unlink(missing_ok=True)
        paths.append(path)
        segments.append(
            dict(
                text=chunk.text,
                intent=chunk.effective_intent,
                params=chunk.params,
                cache=cached,
                sha256=sha(path),
            )
        )
    joined = tts.join_pcm(
        paths, pauses, Path(output), cfg["direction"]["silencio_limiar_dbfs"]
    )
    return dict(
        segments=segments,
        pause_targets_ms=pauses,
        inserted_silence_ms=joined["inserted_silence_ms"],
        model_version=cfg["version"],
        voice_director=director.VERSION if active else "disabled",
        transitions=kinds,
        internal_pause_edits=False,
    )


def boundaries(spec):
    """Compensate the native renderer's 100ms gap, never duplicate existing silence."""
    tts = lab_modules()[2]
    paths = [Path(r["wav"]) for r in spec["rows"]]
    raw = [tts._read_pcm_mono(p) for p in paths]
    if len({sr for sr, _ in raw}) != 1:
        raise ValueError("Boundary sample rates differ")
    sr = raw[0][0]
    edges = [tts._silence_edges(b, sr, spec["threshold"]) for _, b in raw]
    out = []
    for i, (row, (_rate, data)) in enumerate(zip(spec["rows"], raw, strict=True)):
        missing = 0
        target = spec["target_ms"]
        kind = "legacy"
        if (
            spec.get("voice_director") == director.VERSION
            and i + 1 < len(paths)
            and row.get("engine", "chatterbox") == "chatterbox"
            and spec["rows"][i + 1].get("engine", "chatterbox") == "chatterbox"
        ):
            cfg = settings()
            if director.enabled(cfg):
                kind = director.transition(row["text"], spec["rows"][i + 1]["text"])
                target = cfg["voice_director"]["pause_targets_ms"][kind]
        if i + 1 < len(paths):
            missing = max(
                0,
                round(sr * (target - 100) / 1000) - edges[i][1] - edges[i + 1][0],
            )
        key = hashlib.sha256(
            json.dumps([sha(paths[i]), missing, sr]).encode()
        ).hexdigest()
        dest = paths[i].parent.parent / "ptbr-v03-boundaries" / (key + ".wav")
        dest.parent.mkdir(exist_ok=True)
        expected = data + b"\0\0" * missing
        try:
            valid = dest.exists() and tts._read_pcm_mono(dest) == (sr, expected)
        except (ValueError, OSError, wave.Error, EOFError):
            valid = False
        if not valid:
            temp = dest.with_suffix("." + str(os.getpid()) + ".part")
            try:
                with wave.open(str(temp), "wb") as f:
                    f.setnchannels(1)
                    f.setsampwidth(2)
                    f.setframerate(sr)
                    f.writeframes(expected)
                os.replace(temp, dest)
            finally:
                temp.unlink(missing_ok=True)
        original = row.get("metadata") or {}
        meta = {
            **original,
            "sha256": sha(dest),
            "raw_sha256": sha(paths[i]),
            "boundary_added_ms": round(1000 * missing / sr, 3),
            "native_gap_ms": 100,
            "target_gap_ms": target,
            "transition": kind,
            "duration": (len(data) // 2 + missing) / sr,
            "source_wav": str(paths[i]),
        }
        out.append({**row, "wav": str(dest), "metadata": meta})
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["identity", "gaps", "render"])
    parser.add_argument("path", nargs="?")
    parser.add_argument("args", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if args.action == "identity":
        print(json.dumps(settings()))
        return
    if args.action == "gaps":
        print(json.dumps(boundaries(json.loads(Path(args.path).read_text()))))
        return
    root = Path(args.path).resolve()
    machine = root.parent.parent
    argv = [
        "node",
        "--require",
        str(Path(__file__).with_name("assets") / "ptbr-v03-render.cjs"),
        str(machine / "motor/render.js"),
        str(root),
    ] + [a for a in args.args if a != "--"]
    raise SystemExit(subprocess.call(argv, cwd=machine))


if __name__ == "__main__":
    main()

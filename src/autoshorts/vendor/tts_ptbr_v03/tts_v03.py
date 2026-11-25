#!/usr/bin/env python3
"""Laboratório experimental de narração com direção vocal v0.3 (PT-BR).

Não chama servidores, não altera modelos, não publica nem ativa serviços.
Executa o modelo SOMENTE quando o usuário chamar `generate` explicitamente.
"""
from __future__ import annotations

import argparse
import array
import html
import json
import math
import os
import sys
import time
import wave
from pathlib import Path
from typing import Any

import tts_lab as lab
from direction_v03 import Chunk, chunk_text, load_config

VERSION = "direcao-0.3.0"
DEFAULT_CONFIG = Path(__file__).resolve().parent / "config" / "direcao_v03.json"
DEFAULT_CORPUS = Path(__file__).resolve().parent / "corpus" / "engenharia_educativa_80s.json"


def _resolve_dir(path: str | Path) -> Path:
    return Path(path).expanduser().resolve()


def _silence_edges(frames: bytes, sr: int, dbfs: float) -> tuple[int, int]:
    """Estima silêncio inicial/final sem remover nem recortar o áudio.

    Blocos de ~5 ms; um bloco com qualquer amostra acima do limiar é tratado como voz.
    """
    samples = array.array("h")
    samples.frombytes(frames)
    if sys.byteorder != "little":
        samples.byteswap()
    if not samples:
        raise ValueError("WAV vazio")
    frame_step = max(1, round(sr * .005))
    amplitude = round(32768 * 10 ** (dbfs / 20))
    total = len(samples)
    first_active = total
    last_active = -1
    for lo in range(0, total, frame_step):
        hi = min(lo + frame_step, total)
        if any(abs(s) > amplitude for s in samples[lo:hi]):
            first_active = min(first_active, lo)
            last_active = hi - 1
    if last_active < 0:
        raise ValueError("WAV sem sinal acima do limiar de silêncio")
    return first_active, max(0, total - (last_active + 1))


def _read_pcm_mono(path: Path) -> tuple[int, bytes]:
    with wave.open(str(path), "rb") as f:
        if f.getnchannels() != 1 or f.getsampwidth() != 2 or f.getcomptype() != "NONE":
            raise ValueError(f"WAV deve ser PCM16 mono: {path}")
        rate = f.getframerate()
        data = f.readframes(f.getnframes())
    if rate <= 0 or not data:
        raise ValueError(f"WAV vazio: {path}")
    return rate, data


def join_pcm(paths: list[Path], pause_ms: list[int], dst: Path, threshold_dbfs: float) -> dict[str, Any]:
    """Junta trechos, preenchendo somente o silêncio que FALTA até a pausa alvo.

    Gaps têm comprimento N-1. Os silêncios existentes nas extremidades são preservados.
    Nunca corta a cauda da fala e nunca muda a duração por time-stretch.
    """
    if not paths or len(pause_ms) != len(paths) - 1:
        raise ValueError("Lista de WAVs/pausas incompatível")
    if any(type(x) is not int or x < 0 or x > 2000 for x in pause_ms):
        raise ValueError("Pausa fora dos limites")
    raw = [_read_pcm_mono(p) for p in paths]
    sr = raw[0][0]
    if any(rate != sr for rate, _ in raw):
        raise ValueError("Sample rates diferentes; não combinar áudio sem resampling explícito")
    edges = [_silence_edges(data, sr, threshold_dbfs) for _, data in raw]
    padding = []
    for i, ms in enumerate(pause_ms):
        trailing = edges[i][1]
        leading = edges[i + 1][0]
        missing = max(0, round(sr * ms / 1000) - trailing - leading)
        padding.append(missing)
    dst.parent.mkdir(parents=True, exist_ok=True)
    partial = dst.with_name(f".{dst.stem}.{os.getpid()}.partial.wav")
    try:
        with wave.open(str(partial), "wb") as f:
            f.setnchannels(1)
            f.setsampwidth(2)
            f.setframerate(sr)
            for i, (_, data) in enumerate(raw):
                f.writeframes(data)
                if i < len(padding) and padding[i]:
                    f.writeframes(b"\0\0" * padding[i])
        check = lab.wav_metrics(partial)
        os.replace(partial, dst)
    finally:
        partial.unlink(missing_ok=True)
    return {"inserted_silence_ms": [round(n * 1000 / sr, 2) for n in padding], "metrics": check}


def speak(model: Any, args: Any, chunk: Chunk, dst: Path) -> None:
    """Único ponto de inferência do Chatterbox; parâmetros reais e verificáveis."""
    import soundfile as sf
    wav = model.generate(chunk.text, language_id="pt",
                         audio_prompt_path=str(args.reference_wav), **chunk.params)
    sf.write(str(dst), wav.detach().cpu().squeeze().numpy(), model.sr, subtype="PCM_16")


def _prepare(args: Any) -> tuple[list[dict[str, str]], dict[str, Any], dict[str, Any]]:
    args.engine = "chatterbox-ptbr"
    args.model_dir = lab.require_dir(args.model_dir, "--model-dir")
    args.reference_wav = lab.require_file(args.reference_wav, "--reference-wav")
    cfg = load_config(args.config)
    cases = lab.load_cases(args.cases_file)
    if args.case != "all" and args.case not in {c["id"] for c in cases}:
        raise ValueError("Cena não encontrada: " + args.case)
    spec = {
        "version": VERSION,
        "engine": "chatterbox-ptbr",
        "checkpoint_id": args.checkpoint_id,
        "checkpoint_metadata": lab.fingerprint_folder(args.model_dir),
        "reference_sha256": lab.sha_file(args.reference_wav),
        "seed": args.seed,
        "device": args.device,
        "config": cfg,
        "cases": cases,
        "speed": 1,
        "caption_policy": "original-preserved",
        "no_fallback": True,
    }
    return cases, cfg, spec


def _safe_output_directory(target: Path, spec: dict[str, Any]) -> dict[str, Any]:
    manifest_path = target / "manifest.json"
    if target.exists() and not manifest_path.exists() and any(target.iterdir()):
        raise ValueError("Diretório contém arquivos sem manifesto v0.3; use outro caminho")
    target.mkdir(parents=True, exist_ok=True)
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        if manifest.get("spec") != spec:
            raise ValueError("Configuração diferente do cache v0.3; use um diretório NOVO")
    else:
        manifest = {"spec": spec, "segments": {}, "clips": {}}
        lab.save_json_atomic(manifest_path, manifest)
    return manifest


def _verified_cache(path: Path, old: dict | None) -> bool:
    if not path.exists():
        return False
    if not old or old.get("sha256") != lab.wav_metrics(path)["sha256"]:
        raise ValueError(f"Arquivo já existe mas não corresponde ao manifesto: {path}")
    return True


def generate(args: Any) -> None:
    cases, cfg, spec = _prepare(args)
    target = _resolve_dir(args.output)
    manifest = _safe_output_directory(target, spec)
    selected = [c for c in cases if args.case in ("all", c["id"])]
    model = None
    args.device = "cpu"  # CPU explicitamente; não tentar usar ROCm/CUDA na RX 590.
    for case in selected:
        chunks = chunk_text(case["speech"], case["intent"], cfg)
        scene_id = case["id"]
        entries = manifest["segments"].setdefault(scene_id, {})
        paths: list[Path] = []
        for i, chunk in enumerate(chunks):
            # Seed derivada de índices determinísticos, não do hash() randomizado do Python.
            chunk_seed = args.seed + i + int(lab.output_key({"case_id": scene_id})[:6], 16)
            key = lab.output_key({"spec": spec, "case_id": scene_id, "ordinal": i,
                                  "chunk": {"text": chunk.text, "params": chunk.params,
                                            "effective_intent": chunk.effective_intent, "seed": chunk_seed}})
            name = f"{scene_id}-{i:02}-{key}.wav"
            path = target / "segments" / scene_id / name
            paths.append(path)
            if _verified_cache(path, entries.get(str(i))):
                print(f"CACHE HIT {scene_id} [{i+1}/{len(chunks)}]")
                continue
            path.parent.mkdir(parents=True, exist_ok=True)
            tmp = path.with_name(f".{path.stem}.{os.getpid()}.partial.wav")
            started = time.monotonic()
            try:
                lab.set_seed(chunk_seed)
                if model is None:
                    model = lab.load_chatterbox(args)
                speak(model, args, chunk, tmp)
                metrics = lab.wav_metrics(tmp)
                if metrics["duration_sec"] < .35 or metrics["rms_dbfs"] < -55:
                    raise ValueError(f"Áudio curto ou silencioso: {scene_id} trecho {i}: {metrics}")
                os.replace(tmp, path)
                entries[str(i)] = {"file": str(path.relative_to(target)), "text": chunk.text,
                                   "intent": chunk.effective_intent, "params": chunk.params,
                                   "seed": chunk_seed, "generation_seconds": round(time.monotonic()-started, 2), **metrics}
                lab.save_json_atomic(target / "manifest.json", manifest)
                print(f"OK trecho {scene_id} [{i+1}/{len(chunks)}] {metrics['duration_sec']}s")
            finally:
                tmp.unlink(missing_ok=True)
        pauses = [cfg["pausas_ms"][c.pause_after] if c.pause_after else 0 for c in chunks[:-1]]
        scene_key = lab.output_key({"spec": spec, "case": case, "segments": [entries[str(i)]["sha256"] for i in range(len(chunks))], "pauses": pauses})
        scene_file = target / f"{scene_id}-{scene_key}.wav"
        old_clip = manifest["clips"].get(scene_id)
        if not _verified_cache(scene_file, old_clip):
            joined = join_pcm(paths, pauses, scene_file, cfg["silencio_limiar_dbfs"])
            manifest["clips"][scene_id] = {
                "file": scene_file.name, "caption": case["caption"], "speech": case["speech"],
                "intent": case["intent"], "segments": len(chunks), "pause_targets_ms": pauses,
                "inserted_silence_ms": joined["inserted_silence_ms"],
                "generate_seconds": sum(entries[str(i)]["generation_seconds"] for i in range(len(chunks))),
                **joined["metrics"],
            }
            lab.save_json_atomic(target / "manifest.json", manifest)
        print(f"CENA {scene_id}: {manifest['clips'][scene_id]['duration_sec']}s -> {scene_file}")
    if args.case == "all":
        assemble(target, cases, cfg["pausas_ms"]["entre_cenas"] , cfg["silencio_limiar_dbfs"])
    print("Manifesto:", target / "manifest.json")


def assemble(root: Path, cases: list[dict[str, str]], target_ms: int, threshold: float) -> None:
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf8"))
    clips = manifest.get("clips", {})
    missing = [case["id"] for case in cases if case["id"] not in clips]
    if missing:
        raise ValueError("Prévia completa exige todas as cenas. Faltam: " + ", ".join(missing))
    paths = [root / clips[case["id"]]["file"] for case in cases]
    for case, path in zip(cases, paths):
        if not _verified_cache(path, clips.get(case["id"])):
            raise ValueError("WAV ausente: " + str(path))
    dst = root / "roteiro_completo_v03.wav"
    if _verified_cache(dst, manifest.get("preview")):
        print("CACHE HIT prévia completa:", dst)
        return
    joined = join_pcm(paths, [target_ms] * (len(paths)-1), dst, threshold)
    manifest["preview"] = {"file": dst.name, "scene_gap_target_ms": target_ms,
                           "inserted_silence_ms": joined["inserted_silence_ms"], **joined["metrics"]}
    lab.save_json_atomic(root / "manifest.json", manifest)
    print(f"PRÉVIA COMPLETA: {joined['metrics']['duration_sec']}s -> {dst}")


def compare(args: Any) -> None:
    dirs = [("PT-BR original v0.2", lab.require_dir(args.baseline_dir, "--baseline-dir")),
            ("PT-BR direção v0.3", lab.require_dir(args.refined_dir, "--refined-dir"))]
    if args.third_dir:
        dirs.append(("Terceiro modelo", lab.require_dir(args.third_dir, "--third-dir")))
    manifests = []
    for label, folder in dirs:
        path = folder / "manifest.json"
        if not path.is_file():
            raise FileNotFoundError(f"Sem manifesto: {path}")
        manifests.append((label, folder, json.loads(path.read_text(encoding="utf8"))))
    scenes = manifests[1][2]["spec"]["cases"]
    rows = []
    for scene in scenes:
        cells = [f"<td><b>{html.escape(scene['id'])}</b><p>{html.escape(scene['caption'])}</p></td>"]
        for label, folder, manifest in manifests:
            clip = manifest.get("clips", {}).get(scene["id"])
            if not clip:
                cells.append("<td><em>Não gerado</em></td>")
                continue
            wav = folder / clip["file"]
            if not wav.is_file() or lab.wav_metrics(wav)["sha256"] != clip.get("sha256"):
                raise ValueError("WAV inválido/alterado: " + str(wav))
            uri = html.escape(wav.as_uri(), quote=True)
            text = f"{clip['duration_sec']} s"
            cells.append(f'<td><audio controls preload="none" src="{uri}"></audio><small>{html.escape(text)}</small></td>')
        rows.append("<tr>" + "".join(cells) + "</tr>")
    headings = "".join("<th>" + html.escape(label) + "</th>" for label, _, _ in manifests)
    page = '''<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<title>AutoShorts — comparação v0.3</title><style>
body{font:15px system-ui;background:#f5f6f8;color:#1d2430;max-width:1440px;margin:2rem auto;padding:0 16px}
h1{font-size:25px}table{width:100%;border-collapse:collapse;background:white}
th,td{border:1px solid #dbe0e7;text-align:left;padding:12px;vertical-align:top}
th{background:#e5eaf3}td:first-child{width:28%}audio{width:100%;min-width:170px}
small{display:block;color:#566; margin-top:8px}em{color:#777}p{line-height:1.45}
</style><h1>Escuta A/B — narração de engenharia</h1>
<p>Compare a mesma cena em cada coluna, com volume semelhante. O segundo áudio usa pausas-alvo e perfis de intenção.
As amostras foram geradas localmente; nenhuma nota ou opinião foi atribuída automaticamente.</p>
<table><thead><tr><th>Cena e legenda original</th>''' + headings + "</tr></thead><tbody>" + "".join(rows) + "</tbody></table></html>"
    out = _resolve_dir(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf8")
    print("Comparador A/B:", out)


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Direção vocal v0.3 — laboratório isolado")
    sub = p.add_subparsers(dest="cmd", required=True)
    g = sub.add_parser("generate", help="Gera cenas PT-BR com intenção e pausas, sem alterar baseline")
    g.add_argument("--model-dir", required=True)
    g.add_argument("--reference-wav", required=True)
    g.add_argument("--checkpoint-id", default="ResembleAI-pt-br-v3-experimental")
    g.add_argument("--cases-file", default=str(DEFAULT_CORPUS))
    g.add_argument("--config", default=str(DEFAULT_CONFIG))
    g.add_argument("--case", default="all")
    g.add_argument("--seed", type=int, default=42)
    g.add_argument("--device", choices=["cpu"], default="cpu")
    g.add_argument("--output", required=True)
    g.set_defaults(fn=generate)
    c = sub.add_parser("compare", help="Gera HTML com comparação da baseline e da v0.3")
    c.add_argument("--baseline-dir", required=True)
    c.add_argument("--refined-dir", required=True)
    c.add_argument("--third-dir", help="Opcional: Qwen para comparação")
    c.add_argument("--output", required=True)
    c.set_defaults(fn=compare)
    l = sub.add_parser("plan", help="Mostra cortes/intenção/parâmetros sem gerar áudio")
    l.add_argument("--cases-file", default=str(DEFAULT_CORPUS))
    l.add_argument("--config", default=str(DEFAULT_CONFIG))
    l.add_argument("--case", default="all")
    def _plan(a):
        cfg = load_config(a.config)
        cases = lab.load_cases(a.cases_file)
        for case in cases:
            if a.case not in ("all", case["id"]):
                continue
            for i, chunk in enumerate(chunk_text(case["speech"], case["intent"], cfg), 1):
                print(f"{case['id']} [{i}] {chunk.effective_intent}: {chunk.text!r} | parâmetros={chunk.params} | pausa={chunk.pause_after}")
    l.set_defaults(fn=_plan)
    args = p.parse_args(argv)
    try:
        args.fn(args)
    except (OSError, RuntimeError, ValueError, ImportError, KeyError) as e:
        print(f"ERRO ({type(e).__name__}): {e}", file=sys.stderr)
        return 2
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

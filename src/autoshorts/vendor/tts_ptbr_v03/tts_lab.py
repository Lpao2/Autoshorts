#!/usr/bin/env python3
"""Laboratório isolado de TTS PT-BR para AutoShorts.

NÃO integra com a produção, NÃO baixa pesos e NÃO liga serviços.
Requer runtimes dos modelos instalados em ambientes virtuais separados.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import os
import random
import re
import shutil
import struct
import sys
import tempfile
import time
import wave
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

VERSION = "pilot-0.2.1"
CASES = [
    {"id": "pergunta", "intent": "curiosidade", "caption": "Por que a engrenagem maior gira mais devagar?", "speech": "Por que a engrenagem maior gira mais devagar?"},
    {"id": "descoberta", "intent": "descoberta", "caption": "Porque ela tem o dobro de dentes!", "speech": "Porque ela tem o dobro de dentes!"},
    {"id": "explicacao", "intent": "contraste", "caption": "A velocidade cai pela metade, porém o torque aumenta proporcionalmente. As peças têm 12 dentes e giram duas vezes mais devagar.", "speech": "A velocidade cai pela metade, porém o tórque aumenta proporcionalmente. As peças têm doze dentes e giram duas vezes mais devagar."},
]
INTENTS = {
    "curiosidade": "Ask this as a genuinely curious question, with a natural rising intonation. Clear Brazilian Portuguese, calm and educational.",
    "explicacao": "Explain calmly and clearly in Brazilian Portuguese, with natural pacing, stressing the key concept without exaggeration.",
    "descoberta": "Answer with a warm sense of discovery in Brazilian Portuguese. Light enthusiasm, not shouting.",
    "alerta": "Deliver a short, attentive warning in Brazilian Portuguese without sounding alarmist.",
    "contraste": "Explain a technical contrast in Brazilian Portuguese. Give subtle emphasis to the opposing terms and preserve a natural pause.",
}
CHATTERBOX_PROFILES = {
    "atual": {"exaggeration": .95, "temperature": .65, "cfg_weight": .7},
    "moderado": {"exaggeration": .6, "temperature": .8, "cfg_weight": .45},
}
QWEN_MODES = {"qwen-base": "Base", "qwen-custom": "CustomVoice", "qwen-design": "VoiceDesign"}


def load_cases(path: str | None) -> list[dict[str, str]]:
    """Retorna corpus fixo ou um JSON externo de cenas, com validacao estrita."""
    if not path:
        return CASES
    src = require_file(path, "--cases-file")
    data = json.loads(src.read_text(encoding="utf-8"))
    if not isinstance(data, list) or not (1 <= len(data) <= 30):
        raise ValueError("Corpus deve ser uma lista de 1 a 30 cenas")
    ids: set[str] = set()
    for i, c in enumerate(data, 1):
        if not isinstance(c, dict) or set(c) != {"id", "intent", "caption", "speech"}:
            raise ValueError(f"Cena {i}: campos exigidos id, intent, caption, speech")
        if not isinstance(c["id"], str) or not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,49}", c["id"]):
            raise ValueError(f"Cena {i}: identificador invalido")
        if c["id"] in ids:
            raise ValueError(f"Cena {i}: identificador repetido {c['id']}")
        ids.add(c["id"])
        if c["intent"] not in INTENTS:
            raise ValueError(f"Cena {i}: intencao desconhecida {c['intent']}")
        for key in ("caption", "speech"):
            if not isinstance(c[key], str) or not (2 <= len(c[key].strip()) <= 1200):
                raise ValueError(f"Cena {i}: campo {key} vazio ou longo demais")
    return data


def list_cases(args):
    cases = load_cases(args.cases_file)
    total = 0
    for c in cases:
        n = len(c["speech"].split())
        total += n
        print(f"{c['id']:<31} {c['intent']:<11} {n:3} palavras  {c['caption']}")
    print(f"TOTAL: {len(cases)} cenas / {total} palavras / estimativa "
          f"{60 * total / 180:.0f}–{60 * total / 140:.0f} s (140–180 palavras/minuto)")
    print("Tempo real varia por modelo, pausas e pontuacao; somente WAVs podem confirmar 60 s.")


def sha_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for part in iter(lambda: f.read(1024 * 1024), b""):
            h.update(part)
    return h.hexdigest()


def fingerprint_folder(folder: Path) -> dict[str, Any]:
    """Identificador leve para auditar o checkpoint; não equivale a hash dos pesos."""
    records = []
    for p in sorted(folder.rglob("*")):
        if p.is_file():
            st = p.stat()
            records.append([str(p.relative_to(folder)), st.st_size, st.st_mtime_ns])
    return {"directory": str(folder.resolve()), "files": records}


def output_key(record: dict[str, Any]) -> str:
    return hashlib.sha256(json.dumps(record, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()[:20]


def wav_metrics(path: Path) -> dict[str, Any]:
    with wave.open(str(path), "rb") as f:
        ch, sr, sw, nf = f.getnchannels(), f.getframerate(), f.getsampwidth(), f.getnframes()
        if ch != 1 or sw != 2 or sr < 8000 or nf <= 0:
            raise ValueError(f"WAV inválido para o laboratório: channels={ch}, bits={sw*8}, sr={sr}, frames={nf}")
        total = 0
        peak = 0
        clipped = 0
        for _ in range((nf + 16383) // 16384):
            chunk = f.readframes(16384)
            for (s,) in struct.iter_unpack("<h", chunk):
                total += s*s
                peak = max(peak, abs(s))
                clipped += int(abs(s) >= 32760)
    return {"duration_sec": round(nf/sr, 3), "sample_rate": sr, "channels": ch,
            "peak_dbfs": round(20 * __import__("math").log10(max(peak, 1)/32768), 2),
            "rms_dbfs": round(20 * __import__("math").log10(max((total/nf)**.5, 1)/32768), 2),
            "clipped_samples": clipped, "sha256": sha_file(path)}


def require_file(p: str | None, name: str) -> Path:
    if not p:
        raise ValueError(f"{name} é obrigatório")
    path = Path(p).expanduser().resolve()
    if not path.is_file():
        raise FileNotFoundError(f"{name}: {path}")
    return path


def require_dir(p: str | None, name: str) -> Path:
    if not p:
        raise ValueError(f"{name} é obrigatório")
    path = Path(p).expanduser().resolve()
    if not path.is_dir():
        raise FileNotFoundError(f"{name}: {path}")
    return path


def set_seed(seed: int):
    random.seed(seed)
    try:
        import numpy as np
        np.random.seed(seed)
    except ImportError:
        pass
    try:
        import torch
    except ModuleNotFoundError as exc:
        if exc.name == "torch":
            return  # teste simulado e inspecao nao precisam instalar PyTorch
        raise
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def load_chatterbox(args):
    """Carrega V2 do runtime antigo; V3/PT-BR exigem API com t3_model."""
    import inspect
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    if args.engine == "chatterbox-ptbr":
        variant = "t3_pt_br.safetensors"
        names = ["ve.pt", variant, "s3gen.pt", "grapheme_mtl_merged_expanded_v1.json"]
    else:
        variant = "v2" if args.engine == "chatterbox-v2" else "v3"
        names = ["ve.pt", f"t3_mtl23ls_{variant}.safetensors", "s3gen.pt", "grapheme_mtl_merged_expanded_v1.json"]
    for name in names:
        if not (args.model_dir / name).is_file():
            raise FileNotFoundError(f"Checkpoint {args.engine} incompleto: falta {name}")

    loader = ChatterboxMultilingualTTS.from_local
    params = inspect.signature(loader).parameters
    if "t3_model" in params:
        if args.engine != "chatterbox-ptbr":
            return loader(str(args.model_dir), device=args.device, t3_model=variant)

        # The V3 S3Gen checkpoint deliberately omits two generated tokenizer
        # buffers. The upstream S3Token2Wav class lists these exact keys in
        # ignore_state_dict_missing, but from_local loads strictly. Tolerate
        # only those keys and fail on any other missing/unexpected weights.
        from chatterbox.models.s3gen import S3Gen
        original_load_state_dict = S3Gen.load_state_dict

        def _load_ptbr_decoder(self, state_dict, strict=True, **kwargs):
            result = original_load_state_dict(self, state_dict, strict=False, **kwargs)
            allowed_missing = {"tokenizer._mel_filters", "tokenizer.window"}
            missing = set(result.missing_keys)
            unexpected = set(result.unexpected_keys)
            if missing - allowed_missing or unexpected:
                raise RuntimeError(
                    f"S3Gen PT-BR incompatível: missing={sorted(missing)} "
                    f"unexpected={sorted(unexpected)} "
                    f"allowed_missing={sorted(allowed_missing)}"
                )
            if missing:
                print(f"S3Gen V3: ignorando apenas buffers esperados: {sorted(missing)}")
            return result

        S3Gen.load_state_dict = _load_ptbr_decoder
        try:
            return loader(str(args.model_dir), device=args.device, t3_model=variant)
        finally:
            S3Gen.load_state_dict = original_load_state_dict
    if args.engine == "chatterbox-v2":
        # API legada carrega V2 por padrão; não alterar tts-lab nem seus pesos.
        print("Chatterbox legado detectado: carregando checkpoint V2 padrão.")
        return loader(str(args.model_dir), device=args.device)
    raise RuntimeError(
        "O Chatterbox instalado só aceita from_local(ckpt_dir, device). "
        "Para V3/PT-BR, use uma instalação independente com suporte a t3_model; "
        "não substitua o ambiente de produção."
    )

def synthesize_chatterbox(args, case: dict[str, str], dst: Path, model):
    import soundfile as sf
    wav = model.generate(case["speech"], language_id="pt", audio_prompt_path=str(args.reference_wav),
                         **CHATTERBOX_PROFILES[args.profile])
    sf.write(str(dst), wav.detach().cpu().squeeze().numpy(), model.sr, subtype="PCM_16")


def load_qwen(args):
    import torch
    from qwen_tts import Qwen3TTSModel
    # CPU puro é o único backend portável garantido pelo roteiro. CUDA nunca é inferido da RX 590.
    if args.device != "cpu" and not torch.cuda.is_available():
        raise RuntimeError("Dispositivo solicitado sem suporte CUDA neste ambiente; use --device cpu")
    dtype = torch.float32 if args.device == "cpu" else torch.float16
    model = Qwen3TTSModel.from_pretrained(str(args.model_dir), device_map=args.device,
                                          dtype=dtype, attn_implementation="eager")
    mode = QWEN_MODES[args.engine]
    suffix = args.model_dir.name.lower().replace("-", "")
    if mode.lower().replace("voice", "") not in suffix and not args.allow_unverified_checkpoint:
        raise ValueError("O nome da pasta não identifica claramente o tipo do modelo. Renomeie a pasta ou use --allow-unverified-checkpoint após verificação.")
    return model

def synthesize_qwen(args, case: dict[str, str], dst: Path, model):
    import soundfile as sf
    if args.engine == "qwen-base":
        kwargs = {"text": case["speech"], "language": "Portuguese",
                  "ref_audio": str(args.reference_wav)}
        if args.reference_text:
            kwargs["ref_text"] = args.reference_text
        else:
            kwargs["x_vector_only_mode"] = True
        wavs, sr = model.generate_voice_clone(**kwargs)
    elif args.engine == "qwen-custom":
        if args.speaker not in set(model.get_supported_speakers()):
            raise ValueError("Voz não suportada: " + args.speaker)
        wavs, sr = model.generate_custom_voice(text=case["speech"], language="Portuguese",
                                               speaker=args.speaker, instruct=INTENTS[case["intent"]])
    else:
        wavs, sr = model.generate_voice_design(text=case["speech"], language="Portuguese",
                                               instruct=args.voice_description + " " + INTENTS[case["intent"]])
    sf.write(str(dst), wavs[0], sr, subtype="PCM_16")


def generate(args):
    cases = load_cases(args.cases_file)
    if args.case != "all" and args.case not in {c["id"] for c in cases}:
        raise ValueError(f"Caso desconhecido: {args.case}")
    args.model_dir = require_dir(args.model_dir, "--model-dir")
    if args.engine in ("chatterbox-ptbr", "chatterbox-v2", "chatterbox-v3", "qwen-base"):
        args.reference_wav = require_file(args.reference_wav, "--reference-wav")
    elif args.reference_wav:
        raise ValueError("Este motor não recebe WAV de referência. Use qwen-base para clonagem.")
    if args.engine == "qwen-base" and args.reference_text_file:
        args.reference_text = require_file(args.reference_text_file, "--reference-text-file").read_text(encoding="utf-8").strip()
        if not args.reference_text:
            raise ValueError("Arquivo de transcrição vazio")
    else:
        args.reference_text = None
    if args.engine == "qwen-base" and not args.reference_text and not args.allow_xvector_only:
        raise ValueError("Qwen Base requer --reference-text-file ou --allow-xvector-only (qualidade possivelmente inferior)")
    if args.engine.startswith("chatterbox") and args.profile not in CHATTERBOX_PROFILES:
        raise ValueError("Perfil Chatterbox desconhecido")
    if args.device != "cpu" and args.device != "cuda:0":
        raise ValueError("Use --device cpu ou --device cuda:0; não inferir GPU AMD")
    args.output = Path(args.output).expanduser().resolve()
    args.output.mkdir(parents=True, exist_ok=True)
    reference_hash = sha_file(args.reference_wav) if getattr(args, "reference_wav", None) else None
    spec = {"pilot_version": VERSION, "engine": args.engine, "model_id": args.checkpoint_id,
            "model_files": fingerprint_folder(args.model_dir), "profile": args.profile if args.engine.startswith("chatterbox") else None,
            "speaker": args.speaker if args.engine == "qwen-custom" else None,
            "voice_description": args.voice_description if args.engine == "qwen-design" else None,
            "reference_sha256": reference_hash, "reference_text": args.reference_text,
            "seed": args.seed, "device": args.device, "speed": 1.0, "language": "Portuguese/pt", "cases": cases}
    manifest_path = args.output / "manifest.json"
    if manifest_path.exists():
        existing = json.loads(manifest_path.read_text(encoding="utf8"))
        if existing.get("spec") != spec:
            raise ValueError("Esta pasta já pertence a outra configuração. Use um diretório novo (caches isolados).")
        manifest = existing
    else:
        manifest = {"spec": spec, "clips": {}}
    synth_fn = synthesize_chatterbox if args.engine.startswith("chatterbox") else synthesize_qwen
    load_fn = load_chatterbox if args.engine.startswith("chatterbox") else load_qwen
    selected = [c for c in cases if args.case in ("all", c["id"])]
    model = None  # lazy load; cache hits não precisam inicializar um modelo de vários GB
    for case in selected:
        key = output_key({"spec": spec, "case": case})
        dst = args.output / f'{case["id"]}-{key}.wav'
        if dst.exists():
            mm = wav_metrics(dst)
            if manifest["clips"].get(case["id"], {}).get("sha256") != mm["sha256"]:
                raise ValueError(f"WAV existente sem manifesto correspondente: {dst}")
            print(f"CACHE HIT {case['id']} {dst}")
            continue
        temp = args.output / f'.{dst.name}.{os.getpid()}.partial.wav'
        start = time.monotonic()
        try:
            set_seed(args.seed)
            if model is None:
                model = load_fn(args)
            synth_fn(args, case, temp, model)
            metrics = wav_metrics(temp)
            # Nunca aceitar saída truncada grosseiramente ou quase silenciosa como sucesso.
            if metrics["duration_sec"] < .35 or metrics["rms_dbfs"] < -55:
                raise ValueError(f"Áudio muito curto ou quase silencioso: {metrics}")
            os.replace(temp, dst)
            manifest["clips"][case["id"]] = {"file": dst.name, "caption": case["caption"],
                        "speech": case["speech"], "intent": case["intent"],
                        "generate_seconds": round(time.monotonic()-start, 3), **metrics}
            save_json_atomic(manifest_path, manifest)
            print(f"OK {case['id']} {metrics['duration_sec']}s {dst}")
        finally:
            temp.unlink(missing_ok=True)
    save_json_atomic(manifest_path, manifest)
    print("Manifesto:", manifest_path)


def save_json_atomic(path: Path, obj: Any):
    raw = json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True)
    fd, tmp = tempfile.mkstemp(prefix="."+path.name+"-", suffix=".partial", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
    finally:
        Path(tmp).unlink(missing_ok=True)



def import_baseline(args):
    """Importa WAV real pré-existente (baseline ou faixa extraída do MP4)."""
    src = require_file(args.audio, "--audio")
    metrics = wav_metrics(src)
    outdir = Path(args.output).expanduser().resolve()
    outdir.mkdir(parents=True, exist_ok=True)
    cases = load_cases(args.cases_file)
    case = next((c for c in cases if c["id"] == args.case), None)
    if case is None:
        raise ValueError(f"Caso desconhecido: {args.case}")
    spec = {"pilot_version": VERSION, "engine": "baseline-importado", "source": str(src),
            "source_sha256": metrics["sha256"], "label": args.label, "mode": "sem aceleracao",
            "case": args.case}
    manifest_path = outdir / "manifest.json"
    if manifest_path.exists():
        old = json.loads(manifest_path.read_text(encoding="utf-8"))
        if old.get("spec") != spec:
            raise ValueError("Diretório de baseline com configuração diferente; escolha outro")
        manifest = old
    else:
        manifest = {"spec": spec, "clips": {}}
    dst = outdir / f'{args.case}-{metrics["sha256"][:20]}.wav'
    if dst.exists():
        if sha_file(dst) != metrics["sha256"]:
            raise ValueError("Conflito de WAV importado")
    else:
        temp = outdir / ("." + dst.name + ".partial")
        try:
            with src.open("rb") as r, temp.open("xb") as w:
                shutil.copyfileobj(r, w)
            os.replace(temp, dst)
        finally:
            temp.unlink(missing_ok=True)
    manifest["clips"][args.case] = {"file": dst.name, "caption": case["caption"],
               "speech": "texto de síntese desconhecido; WAV importado", "intent": case["intent"],
               "generate_seconds": "não registrado", **metrics}
    save_json_atomic(manifest_path, manifest)
    print("Baseline importado:", dst)

def make_report(args):
    root = require_dir(args.input_dir, "--input-dir")
    rows = []
    for manifest in sorted(root.glob("*/manifest.json")):
        data = json.loads(manifest.read_text(encoding="utf8"))
        spec = data["spec"]
        for cid, m in data["clips"].items():
            path = manifest.parent / m["file"]
            if not path.is_file():
                continue
            # Relatório vive em --input-dir; URLs locais relativas escapadas.
            url = html.escape(str(path.relative_to(root)), quote=True)
            label = html.escape(str(spec.get("engine", "desconhecido")) + " / " + manifest.parent.name + " / " + cid)
            rows.append("<tr><td>"+label+"</td><td>"+html.escape(m["caption"])+"</td>"
                        +"<td>"+html.escape(m["speech"])+"</td><td>"+html.escape(str(m["duration_sec"]))+"s</td>"
                        +"<td>"+html.escape(str(m["generate_seconds"]) + ("s" if isinstance(m["generate_seconds"], (int, float)) else ""))+"</td>"
                        +"<td><audio controls preload='none' src='"+url+"'></audio></td>"
                        +"<td><input type='text' placeholder='Dicção / naturalidade / prosódia / timbre'></td></tr>")
    css = "body{font:15px system-ui;margin:2rem auto;max-width:1500px;background:#fafafa;color:#222} table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:9px;text-align:left;vertical-align:top}th{background:#eceff5}audio{width:230px}input{width:260px;padding:8px}small{color:#555}"
    output = "<!doctype html><html lang='pt-BR'><meta charset='utf-8'><title>AutoShorts — Escuta PT-BR</title><style>"+css+"</style><h1>AutoShorts — escuta comparativa PT-BR</h1><p>Ouça com volume semelhante. Notas escritas nesta página NÃO são salvas; registre sua avaliação fora dela. Os WAVs exibidos são arquivos existentes, não demonstrações simuladas.</p><table><thead><tr><th>Execução</th><th>Legenda original</th><th>Texto de síntese</th><th>Duração</th><th>Processamento</th><th>Áudio</th><th>Avaliação humana</th></tr></thead><tbody>"+"".join(rows)+"</tbody></table><p><small>Sem ASR automático, sem efeitos e sem aceleração. Verifique também o áudio já mixado no MP4 separadamente.</small></p></html>"
    out = root / "escuta.html"
    out.write_text(output, encoding="utf8")
    print(f"Relatório: {out} ({len(rows)} clipes)")


def stage_ptbr(args):
    main = require_dir(args.base_dir, "--base-dir")
    special = require_dir(args.ptbr_dir, "--ptbr-dir")
    target = Path(args.output).resolve()
    if target.exists() and any(target.iterdir()):
        raise ValueError("Diretório de staging não está vazio. Não sobrescrever.")
    paths = {"ve.pt": main / "ve.pt", "s3gen.pt": special / "s3gen_v3.pt",
             "t3_pt_br.safetensors": special / "t3_pt_br.safetensors",
             "grapheme_mtl_merged_expanded_v1.json": special / "grapheme_mtl_merged_expanded_v1.json"}
    for k, v in paths.items():
        if not v.is_file():
            raise FileNotFoundError(f"Falta {v} para {k}")
    target.mkdir(parents=True, exist_ok=True)
    for k, v in paths.items():
        (target / k).symlink_to(v.resolve())
    print("Staging criado apenas com symlinks:", target)
    print("ATENÇÃO: compatibilidade do decoder V3 com o loader precisa ser validada por inferência real.")


def doctor(args):
    print("Python:", sys.version.split()[0], "Plataforma:", sys.platform)
    for pkg in ("torch", "soundfile", "chatterbox", "qwen_tts"):
        try:
            mod = __import__(pkg)
            print(pkg, "instalado", getattr(mod, "__version__", "versão indisponível"))
        except Exception as e:
            print(pkg, "indisponível:", type(e).__name__)
    try:
        import torch
        print("CUDA disponível:", torch.cuda.is_available())
        if torch.cuda.is_available():
            print("GPU CUDA:", torch.cuda.get_device_name(0))
    except ImportError:
        pass
    print("Nada foi instalado, baixado, gerado ou ligado.")


def main(argv=None):
    p = argparse.ArgumentParser(description="Laboratório isolado de voz PT-BR. Não altera produção.")
    sub = p.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("doctor"); d.set_defaults(fn=doctor)
    lc = sub.add_parser("list-cases")
    lc.add_argument("--cases-file")
    lc.set_defaults(fn=list_cases)
    st = sub.add_parser("stage-ptbr"); st.add_argument("--base-dir", required=True); st.add_argument("--ptbr-dir", required=True); st.add_argument("--output", required=True); st.set_defaults(fn=stage_ptbr)
    g = sub.add_parser("generate")
    g.add_argument("--engine", choices=["chatterbox-v2", "chatterbox-v3", "chatterbox-ptbr", *QWEN_MODES], required=True)
    g.add_argument("--model-dir", required=True)
    g.add_argument("--checkpoint-id", required=True, help="ID/commit/revisão do checkpoint local para proveniência")
    g.add_argument("--reference-wav")
    g.add_argument("--reference-text-file")
    g.add_argument("--allow-xvector-only", action="store_true")
    g.add_argument("--allow-unverified-checkpoint", action="store_true")
    g.add_argument("--output", required=True)
    g.add_argument("--cases-file", help="JSON de cenas comum a todos os candidatos")
    g.add_argument("--case", default="all")
    g.add_argument("--profile", choices=list(CHATTERBOX_PROFILES), default="moderado")
    g.add_argument("--speaker", default="Ryan")
    g.add_argument("--voice-description", default="A male Brazilian Portuguese science narrator, warm and conversational, clear consonants and an authentic Brazilian accent.")
    g.add_argument("--seed", type=int, default=42)
    g.add_argument("--device", choices=["cpu", "cuda:0"], default="cpu")
    g.set_defaults(fn=generate)
    b = sub.add_parser("import-baseline")
    b.add_argument("--audio", required=True); b.add_argument("--output", required=True)
    b.add_argument("--cases-file")
    b.add_argument("--case", required=True)
    b.add_argument("--label", default="WAV atual preservado")
    b.set_defaults(fn=import_baseline)
    r = sub.add_parser("report"); r.add_argument("--input-dir", required=True); r.set_defaults(fn=make_report)
    args = p.parse_args(argv)
    try:
        args.fn(args)
    except (OSError, RuntimeError, ValueError, ImportError) as e:
        print(f"ERRO ({type(e).__name__}): {e}", file=sys.stderr)
        return 2
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

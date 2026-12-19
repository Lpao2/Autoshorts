"""Piloto da trilha por episódio: troca SÓ a música de um vídeo pronto (A/B).

Uso: python tools/trilha_piloto.py EPISODIO SLUG SAIDA [--ganho 0.5]

Não escreve nada dentro do episódio. Usa os stems salvos (testes/mix-narracao.wav,
testes/mix-efeitos.wav) e a mesma cadeia de mixagem do motor/render.js
(efeitos com `abaixa`, trilha com sidechain, loudnorm -14 LUFS).
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from autoshorts.episode_score import compose_episode  # noqa: E402

MACHINE = Path.home() / "Desktop/maquina-preguica-3d"


def ffmpeg(*args):
    subprocess.run(["nice", "-n", "15", "ffmpeg", "-hide_banner", "-nostdin", "-y", "-v", "error", *args], check=True)


def lufs(path, filt=None):
    cmd = ["ffmpeg", "-hide_banner", "-nostdin", "-i", str(path)]
    cmd += ["-af", (filt + "," if filt else "") + "ebur128=framelog=quiet", "-f", "null", "-"]
    out = subprocess.run(cmd, capture_output=True, text=True).stderr
    found = re.findall(r"^\s+I:\s+(-?[\d.]+) LUFS", out, re.M)
    return float(found[-1]) if found else None


def chain(total, efeito_ganho, music_gain, duck, *, music_only=False):
    thr, ratio = duck
    f = ("[0]aformat=channel_layouts=stereo,asplit=3[voz][sc][scEf];"
         f"[1]volume={efeito_ganho},acompressor=threshold=0.06:ratio=4:attack=5:release=150,"
         "alimiter=limit=0.18:attack=3:release=80:level=false[efc];"
         "[efc][scEf]sidechaincompress=threshold=0.012:ratio=3:attack=8:release=350[ef];"
         f"[2]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total:.3f},volume={music_gain},"
         f"afade=t=in:d=0.6,afade=t=out:st={total - 1.5:.3f}:d=1.5[tr];"
         f"[tr][sc]sidechaincompress=threshold={thr}:ratio={ratio}:attack=30:release=400[trd];")
    if music_only:
        return f + "[voz]anullsink;[ef]anullsink;[trd]anull[out]"
    return f + ("[voz][ef][trd]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-3:LRA=11,"
                "aresample=48000,alimiter=limit=0.66:level=false:attack=1[out]")


def mix(episode, music, out, music_gain, duck, *, loop=False, music_only=False):
    episode = Path(episode)
    total = json.loads((episode / "timeline.json").read_text())["total"]
    ef = (json.loads((episode / "roteiro.json").read_text()).get("efeitos") or {}).get("ganho", 1.2)
    music_in = (["-stream_loop", "-1"] if loop else []) + ["-i", str(music)]
    ffmpeg("-i", str(episode / "testes/mix-narracao.wav"), "-i", str(episode / "testes/mix-efeitos.wav"),
           *music_in, "-filter_complex", chain(total, ef, music_gain, duck, music_only=music_only),
           "-map", "[out]", "-ar", "48000", "-ac", "2", str(out))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("episode")
    p.add_argument("slug")
    p.add_argument("out")
    p.add_argument("--ganho", type=float, default=0.5)
    p.add_argument("--duck", default="0.05:2")
    a = p.parse_args()
    ep, out = Path(a.episode), Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    duck_new = tuple(a.duck.split(":"))
    old = MACHINE / "motor/sons/trilha.wav"

    meta = compose_episode(ep, a.slug, out / "trilha-nova.wav")
    (out / "trilha-nova.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))

    # A recriado: confere que a cadeia é a mesma do render original
    mix(ep, old, out / "mix-A-recriado.wav", 0.15, ("0.04", "3"), loop=True)
    # B: só a trilha muda
    mix(ep, out / "trilha-nova.wav", out / "mix-B.wav", a.ganho, duck_new)
    # medições: música (já abaixada pela voz) contra a voz
    mix(ep, old, out / "so-musica-A.wav", 0.15, ("0.04", "3"), loop=True, music_only=True)
    mix(ep, out / "trilha-nova.wav", out / "so-musica-B.wav", a.ganho, duck_new, music_only=True)
    voz = lufs(ep / "testes/mix-narracao.wav")
    report = {
        "original_mix_final_lufs": lufs(ep / "testes/mix-final.wav"),
        "A_recriado_lufs": lufs(out / "mix-A-recriado.wav"),
        "B_lufs": lufs(out / "mix-B.wav"),
        "voz_lufs": voz,
        "musica_A_abaixo_da_voz_db": round(voz - lufs(out / "so-musica-A.wav"), 1),
        "musica_B_abaixo_da_voz_db": round(voz - lufs(out / "so-musica-B.wav"), 1),
        "ganho_B": a.ganho, "duck_B": a.duck,
    }
    video = json.loads((ep / "testes/library-run.json").read_text())["video"]
    ffmpeg("-i", video, "-i", str(out / "mix-B.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(out / "video-B.mp4"))
    (out / "medicoes.json").write_text(json.dumps(report, indent=1))
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()

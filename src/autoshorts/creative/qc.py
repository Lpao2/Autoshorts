"""Metricas tecnicas do clipe baixado: movimento, congelamento e salto. Nao julga conteudo."""
import json
import re
import statistics
import subprocess


def _ffprobe(caminho):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "format=duration:stream=width,height", "-of", "json", caminho],
        capture_output=True, text=True,
    )
    return json.loads(r.stdout or "{}")


def _serie(caminho, vf):
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-hide_banner", "-i", caminho, "-vf",
         vf + ",signalstats,metadata=print:file=-", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    return [float(m) for m in re.findall(r"YAVG=([0-9.]+)", r.stdout)]


def _impulso(serie, janela=19, inicio=38):
    """Pico isolado: alto contra a janela anterior E contra a seguinte.

    Movimento natural sobe e fica; teleporte sobe e cai no frame seguinte.
    """
    melhor = (0.0, 0.0, 0)
    for i in range(max(inicio, janela), len(serie) - janela):
        antes = statistics.median(serie[i - janela:i])
        depois = statistics.median(serie[i + 1:i + janela + 1])
        razao = min(serie[i] / (antes + 0.15), serie[i] / (depois + 0.15))
        if razao > melhor[0]:
            melhor = (razao, serie[i], i)
    return melhor


def medir(caminho):
    info = _ffprobe(caminho)
    dur = float(info.get("format", {}).get("duration") or 0)
    fluxo = (info.get("streams") or [{}])[0]
    valores = _serie(caminho, "tblend=all_mode=difference")
    medio = sum(valores) / len(valores) if valores else 0.0
    irreg = statistics.pstdev(valores) if len(valores) > 1 else 0.0
    deriva = _serie(caminho, "crop=iw:ih*0.12:0:0,tblend=all_mode=difference")
    deriva_media = sum(deriva) / len(deriva) if deriva else 0.0
    impulso = _impulso(valores)
    cong = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", caminho, "-vf", "freezedetect=n=0.002:d=1",
         "-f", "null", "-"],
        capture_output=True, text=True,
    )
    congelados = [float(m) for m in re.findall(r"freeze_duration: ([0-9.]+)", cong.stderr)]
    return {
        "duracao": round(dur, 2),
        "largura": fluxo.get("width"),
        "altura": fluxo.get("height"),
        "movimento": round(medio, 3),
        "congelamento": round(max(congelados), 2) if congelados else 0.0,
        "irregularidade": round(irreg, 3),
        "deriva_fundo": round(deriva_media, 3),
        "salto": round(impulso[0], 2),
        "salto_valor": round(impulso[1], 2),
        "salto_frame": impulso[2],
        "amostras": len(valores),
    }


def veredito(m, lim_mov=0.4, lim_cong=2.0, dur_esperada=None):
    if dur_esperada and abs(m["duracao"] - dur_esperada) > 1.5:
        return "duracao"
    if m["congelamento"] >= lim_cong:
        return "congelado"
    piso = max(1.0, 1.5 * m.get("movimento", 0))
    if m.get("salto", 0) >= 3.5 and m.get("salto_valor", 0) >= piso:
        return "salto"
    if m["movimento"] < lim_mov:
        return "fraco"
    if m.get("deriva_fundo", 0) >= 3.0:
        return "deriva"
    return "ok"

"""Composition v2 for newly planned library episodes: fuller subject framing, lower captions
and retention-oriented writing rules.

Validated on 2026-12-02 with the cofre pilot (videos/piloto-enquadramento-cofre). Episodes
planned before this marker existed, and rebuilds from an earlier build, keep their bytes:
the version is recorded in library-build.json and only a fresh plan opts in.
"""
import json
from pathlib import Path

from .library_archive import write_json

VERSION = 2
MARKER = "composition-v2.json"

# Machine shots fill the frame above the native caption band (y 1165-1315 in the Máquina
# review), so labels near the subject never enter it; the caption itself moves lower,
# into the band the old framing left empty and still above the Shorts title overlay.
CAPTION_TOP_PX = 1335
FRAMING = (
    # Visual focus v1: detail / wide machine shots.
    ("camera === 'detalhe' ? [.06, .22, .91, .66] : [.07, .23, .93, .65]",
     "camera === 'detalhe' ? [.03, .11, .97, .60] : [.03, .12, .97, .60]"),
    # Executor default when visual focus is absent.
    (":person?[.08,.18,.92,.66]:[.07,.23,.93,.65],tight=", ":person?[.08,.18,.92,.66]:[.03,.12,.97,.60],tight="),
    # Scene actions: machine shots and presenter + subject opening.
    ("rect:[.09,.25,.91,.64]", "rect:[.03,.12,.97,.60]"),
    ("rect:[.09,.27,.91,.67]", "rect:[.04,.13,.96,.61]"),
    # Presenter hook reveal and handoff.
    ("rect: [.06, .24, .94, .65]", "rect: [.04, .13, .96, .61]"),
    ("rect: [.06, .14, .94, .64]", "rect: [.04, .12, .96, .61]"),
    ("rect: [.105, .195, .895, .645]", "rect: [.05, .12, .95, .61]"),
    ("rect:[.105,.195,.895,.645]", "rect:[.05,.12,.95,.61]"),
    # Proof camera and assembly demonstrations.
    ("rect: [.08, .22, .90, .64]", "rect: [.03, .11, .97, .60]"),
    ("rect: [.07, .23, .93, .65]", "rect: [.03, .12, .97, .60]"),
)
CAPTION = (
    ";(function(){'use strict';const style=document.createElement('style');"
    f"style.textContent='.legenda{{top:{CAPTION_TOP_PX}px!important}}';"
    "document.head.appendChild(style);})();\n"
)

WRITING = (
    " RETENÇÃO V1 (prevalece sobre o tom das instruções anteriores): escreva como quem mostra "
    "uma descoberta a um amigo, não como um relatório técnico. O gancho traz, em até 16 palavras, "
    "o fato mais surpreendente ou contraintuitivo que a demonstração prova, como afirmação direta "
    "ou pergunta concreta. Frases curtas, de até 14 palavras. Não narre os limites da maquete, da "
    "simulação ou do teste, como peça independente, ausência de teste de resistência, valores "
    "simulados ou o que a cena não mostra: esses limites servem para você não inventar, não para o "
    "espectador ouvir. Diga a conclusão uma única vez. A cena cta é uma frase de 7 a 10 palavras "
    "convidando a seguir o canal, sem resumir o vídeo nem pedir comentários."
)
REVIEW = (
    " RETENÇÃO V1: corte da fala qualquer ressalva sobre maquete, simulação, teste ou o que a cena "
    "não mostra, e qualquer repetição da conclusão. Confira se o gancho traz um fato surpreendente "
    "e se a cena cta tem de 7 a 10 palavras. Use o espaço liberado para mostrar uma mudança visível."
)


def enabled(out):
    if out is None:
        return False
    marker = Path(out) / MARKER
    if not marker.exists():
        return False
    if json.loads(marker.read_text()) != {"version": VERSION}:
        raise ValueError("Invalid composition checkpoint")
    return True


def prepare(out):
    """Opt in only before any writer checkpoint exists for this episode."""
    if enabled(out):
        return True
    if any(Path(out).glob("writer-*.json")) or (Path(out) / "plan-written.json").exists():
        return False
    write_json(Path(out) / MARKER, {"version": VERSION})
    return True


def apply(scene):
    """Rewrite the compiled framing literals and lower the caption; returns (scene, applied)."""
    applied = []
    for old, new in FRAMING:
        count = scene.count(old)
        if count:
            scene = scene.replace(old, new)
            applied.append({"anchor": old, "count": count})
    if not applied:
        raise ValueError("Composition v2 found no framing anchor in the compiled scene")
    return scene + "\n;\n" + CAPTION, applied

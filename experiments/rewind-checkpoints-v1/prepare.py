"""Create an isolated local rehearsal; never enter the production cycle."""

import json
from pathlib import Path

from autoshorts.creative_episode import production_voice
from autoshorts.ptbr_v03 import settings

MACHINE = Path.home() / "Desktop/maquina-preguica-3d"
ROOT = MACHINE / "videos/lab-rewind-causal-v1-20261110"
ROOT.mkdir(exist_ok=True)
(ROOT / "testes").mkdir(exist_ok=True)
phrases = [
    (
        "tentativa",
        "Esta plataforma recebe uma caixa, e a ponta desce. Falta um apoio desse lado.",
    ),
    (
        "volta_apoio",
        "Vamos voltar antes da carga. Colocamos uma coluna: o peso encontra apoio até o chão.",
    ),
    ("solucao_vertical", "A caixa volta, e a ponta quase não desce neste modelo."),
    ("tentativa_lateral", "Só que uma força de lado ainda desloca o conjunto."),
    (
        "volta_diagonal",
        "Voltamos de novo. Mantemos o apoio; acrescentamos uma diagonal.",
    ),
    (
        "solucao_lateral",
        "Com essa ligação, o mesmo empurrão produz menos deslocamento lateral.",
    ),
    (
        "conclusao",
        "Apoiar o peso e travar o movimento são funções diferentes. Esta demonstração não substitui um cálculo de construção.",
    ),
    (
        "convite",
        "Gostou do conteúdo e quer saber mais sobre estruturas? Segue a gente!",
    ),
]
voice = production_voice(MACHINE)
assert settings()["voice_director"]["version"] == "voice-director-ptbr-v0.5"
script = dict(
    titulo="Apoiar não é o mesmo que travar",
    capa="FALTA QUAL PEÇA?",
    idioma="pt",
    arroba="@EngenhariaEm3D1",
    estilo="redondo",
    fps=30,
    voz=voice,
    cauda=dict(plano="fim", segundos=0),
    direcaoVisual=dict(
        version=1,
        cameraMotion="steady",
        transitions="continuous-v1",
        editing="motivated",
    ),
    frases=[
        dict(
            plano=p, texto=t, mostra=["plataforma"], camera="conjunto", acao="explicar"
        )
        for p, t in phrases
    ],
)
p = ROOT / "roteiro.json"
if p.exists():
    existing = json.loads(p.read_text())
    existing["voz"].pop("alinhamento", None)
    assert existing == script, "Existing lab script changed; keep original evidence"
else:
    p.write_text(json.dumps(script, ensure_ascii=False, indent=2))
(ROOT / "roteiro.md").write_text("\n\n".join(f"## {p}\n{t}" for p, t in phrases))
(ROOT / "LAB_ONLY.json").write_text(
    json.dumps(
        dict(
            no_publish=True,
            no_schedule=True,
            requires_human_approval=True,
            voice=voice["versaoModelo"],
        ),
        indent=2,
    )
)
print(ROOT)

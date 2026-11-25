"""Reproduce this lab with local cached TTS. No publishing or production hooks."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

from autoshorts.creative_episode import command
from autoshorts.speech_alignment import write_alignment

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--render", action="store_true")
args = parser.parse_args()
repo = Path(__file__).resolve().parents[2]
machine = Path.home() / "Desktop/maquina-preguica-3d"
root = machine / "videos/lab-rewind-causal-v1-20261110"
subprocess.run(
    [sys.executable, str(Path(__file__).with_name("prepare.py"))], cwd=repo, check=True
)
narrate = [
    "node",
    "--require",
    str(repo / "src/autoshorts/assets/ptbr-v03-render.cjs"),
    str(machine / "motor/render.js"),
    str(root),
    "--so-narracao",
    "--sem-painel",
]
command(root, "lab-narration", narrate, machine, timeout=1800)
subprocess.run(
    [sys.executable, "-m", "autoshorts.speech_qa", str(root)], cwd=repo, check=True
)
p = root / "roteiro.json"
script = json.loads(p.read_text())
script["voz"]["alinhamento"] = write_alignment(root)
p.write_text(json.dumps(script, ensure_ascii=False, indent=2))
command(root, "lab-timeline-aligned", narrate, machine, timeout=600)
subprocess.run(
    [sys.executable, str(Path(__file__).with_name("compile.py"))], cwd=repo, check=True
)
subprocess.run(
    [
        "node",
        str(repo / "tools/render_rewind_lab.cjs"),
        str(root),
        *(["--render"] if args.render else []),
    ],
    cwd=repo,
    check=True,
)
print("LAB ONLY:", root / "preview.mp4" if args.render else root / "testes")

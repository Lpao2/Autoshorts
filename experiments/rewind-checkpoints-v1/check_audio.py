"""Audit the encoded preview, not only source WAVs. Offline ASR, no paid API."""

import json
import subprocess
from pathlib import Path

import numpy as np
import wave
from faster_whisper import WhisperModel
from autoshorts.creative_speech import fidelity
from autoshorts.speech_tail import check_record

root = Path.home() / "Desktop/maquina-preguica-3d/videos/lab-rewind-causal-v1-20261110"
output = root / "testes/audio-from-preview.wav"
subprocess.run(
    [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        str(root / "preview.mp4"),
        "-vn",
        "-ac",
        "1",
        "-ar",
        "24000",
        str(output),
    ],
    check=True,
)
model = WhisperModel(
    "medium", device="cpu", compute_type="int8", cpu_threads=2, local_files_only=True
)
segments, _ = model.transcribe(
    str(output),
    language="pt",
    temperature=0,
    beam_size=5,
    condition_on_previous_text=False,
    vad_filter=False,
    word_timestamps=True,
)
segments = list(segments)
script = json.loads((root / "roteiro.json").read_text())
words = [
    dict(text=w.word.strip(), start=w.start, end=w.end)
    for s in segments
    for w in s.words or []
]
record = dict(
    frase=1,
    expected=" ".join(p["texto"] for p in script["frases"]),
    heard=" ".join(s.text.strip() for s in segments),
    words=words,
    passed=True,
)
check_record(record, output)
result = fidelity(record)
with wave.open(str(root / "narracao.wav"), "rb") as w:
    rate = w.getframerate()
    original = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(float)
with wave.open(str(root / "narracao-rewind.wav"), "rb") as w:
    mixed = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(float)
compiled = json.loads((root / "testes/rewind-resolved.json").read_text())
audio = []
mask = np.zeros(len(original), dtype=bool)
for event in compiled["events"]:
    a = round(event["start"] * rate)
    b = round(event["end"] * rate)
    mask[a:b] = True
    voice = np.sqrt(np.mean(original[a:b] ** 2))
    effect = np.sqrt(np.mean((mixed[a:b] - original[a:b]) ** 2))
    audio.append(
        dict(
            id=event["id"],
            effect_relative_db=float(
                20 * np.log10(max(effect, 1e-9) / max(voice, 1e-9))
            ),
        )
    )
report = dict(
    encoded_speech=result,
    tail=record["tail_check"],
    heard=record["heard"],
    effects=audio,
    unchanged_outside_rewinds=bool(np.array_equal(original[~mask], mixed[~mask])),
)
(root / "testes/encoded-audio-qa.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=2)
)
print(json.dumps({k: v for k, v in report.items() if k != "heard"}, ensure_ascii=False))

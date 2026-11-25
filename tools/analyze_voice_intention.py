"""Offline content check only; prosody/naturalness require human listening."""
import difflib
import json
from pathlib import Path

from faster_whisper import WhisperModel
from autoshorts.speech_validation import words

root = Path.home() / 'Desktop/maquina-preguica-3d/canal/testes-de-voz/refino-narracao-v1'
d = json.loads((root / 'amostras.json').read_text())
expected = ' '.join(d['text'])
a = words(expected)
report_path = root / 'conteudo-asr.json'
rows = json.loads(report_path.read_text()) if report_path.exists() else []
model = None
for s in d['samples']:
    if any(x['name'] == s['name'] for x in rows):
        continue
    if model is None:
        model = WhisperModel('small', device='cpu', compute_type='int8',
                             cpu_threads=2, local_files_only=True)
    segments, _ = model.transcribe(s['output'], language='pt', beam_size=5,
                                  condition_on_previous_text=False, word_timestamps=True)
    heard = ' '.join(x.text for x in segments).strip()
    b = words(heard)
    matched = sum(x.size for x in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks())
    rows.append({'name': s['name'], 'expected': expected, 'heard': heard,
                 'word_coverage': matched / len(a),
                 'ending_similarity': difflib.SequenceMatcher(None, a[-1], b[-1] if b else '').ratio(),
                 'note': 'ASR is approximate; not a rating of diction, emotion or naturalness'})
    report_path.write_text(json.dumps(rows, ensure_ascii=False, indent=2))
    print(s['name'], heard, flush=True)

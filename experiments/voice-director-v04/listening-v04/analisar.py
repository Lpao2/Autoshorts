"""Inspeção offline única: alinhamento indicativo, sem TTS nem edição de áudio."""
import sys
sys.dont_write_bytecode = True
import json, hashlib, wave, os
from pathlib import Path
import numpy as np
P = Path(__file__).resolve().parent
OLD = P.parent / 'listening-v03'
assert not (P/'analise-original.json').exists()
previous = {str(p.relative_to(P.parent)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in P.parent.rglob('*') if p.is_file() and P not in p.parents}
with (P/'preservacao-inicial.json').open('x') as f:
    json.dump(previous, f, indent=2)
# Bloqueio de rede e de gravações fora desta pasta; modelos existentes só leitura.
def audit(event, args):
    if event.startswith(('socket.connect', 'socket.bind', 'socket.getaddrinfo')):
        raise PermissionError('Somente offline')
    if event == 'open':
        p, mode, flags = args
        if isinstance(p, int): return
        if ((isinstance(mode, str) and any(c in mode for c in 'wax+')) or flags & (os.O_WRONLY|os.O_RDWR|os.O_CREAT)):
            if not Path(p).resolve().is_relative_to(P): raise PermissionError(str(p))
sys.addaudithook(audit)
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1')
from faster_whisper import WhisperModel
model = next(Path('/home/lpao/.cache/huggingface/hub/models--Systran--faster-whisper-small/snapshots').iterdir())
engine = WhisperModel(str(model), device='cpu', compute_type='int8', cpu_threads=4, local_files_only=True)
segments, info = engine.transcribe(str(OLD/'A.wav'), language='pt', word_timestamps=True, vad_filter=False, beam_size=5)
words = [dict(word=w.word, start=w.start, end=w.end, probability=w.probability) for s in segments for w in s.words]
with wave.open(str(OLD/'A.wav')) as f:
    sr=f.getframerate(); a=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2')
step=round(sr*.005); limit=32768*10**(-42/20)
spans=[]; start=None
for i in range(0,len(a),step):
    silent=np.abs(a[i:i+step].astype(np.int32)).max(initial=0)<=limit
    if silent and start is None: start=i
    if not silent and start is not None: spans.append((start,i));start=None
if start is not None: spans.append((start,len(a)))
report=dict(asr_calls=1, tts_calls=0, model=str(model), words=words,
            note='ASR indicativo; limites precisam de confirmação no silêncio real. Sem texto forçado.',
            silence_threshold_dbfs=-42, window_ms=5,
            pauses=[dict(start_s=x/sr,end_s=y/sr,duration_ms=(y-x)*1000/sr) for x,y in spans if y-x>=sr*.05])
with (P/'analise-original.json').open('x') as f:json.dump(report,f,ensure_ascii=False,indent=2)
print(json.dumps(words,ensure_ascii=False))

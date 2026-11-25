"""Small local A/B: no premium services and no production voice mutation."""
import hashlib
import io
import json
import time
import urllib.request
import wave
from pathlib import Path

OUTPUT = Path.home() / 'Desktop/maquina-preguica-3d/canal/testes-de-voz/refino-narracao-v1'
OUTPUT.mkdir(parents=True, exist_ok=True)
BASE = {'voice': 'engenharia-alex-sintetica-v1', 'speed': 1,
        'exaggeration': .95, 'temperature': .65, 'cfg_weight': .7, 'seed': 42}
TEXT = ['Por que a engrenagem maior gira mais devagar?',
        'Porque ela tem o dobro de dentes!',
        'A velocidade cai pela metade, mas o tórque aumenta na mesma proporção.']
variants = [
    ('A-controle', [' '.join(TEXT)], .95),
    ('B-unidades', TEXT, .95),
    ('C-moderada', TEXT, .75),
]
records = []
for name, segments, exaggeration in variants:
    started = time.monotonic()
    chunks = []
    requests = []
    for i, text in enumerate(segments):
        payload = {**BASE, 'input': text, 'exaggeration': exaggeration}
        digest = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
        cached = OUTPUT / (digest + '.wav')
        meta = cached.with_suffix('.json')
        if cached.exists():
            body = cached.read_bytes(); headers = json.loads(meta.read_text())
        else:
            req = urllib.request.Request('http://127.0.0.1:3910/v1/audio/speech',
                                         data=json.dumps(payload).encode(),
                                         headers={'Content-Type': 'application/json'})
            with urllib.request.urlopen(req, timeout=330) as response:
                body = response.read()
                headers = {k: v for k, v in response.headers.items() if k.lower().startswith('x-tts')}
            with wave.open(io.BytesIO(body)) as w:
                assert w.getnframes() > w.getframerate() * .3
            temporary = cached.with_suffix('.partial'); temporary.write_bytes(body); temporary.replace(cached)
            meta.write_text(json.dumps(headers))
        requests.append({'parameters': payload, 'headers': headers, 'source_wav': str(cached)})
        with wave.open(io.BytesIO(body)) as w:
            chunks.append((w.getparams(), w.readframes(w.getnframes())))
    params = chunks[0][0]
    assert all((p.nchannels, p.sampwidth, p.framerate) == (params.nchannels, params.sampwidth, params.framerate) for p, _ in chunks)
    target = OUTPUT / (name + '.wav')
    with wave.open(str(target) + '.partial', 'wb') as w:
        w.setnchannels(params.nchannels); w.setsampwidth(params.sampwidth); w.setframerate(params.framerate)
        for i, (_, frames) in enumerate(chunks):
            if i:
                w.writeframes(b'\0' * round(params.framerate * .20) * params.nchannels * params.sampwidth)
            w.writeframes(frames)
    Path(str(target) + '.partial').replace(target)
    with wave.open(str(target)) as w: duration = w.getnframes() / w.getframerate()
    records.append({'name': name, 'output': str(target), 'requests': requests,
                    'audio_seconds': duration, 'generation_wall_seconds': time.monotonic() - started,
                    'postprocess': 'No acceleration or trimming; B/C add 200ms between units'})
    (OUTPUT / 'amostras.json').write_text(json.dumps({'control': BASE, 'text': TEXT, 'samples': records}, ensure_ascii=False, indent=2))
    print(name, round(duration, 2), 'seconds', flush=True)

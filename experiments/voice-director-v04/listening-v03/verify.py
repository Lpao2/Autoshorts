"""Verificação leve, sem inferência e com saída exclusiva."""
import sys
sys.dont_write_bytecode=True
import json, hashlib, wave, re
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((P/'resultado.json').read_text()); plan=json.loads((P/'plano.json').read_text())
assert r['calls']==len(list(P.glob('chamada-*.json')))==11
assert sum(1 for p in P.glob('*.wav') if p.stem in ('A','B'))==2
assert all(' '.join(v['segments'])==r['text'] for v in plan['plans'].values())
assert r['text'].count('agrícola')==1 and len(r['text'].split())==len(plan['text'].split())
assert r['previous_wavs_unchanged']
previous=json.loads((P/'execucao-iniciada.json').read_text())['previous_wavs_sha256']
assert all(sha(Path(p))==s for p,s in previous.items())
for p in P.glob('chamada-*.json'):
    c=json.loads(p.read_text()); assert c['seed']==r['seed'] and c['params']==r['params']
for name,m in r['metrics'].items():
    assert sha(P/name)==m['sha256']
    with wave.open(str(P/name)) as f:
        assert f.getnchannels()==1 and f.getsampwidth()==2 and f.getframerate()==24000
        assert abs(f.getnframes()/f.getframerate()-m['duration_s'])<1e-6
for label in ('A','B'):
    paths=sorted(P.glob(f'trecho-{label}-*.wav'))
    def pcm(p):
        with wave.open(str(p)) as f:return f.readframes(f.getnframes())
    # Cada trecho inteiro aparece na ordem, byte a byte, preservando inclusive respirações e bordas.
    merged=pcm(P/f'{label}.wav'); pos=0
    for path in paths:
        chunk=pcm(path); start=merged.find(chunk,pos); assert start>=pos
        assert not any(merged[pos:start]); pos=start+len(chunk)
    assert pos==len(merged)
    m=r['metrics'][label+'.wav']; assert m['estimated_speech_s']>=30
    assert m['valid_duration']==(40<=m['duration_s']<=60 and m['estimated_speech_s']>=30)
page=(P/'comparar.html').read_text()
assert all((P/src).is_file() for src in re.findall(r'src="([^"]+)"',page))
assert 'https://' not in page and 'http://' not in page
with (P/'testes.json').open('x') as f:json.dump(dict(passed=True,checks=['11 chamadas, duas amostras','texto exato com acentos em ambos os planos','seed e parâmetros comuns','hashes e PCM mono 24kHz','trechos integrais byte a byte na montagem','áudios anteriores preservados','fala >=30s e classificação temporal honesta','links locais'],duration_valid={x:r['metrics'][x+'.wav']['valid_duration'] for x in ('A','B')}),f,ensure_ascii=False,indent=2)
print('Verificações leves passaram')

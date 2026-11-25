"""Verificação leve sem inferência ou ASR."""
import sys
sys.dont_write_bytecode=True
import json, hashlib, wave, re
from pathlib import Path
P=Path(__file__).resolve().parent
r=json.loads((P/'resultado.json').read_text())
m=json.loads((P/'mapeamento.json').read_text())
w=json.loads((P/'vencedoras-etapa8.json').read_text())
assert all(x['winner']=='Y' for x in w['winners'].values())
assert not w['premium'] and not r['premium'] and not r['asr_used']
assert r['calls']<=2 and r['stress_review']=='PENDENTE DE ESCUTA HUMANA'
assert r['input']==r['original_input'].replace('agricola','agrícola')
assert r['seeds']==[43,44]
old=json.loads((P.parent/'listening-v01/run-02/resultado.json').read_text())
assert r['metrics']['amostra-M.wav']['sha256']==old['metrics']['teste1-Y.wav']['sha256']
for name,metric in r['metrics'].items():
    p=P/name
    assert hashlib.sha256(p.read_bytes()).hexdigest()==metric['sha256']
    with wave.open(str(p)) as f:
        assert f.getnchannels()==1 and f.getsampwidth()==2
        assert abs(f.getnframes()/f.getframerate()-metric['duration_s'])<1e-9
for name,metric in old['metrics'].items():
    p=P.parent/'listening-v01/run-02'/name
    assert hashlib.sha256(p.read_bytes()).hexdigest()==metric['sha256']
page=(P/'comparar.html').read_text()
assert not re.search(r'https?://',page)
assert 'seed' in page and 'PENDENTE DE ESCUTA HUMANA' in page
if r['status']=='generated_pending_human_listening':
    assert r['calls']==2
    assert set(re.findall(r'src="([^"]+)"',page))==set(m)
    for seed in (43,44):
        x=json.loads((P/f'inferencia-{seed}.json').read_text())
        assert x['input']==r['input'] and x['params']==r['params'] and x['seed']==seed
summary=dict(status='passed',checks=['duas vencedoras Y registradas','máximo de duas chamadas','texto canônico e parâmetros','hashes e durações WAV PCM16 mono','todos os nove WAVs da etapa 8 preservados','links cegos locais','tonicidade pendente; sem ASR'],calls=r['calls'],wav_count=len(r['metrics']))
with (P/'testes.json').open('x') as f: json.dump(summary,f,ensure_ascii=False,indent=2)
print(json.dumps(summary,ensure_ascii=False))

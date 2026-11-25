"""Validação leve independente; não executa ASR/TTS nem altera arquivos antigos."""
import sys
sys.dont_write_bytecode=True
import base64, hashlib, json, re, wave
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pcm(p):
    with wave.open(str(p)) as f:
        assert (f.getframerate(),f.getnchannels(),f.getsampwidth())==(24000,1,2)
        return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').copy()
r=json.loads((P/'resultado.json').read_text());m=json.loads((P/'mapeamento.json').read_text())
old=P.parent/'listening-v03'
assert json.loads((old/'mapeamento.json').read_text())['Y']=='A.wav'
assert (old/'A.wav').read_bytes()==(P/'referencia.wav').read_bytes()
assert r['tts_inferences']==0 and r['asr_inferences']==1 and not r['approved']
a=pcm(P/'referencia.wav');b=pcm(P/'refinada.wav');stripped=b.copy();joins=[]
for e in reversed(r['edits']):
    at=e['insertion_frame_refined'];n=e['inserted_frames']
    assert not np.any(stripped[at:at+n])
    assert stripped[at-1]==stripped[at]==stripped[at+n-1]==stripped[at+n]==0
    joins.append(dict(after=e['after'],new_entry_step=0,new_exit_step=0,exact_zero_boundary=True))
    stripped=np.concatenate((stripped[:at],stripped[at+n:]))
assert np.array_equal(stripped,a),'Perda ou alteração de frame original'
# Nenhum novo salto de amplitude: apenas passos 0 foram acrescentados.
da=np.diff(a.astype(np.int32));db=np.diff(b.astype(np.int32))
assert np.array_equal(da[da!=0],db[db!=0])
for name in ('referencia.wav','refinada.wav'):
    arr=pcm(P/name);v=r['metrics'][name]
    assert v['sha256']==sha(P/name) and v['frames']==len(arr)
    assert v['clipped_samples']==np.count_nonzero((arr==-32768)|(arr==32767))==0
    assert abs(v['duration_s']-len(arr)/24000)<1e-10
    quiet=sum(len(arr[i:i+120]) for i in range(0,len(arr),120) if np.abs(arr[i:i+120].astype(np.int32)).max(initial=0)<=32768*10**(-42/20))
    assert abs(v['estimated_speech_s']-(len(arr)-quiet)/24000)<1e-10
    assert v['estimated_speech_s']>=30
assert abs(r['metrics']['refinada.wav']['duration_s']-r['metrics']['referencia.wav']['duration_s']-.215)<1e-10
assert r['metrics']['refinada.wav']['estimated_speech_s']==r['metrics']['referencia.wav']['estimated_speech_s']
for e in r['edits']:
    actual=[s for s in r['metrics']['refinada.wav']['pauses'] if s['start_s']<=e['insertion_frame_refined']/24000<=s['end_s']]
    assert len(actual)==1 and abs(actual[0]['duration_ms']-e['after_ms'])<1e-8
assert r['text']==r['caption_text']==json.loads((old/'plano.json').read_text())['text']
assert r['text_sha256']==r['caption_text_sha256']==hashlib.sha256(r['text'].encode()).hexdigest()
previous=json.loads((P/'preservacao-inicial.json').read_text())
assert all(sha(P.parent/path)==digest for path,digest in previous.items())
assert set(m['mapping'])=={'X','Y'} and set(m['mapping'].values())=={'referencia.wav','refinada.wav'}
page=(P/'comparar.html').read_text()
encoded=re.findall('src="data:audio/wav;base64,([^"]+)"',page)
assert len(encoded)==2
for data,name in zip(encoded,m['mapping'].values()):assert base64.b64decode(data)==(P/name).read_bytes()
assert not any(x in page for x in ('http://','https://','referencia.wav','refinada.wav'))
assert all((P/n).is_file() for n in ('referencia.wav','refinada.wav','comparar.html','resultado.json','mapeamento.json','README.md'))
out=dict(passed=True,tts_inferences=0,asr_inferences=1,previous_files_unchanged=len(previous),
         reference_binary_identical=True,all_original_frames_preserved=True,
         nonzero_amplitude_steps_identical=True,discontinuities_at_insertions=joins,
         clipping_samples={'referencia.wav':0,'refinada.wav':0},
         text_and_caption_hashes_match=True,actual_pause_durations_verified=True,
         blind_audio_order_verified=True,html_self_contained=True,
         metrics={n:{k:v[k] for k in ('duration_s','estimated_speech_s','sha256','peak_dbfs')} for n,v in r['metrics'].items()},
         artifact_sha256={n:sha(P/n) for n in ('referencia.wav','refinada.wav','comparar.html','resultado.json','mapeamento.json','README.md')},
         listening_status='Pendente; verificações numéricas não aprovam naturalidade.')
with (P/'validacao.json').open('x') as f:json.dump(out,f,ensure_ascii=False,indent=2);f.write('\n')
print(json.dumps(out,ensure_ascii=False,indent=2))

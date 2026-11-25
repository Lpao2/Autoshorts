import json,urllib.request
from pathlib import Path
from faster_whisper import WhisperModel
m=Path.home()/'Desktop/maquina-preguica-3d';voice=json.loads((m/'videos/original-4eff1ded2e088650dcc811cd/roteiro.json').read_text())['voz']
out=m/'videos/teste-pronuncia-ulna-20261110/testes';out.mkdir(parents=True,exist_ok=True)
with urllib.request.urlopen('http://127.0.0.1:3910/health',timeout=3) as response:
 status=json.load(response)['status']
if status=='generating':
 result={'status':'DEFERRED_TTS_BUSY','reason':'Production owns the resident TTS worker; no restart or second model instance.'}
 (out/'resultados.json').write_text(json.dumps(result,indent=2));print(json.dumps(result));raise SystemExit(0)
results=[]
for name,word in [('accent','úlna'),('syllables','úl-na')]:
 p=out/(name+'.wav')
 if not p.exists():
  body=dict(model=voice['modelo'],voice=voice['id'],speed=1,exaggeration=.56,temperature=.8,cfg_weight=.45,seed=42,input='O osso claro é a '+word+'.',direction_version=voice['versaoModelo'],response_format='wav')
  req=urllib.request.Request('http://127.0.0.1:3910/v1/audio/speech',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
  with urllib.request.urlopen(req,timeout=240) as r:p.write_bytes(r.read())
 results.append(dict(variant=name,path=str(p),input=word))
asr=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
for row in results:
 segments,_=asr.transcribe(row['path'],language='pt',beam_size=5,temperature=0,vad_filter=False,condition_on_previous_text=False)
 row['heard']=' '.join(s.text for s in segments).strip()
print(json.dumps(results,ensure_ascii=False));(out/'resultados.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))

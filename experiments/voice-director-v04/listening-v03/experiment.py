"""Etapa 10: execução única offline, no máximo 11 chamadas e duas montagens."""
import os, sys
sys.dont_write_bytecode=True
from pathlib import Path
import importlib.util, json, hashlib, random, time, traceback, html
from types import SimpleNamespace
OUT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('h',OUT.parent/'listening-v01/benchmark.py')
h=importlib.util.module_from_spec(spec); spec.loader.exec_module(h)
S=[
'Olha para esta encosta.',
'Quando a chuva fica forte, a água escorre morro abaixo e pode arrastar a terra.',
'Então, por que algumas plantações resistem melhor à enxurrada?',
'Uma parte da resposta está no terraço agrícola.',
'Em vez de deixar a encosta como uma rampa longa, o agricultor organiza o terreno em faixas quase planas, separadas por desníveis.',
'Isso diminui a velocidade da água e oferece mais tempo para ela se infiltrar no solo.',
'Mas presta atenção: o terraço não faz a água desaparecer.',
'Ele ajuda a controlar o escoamento e pode reduzir a perda de solo, desde que seja bem projetado e mantido.',
'Sem esse cuidado, a chuva continua causando erosão.',
'No fim, o segredo não é parar a água: é controlar por onde ela passa.'
]
TEXT=' '.join(S)
def block(a,b): return ' '.join(S[a:b])
PLANS={
'A':dict(segments=[block(0,2),S[2],block(3,5),S[5],block(6,8),block(8,10)],gaps=[180,710,160,300,440],transitions=['entrada_pergunta','pergunta_resposta_Y','continuidade','contraste_Y','conclusao']),
'B':dict(segments=[block(0,3),block(3,5),S[5],block(6,8),block(8,10)],gaps=[620,130,270,480],transitions=['pergunta_resposta','continuidade','contraste','conclusao'])}
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def metrics(p):
    m=h.measure(p)
    silence=sum(x['duration_ms']/1000 for x in m['pauses'])
    # Remove também todas as janelas silenciosas menores que 50ms: estimativa conservadora.
    import wave, numpy as np
    with wave.open(str(p)) as f: a=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(float); sr=f.getframerate()
    step=round(sr*.005); limit=32768*10**(-42/20)
    silent=sum(len(a[i:i+step])/sr for i in range(0,len(a),step) if np.max(np.abs(a[i:i+step]),initial=0)<=limit)
    m.update(estimated_speech_s=round(m['duration_s']-silent,3),acoustic_silence_s=round(silent,3),speech_method='Janelas 5 ms, pico > -42 dBFS; exclui TODAS as janelas abaixo do limiar, inclusive <50 ms. Energia não comprova palavras nem distingue respiração.',valid_duration=40<=m['duration_s']<=60 and m['duration_s']-silent>=30)
    return m

def main():
    if (OUT/'execucao-iniciada.json').exists(): raise RuntimeError('Execução única: recusa retomada')
    for p in PLANS.values(): assert ' '.join(p['segments'])==TEXT and len(p['gaps'])==len(p['segments'])-1
    old=json.loads((OUT.parent/'listening-v02/resultado.json').read_text())
    assert old['calls']==2
    previous={str(p):sha(p) for p in OUT.parent.rglob('*.wav') if OUT not in p.parents}
    resources={p:sha(Path(p)) for p in old['resources_sha256']}
    assert resources==old['resources_sha256']
    h.save(OUT/'execucao-iniciada.json',dict(max_tts_calls=11,max_complete_samples=2,previous_wavs_sha256=previous))
    h.save(OUT/'plano.json',dict(text=TEXT,plans=PLANS,prior_results=['listening-v01/run-02/resultado.json','listening-v02/resultado.json','listening-v02/vencedoras-etapa8.json'],adaptation='A isola pergunta/resposta e inicia contraste em novo trecho. O ponto antes de Mas já existe no canônico: não se altera pontuação nem caixa. B conserva pergunta no contexto visual/causal; alvos semânticos dentro da pause-policy. Bordas naturais nunca cortadas; só se preenche silêncio faltante.'))
    h.save(OUT/'mapeamento.json',{'X':'B.wav','Y':'A.wav'})
    report=dict(status='started',calls=0,seed=42,params=old['params'],language_id='pt',device='cpu',threads=4,resources_sha256=resources,text=TEXT,metrics={},joins={},errors=[],human_review='Pendente: completude verbal, agrícola/GRÍ, respirações, continuidade e naturalidade. Sem ASR e sem aprovação automática.')
    try:
        for key in ('HF_HOME','XDG_CACHE_HOME','NUMBA_CACHE_DIR','MPLCONFIGDIR','TORCH_HOME','TMPDIR'):
            os.environ[key]=str(OUT/'runtime'/key); Path(os.environ[key]).mkdir(parents=True,exist_ok=False)
        os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',CUDA_VISIBLE_DEVICES='',PYTHONDONTWRITEBYTECODE='1')
        h.guard(OUT)
        sys.path.insert(0,str(h.REPO/'src/autoshorts/vendor/tts_ptbr_v03'))
        import tts_lab as lab, tts_v03 as tts, torch, numpy as np, soundfile as sf
        torch.set_num_threads(4)
        model=lab.load_chatterbox(SimpleNamespace(engine='chatterbox-ptbr',model_dir=Path(next(iter(resources))).parent,device='cpu'))
        report['runtime_version']=torch.__version__
        assert torch.__version__==old['runtime_version']
        for label,plan in PLANS.items():
            paths=[]
            for i,text in enumerate(plan['segments'],1):
                assert report['calls']<11
                random.seed(42); np.random.seed(42); torch.manual_seed(42)
                report['calls']+=1
                h.save(OUT/f'chamada-{report["calls"]:02}.json',dict(version=label,segment=i,text=text,seed=42,params=report['params']))
                t=time.monotonic()
                with torch.inference_mode(): audio=model.generate(text,language_id='pt',audio_prompt_path=list(resources)[-1],**report['params'])
                p=OUT/f'trecho-{label}-{i}.wav'
                assert not p.exists()
                sf.write(str(p),audio.detach().cpu().squeeze().numpy(),model.sr,subtype='PCM_16')
                report['metrics'][p.name]=dict(**metrics(p),generation_s=time.monotonic()-t)
                paths.append(p)
                print(f'Concluído trecho {label}-{i}; chamadas reais={report["calls"]}',flush=True)
            report['joins'][label]=tts.join_pcm(paths,plan['gaps'],OUT/f'{label}.wav',-42)
            report['metrics'][f'{label}.wav']=metrics(OUT/f'{label}.wav')
            print(label,report['metrics'][f'{label}.wav']['duration_s'],flush=True)
        report['status']='generated_pending_listening' if all(report['metrics'][f'{x}.wav']['valid_duration'] for x in PLANS) else 'generated_duration_requirement_failed'
    except Exception as e:
        report['status']='failed'; report['errors'].append(traceback.format_exc())
    report['previous_wavs_unchanged']=all(sha(Path(p))==s for p,s in previous.items())
    h.save(OUT/'resultado.json',report)
    cards=[]
    for blind,label in [('X','B'),('Y','A')]:
        m=report['metrics'].get(label+'.wav')
        cards.append(f'<fieldset><legend>{blind}</legend>'+ (f'<audio controls preload="none" src="{label}.wav"></audio><p>{m["duration_s"]:.2f} s totais; fala estimada {m["estimated_speech_s"]:.2f} s. Critério temporal: {"atingido" if m["valid_duration"] else "NÃO ATINGIDO"}.</p>' if m else '<p>Indisponível.</p>')+'<textarea placeholder="Completude, agrícola (GRÍ), continuidade, pausas e naturalidade"></textarea></fieldset>')
    with (OUT/'comparar.html').open('x') as f: f.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Etapa 10 — X/Y</title><style>body{font:18px system-ui;max-width:900px;margin:40px auto;padding:20px}fieldset{margin:24px 0;padding:20px}textarea{display:block;width:95%;height:90px}audio{width:100%}</style><h1>Escuta cega X/Y — narração longa</h1><p>Escuta humana pendente. O limiar acústico não confirma palavras nem tonicidade. Evite consultar mapeamento.json ou nomes dos arquivos antes de avaliar.</p><p>'+html.escape(TEXT)+'</p>'+''.join(cards)+'<p>Preferência <select><option>Pendente</option><option>X</option><option>Y</option><option>Empate</option></select></p><p>Campos locais, sem salvamento automático.</p><button onclick="window.print()">Imprimir avaliação</button></html>')
    print(json.dumps(dict(status=report['status'],calls=report['calls'],errors=report['errors']),ensure_ascii=False),flush=True)
if __name__=='__main__': main()

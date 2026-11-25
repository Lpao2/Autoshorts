"""Etapa 9: duas respostas, somente seeds distintas; harness da etapa 8 reutilizado."""
import os, sys
sys.dont_write_bytecode = True
import importlib.util, json, hashlib, time, random, traceback
from pathlib import Path
from types import SimpleNamespace
OUT = Path(__file__).resolve().parent
OLD = OUT.parent/'listening-v01'
spec = importlib.util.spec_from_file_location('stage8', OLD/'benchmark.py')
h = importlib.util.module_from_spec(spec); spec.loader.exec_module(h)
TEXT = 'Um terraco agrícola desacelera a agua e permite que parte dela se infiltre.'
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    if (OUT/'resultado.json').exists(): raise RuntimeError('Rodada já registrada; não repetir')
    previous = json.loads((OLD/'run-02/resultado.json').read_text())
    mapping = json.loads((OLD/'run-02/mapeamento.json').read_text())
    assert mapping == {'teste1':{'X':'B','Y':'A'},'teste2':{'X':'A','Y':'B'}}
    assert previous['calls']==5 and previous['status']=='generated_pending_listening'
    winners = {'teste1':{'winner':'Y','condition':'A: pergunta e resposta isoladas, join_pcm; alvo 710 ms; fronteira real 910 ms','source':'listening-v01/run-02/teste1-Y.wav'},'teste2':{'winner':'Y','condition':'B: A engrenagem maior gira mais devagar. mas transmite mais torque.','source':'listening-v01/run-02/teste2-Y.wav'}}
    h.save(OUT/'vencedoras-etapa8.json',dict(winners=winners,feedback='Ambas ainda precisam melhorar; agrícola pronunciada incorretamente; tonicidade correta GRÍ.',premium=False))
    ref = OLD/'run-02/teste1-Y.wav'
    question = OLD/'run-02/raw-1.wav'
    for p in (ref,question,OLD/'run-02/raw-2.wav'):
        assert digest(p)==previous['metrics'][p.name]['sha256']
    with (OUT/'amostra-M.wav').open('xb') as f: f.write(ref.read_bytes())
    report = dict(status='prepared',calls=0,stress_review='PENDENTE DE ESCUTA HUMANA',human_review='PENDENTE DE ESCUTA HUMANA',premium=False,asr_used=False,original_input=previous['inputs'][1],input=TEXT,text_difference='Somente agricola → agrícola; demais caracteres preservados. Comparação com Y não isola seed; entre novas candidatas varia somente seed.',params=dict(previous['params'],repetition_penalty=1.2,min_p=0.05,top_p=1.0),device='cpu',threads=4,language_id='pt',target_gap_ms=710,seeds=[43,44],metrics={'amostra-M.wav':h.measure(OUT/'amostra-M.wav')},errors=[],resources_sha256={})
    blind = {'amostra-K.wav':{'role':'new','seed':44},'amostra-M.wav':{'role':'stage8_test1_Y','seed':42},'amostra-R.wav':{'role':'new','seed':43}}
    h.save(OUT/'mapeamento.json',blind)
    h.save(OUT/'preflight.json',dict(winners=winners,original_generation=dict(input=previous['inputs'][1],seed=42,params=report['params'],reference='/home/lpao/tts-lab/referencias/engenharia-alex-sintetica-v1.wav',checkpoint='t3_pt_br.safetensors',device='cpu',threads=4,resources_sha256=previous['resources_sha256']),new_input=TEXT,question_reused_sha256=digest(question)))
    try:
        resources=[Path(p) for p in previous['resources_sha256']]
        missing=[str(p) for p in resources if not p.is_file()]
        if missing:
            report['status']='prepared_weights_unavailable'; report['missing']=missing
        else:
            report['resources_sha256']={str(p):digest(p) for p in resources}
            assert report['resources_sha256']==previous['resources_sha256'], 'Recursos diferem da etapa 8'
            for key in ('HF_HOME','XDG_CACHE_HOME','NUMBA_CACHE_DIR','MPLCONFIGDIR','TORCH_HOME','TMPDIR'):
                os.environ[key]=str(OUT/'runtime'/key); Path(os.environ[key]).mkdir(parents=True,exist_ok=False)
            os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',CUDA_VISIBLE_DEVICES='',PYTHONDONTWRITEBYTECODE='1')
            h.guard(OUT)
            sys.path.insert(0,str(h.REPO/'src/autoshorts/vendor/tts_ptbr_v03'))
            import tts_lab as lab, tts_v03 as tts
            import torch, numpy as np, soundfile as sf
            torch.set_num_threads(4)
            model_dir=resources[0].parent
            model=lab.load_chatterbox(SimpleNamespace(engine='chatterbox-ptbr',model_dir=model_dir,device='cpu'))
            report['runtime_version']=torch.__version__
            assert report['runtime_version']==previous['runtime_version']
            reference=resources[-1]
            for seed,label in ((43,'R'),(44,'K')):
                assert report['calls']<2
                random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
                report['calls']+=1
                # Persistir contagem antes da chamada; nenhuma retomada/repetição automática.
                h.save(OUT/f'inferencia-{seed}.json',dict(seed=seed,input=TEXT,params=report['params']))
                started=time.monotonic()
                with torch.inference_mode():
                    audio=model.generate(TEXT,language_id='pt',audio_prompt_path=str(reference),**report['params'])
                raw=OUT/f'resposta-{seed}.wav'
                sf.write(str(raw),audio.detach().cpu().squeeze().numpy(),model.sr,subtype='PCM_16')
                report['metrics'][raw.name]=dict(**h.measure(raw),generation_seconds=time.monotonic()-started)
                dest=OUT/f'amostra-{label}.wav'
                tts.join_pcm([question,raw],[710],dest,-42)
                report['metrics'][dest.name]=h.measure(dest)
                a=tts._read_pcm_mono(question); b=tts._read_pcm_mono(raw)
                natural=(tts._silence_edges(a[1],a[0],-42)[1]+tts._silence_edges(b[1],b[0],-42)[0])*1000/a[0]
                report['metrics'][dest.name]['question_answer_boundary']=dict(natural_ms=natural,inserted_ms=max(0,710-natural),total_ms=max(710,natural))
                print('Gerada candidata seed',seed,flush=True)
            report['status']='generated_pending_human_listening'
    except Exception as e:
        report['status']='failed'; report['errors'].append(dict(type=type(e).__name__,message=str(e),traceback=traceback.format_exc()))
    h.save(OUT/'resultado.json',report)
    cards=[]
    for label in ('K','M','R'):
        name=f'amostra-{label}.wav'
        player=f'<audio controls preload="none" src="{name}"></audio>' if (OUT/name).exists() else '<p>Indisponível: nenhuma síntese correspondente concluída.</p>'
        cards.append(f'<fieldset><legend>Amostra {label}</legend>{player}'+''.join(f'<p>{criterion} <select><option>Pendente</option><option>Boa / correta</option><option>Regular / incerta</option><option>Ruim / incorreta</option></select></p>' for criterion in ('Tonicidade de agrícola (GRÍ)','Entonação da pergunta','Pausa antes da resposta','Naturalidade geral'))+'<textarea placeholder="Observações e palavras incorretas"></textarea></fieldset>')
    with (OUT/'comparar.html').open('x') as f:
        f.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Voice Director v0.5 — escuta cega</title><style>body{font:18px system-ui;max-width:900px;margin:40px auto}fieldset{margin:24px 0;padding:20px}textarea{width:95%;height:70px}</style><h1>Escuta cega</h1><p>PENDENTE DE ESCUTA HUMANA. Ouça as três amostras sem consultar o mapeamento. Avalie a tonicidade em GRÍ. Não há garantia de correção nem aprovação por ASR.</p><p>O que interrompeu a enxurrada? Um terraco agrícola desacelera a agua e permite que parte dela se infiltre.</p><p>Uma referência anterior e até duas candidatas. A referência usava “agricola”, sem acento; ambas as novas usam “agrícola”. A pergunta é reutilizada. Esta comparação não isola o efeito da seed em relação à referência.</p>'+''.join(cards)+'<p>Preferência: <select><option>Pendente</option><option>K</option><option>M</option><option>R</option><option>Empate</option></select></p><p>Formulário local: use Imprimir / Salvar como PDF para registrar suas avaliações; os campos não são salvos automaticamente.</p><button onclick="window.print()">Imprimir avaliação</button></html>')
    print(json.dumps(dict(status=report['status'],calls=report['calls'],errors=report['errors']),ensure_ascii=False))
if __name__=='__main__': main()

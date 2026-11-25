"""Montagem única por inserções em zeros do PCM original; sem síntese."""
import sys
sys.dont_write_bytecode = True
import base64, hashlib, html, json, math, secrets, wave
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent
OLD=P.parent/'listening-v03'
def save(name, value):
    with (P/name).open('x',encoding='utf-8') as f:json.dump(value,f,ensure_ascii=False,indent=2);f.write('\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):
    with wave.open(str(p)) as f:
        assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,24000)
        return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').copy()
def measure(a):
    sr=24000;step=120;limit=32768*10**(-42/20); silent=0; spans=[];start=None
    for i in range(0,len(a),step):
        quiet=np.abs(a[i:i+step].astype(np.int32)).max(initial=0)<=limit
        if quiet:
            silent+=len(a[i:i+step])
            if start is None:start=i
        elif start is not None:spans.append((start,i));start=None
    if start is not None:spans.append((start,len(a)))
    peak=int(np.abs(a.astype(np.int32)).max())
    return dict(duration_s=len(a)/sr,estimated_speech_s=(len(a)-silent)/sr,
                acoustic_silence_s=silent/sr,frames=len(a),sample_rate=sr,
                peak_dbfs=20*math.log10(peak/32768),clipped_samples=int(np.count_nonzero((a==-32768)|(a==32767))),
                max_adjacent_step=int(np.abs(np.diff(a.astype(np.int32))).max()),
                pauses=[dict(start_s=x/sr,end_s=y/sr,duration_ms=(y-x)*1000/sr) for x,y in spans if y-x>=1200])
assert not (P/'resultado.json').exists() and not (P/'referencia.wav').exists() and not (P/'refinada.wav').exists()
mapping=json.loads((OLD/'mapeamento.json').read_text()); assert mapping['Y']=='A.wav'
old=json.loads((OLD/'resultado.json').read_text());plan=json.loads((OLD/'plano.json').read_text())
text=plan['text']; assert text==old['text']==' '.join(plan['plans']['A']['segments'])
source=OLD/mapping['Y']; assert sha(source)==old['metrics']['A.wav']['sha256']
a=read(source); original_metrics=measure(a)
analysis=json.loads((P/'analise-original.json').read_text())
# Segurança: ASR sem prompt confirma palavras em ambos os lados; a edição fica
# no miolo de silêncio medido, nunca no timestamp aproximado do ASR.
edits=[]
targets=[('desaparecer.','Ele',32.94,33.35,120,'Entre períodos: ressalva → explicação do efeito.'),
         ('fim,','o',44.405,44.65,95,'Conectivo introdutório da conclusão: No fim,')]
for left,right,lo,hi,add,reason in targets:
    ws=analysis['words']; pairs=[(w,v) for w,v in zip(ws,ws[1:]) if w['word'].strip()==left and v['word'].strip()==right and abs(w['end']-lo)<.2]
    assert len(pairs)==1
    w,v=pairs[0]; assert min(w['probability'],v['probability'])>.98
    assert any(abs(s['start_s']-lo)<1e-8 and abs(s['end_s']-hi)<1e-8 for s in original_metrics['pauses'])
    lower=round((lo+(hi-lo)*.25)*24000);upper=round((lo+(hi-lo)*.75)*24000)
    candidates=[i for i in range(lower,upper) if a[i-1]==0 and a[i]==0]
    assert candidates,'Nenhuma fronteira exata em zero; recusar edição'
    at=min(candidates,key=lambda i:abs(i/24000-(lo+hi)/2))
    local=a[at-120:at+120].astype(np.int32)
    assert np.sqrt(np.mean(local**2))<100 # < -50 dBFS em 10 ms
    edits.append(dict(after=left,before=right,reason=reason,original_start_s=lo,original_end_s=hi,
                      before_ms=round((hi-lo)*1000,3),added_ms=add,after_ms=round((hi-lo)*1000+add,3),
                      insertion_frame_original=at,insertion_s_original=at/24000,inserted_frames=add*24,
                      local_10ms_rms_dbfs=20*math.log10(max(1,float(np.sqrt(np.mean(local**2))))/32768),
                      asr_left=w,asr_right=v))
chunks=[];cursor=0;shift=0
for e in edits:
    at=e['insertion_frame_original'];chunks += [a[cursor:at],np.zeros(e['inserted_frames'],dtype='<i2')];cursor=at
    e['insertion_frame_refined']=at+shift;shift+=e['inserted_frames']
chunks.append(a[cursor:]);b=np.concatenate(chunks)
with (P/'referencia.wav').open('xb') as f:f.write(source.read_bytes())
with (P/'refinada.wav').open('xb') as raw:
    with wave.open(raw,'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(24000);f.writeframes(b.tobytes())
metrics={n:dict(**measure(read(P/n)),sha256=sha(P/n)) for n in ('referencia.wav','refinada.wav')}
variants=['referencia.wav','refinada.wav'];secrets.SystemRandom().shuffle(variants)
blind=dict(zip(('X','Y'),variants))
save('mapeamento.json',dict(mapping=blind,method='Permutação aleatória com SystemRandom, uma vez; fixa nos arquivos. Papéis e durações ocultos na interface.',
                             source_stage10=dict(label='Y',file='listening-v03/A.wav',sha256=sha(source)),approved=None))
protected=[dict(**s,decision='preservada: pausa entre períodos já longa (>=450 ms)') for s in original_metrics['pauses'] if s['duration_ms']>=450]
report=dict(status='pending_human_listening',approved=False,tts_inferences=0,asr_inferences=analysis['asr_calls'],
            source_winner=dict(stage10_label='Y',file=str(source.relative_to(P.parent)),sha256=sha(source),
                               strategy=plan['plans']['A'],seed=old['seed'],params=old['params'],resources_sha256=old['resources_sha256'],
                               engine='Chatterbox PT-BR',checkpoint='t3_pt_br.safetensors',reference='engenharia-alex-sintetica-v1',
                               note='Todos os parâmetros e a pronúncia herdados por reutilização integral do PCM, sem nova inferência.'),
            text=text,caption_text=text,text_sha256=hashlib.sha256(text.encode()).hexdigest(),
            caption_text_sha256=hashlib.sha256(text.encode()).hexdigest(),
            textual_integrity='Roteiro exato herdado; todos os frames originais preservados em ordem. Legendas existentes não editadas. ASR é auxiliar e não prova fidelidade verbal absoluta.',
            metrics=metrics,edits=edits,protected_long_pauses=protected,
            pause_policy=dict(sentence_long_ms=450,introductory_long_ms=350,scope='Limiares conservadores escolhidos para este benchmark, não configuração de produção.',
                              question_answer='1490 ms preservados; não se acrescentou silêncio entre pergunta e resposta.',
                              other_commas='Preservadas; somente No fim recebe alteração.'),
            speech_estimate_method='Janelas 5 ms com pico > -42 dBFS, como Etapa 10; inclui possível respiração e exclui fonemas fracos. Não é VAD linguístico.',
            limitations=['Sem escuta humana nesta execução. A refinada permanece candidata.',
                         'ASR indicativo apresentou divergências em outras palavras (ex.: Em vez de deixar a encosta); não se corrigiu o áudio aprovado nem as legendas. A preservação textual relativa à vencedora é garantida pelo PCM.',
                         'Nenhuma síntese localizada necessária: as duas fronteiras tinham silêncio real e inserção segura em zeros.'])
save('resultado.json',report)
cards=''.join('<section><h2>'+label+'</h2><audio controls preload="none" src="data:audio/wav;base64,'+base64.b64encode((P/name).read_bytes()).decode()+'"></audio><label>Observações '+label+'<textarea placeholder="Pausas, continuidade e naturalidade"></textarea></label></section>' for label,name in blind.items())
page='''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Etapa 11 — escuta X/Y</title><style>body{font:18px system-ui;line-height:1.5;max-width:850px;margin:40px auto;padding:0 22px;background:#f5f5f2;color:#202927}section{background:white;border:1px solid #ccd4cf;padding:20px;margin:22px 0;border-radius:12px}audio{width:100%}label{display:block}textarea{display:block;width:95%;min-height:80px;font:inherit}summary,button,select{font:inherit;cursor:pointer}h2{margin-top:0}</style></head><body><h1>Refinamento de pausas — X/Y</h1><p>Ouça as duas amostras completas, no mesmo volume. Compare a continuidade, as transições de pensamento e a conclusão. Ambas aguardam avaliação; nenhuma candidata foi automaticamente aprovada.</p><p>Os papéis e as durações ficam ocultos nesta tela. Consulte o mapeamento apenas após escolher. Os áudios estão incorporados para escuta local.</p>'''+cards+'<label>Preferência <select id="choice"><option>Pendente</option><option>X</option><option>Y</option><option>Empate</option></select></label><p>Campos locais, sem salvamento automático. Use imprimir para guardar sua avaliação.</p><button onclick="window.print()">Imprimir avaliação</button><details><summary>Roteiro comum integral</summary><p>'+html.escape(text)+'</p></details><script>document.querySelectorAll("audio").forEach(a=>a.addEventListener("play",()=>{document.querySelectorAll("audio").forEach(b=>{if(a!==b)b.pause()});a.playbackRate=1}));</script></body></html>'
with (P/'comparar.html').open('x',encoding='utf-8') as f:f.write(page)
readme=f'''# Etapa 11 — refinamento discreto de pausas

Abra `comparar.html`. Ordem X/Y aleatória, fixa e documentada em `mapeamento.json`; a página não revela papéis, durações ou nomes. Áudio incorporado, sem dependências de rede. **Avaliação humana pendente; refinada não aprovada.**

A vencedora da Etapa 10 é **Y = A.wav**, conforme mapeamento real. `referencia.wav` é cópia binária integral dessa vencedora, SHA-256 `{sha(source)}`. Chatterbox PT-BR, checkpoint t3_pt_br.safetensors, referência engenharia-alex-sintetica-v1, seed 42; parâmetros e plano de seis blocos registrados em resultado.json. Nenhum timbre, velocidade, pronúncia ou parâmetro foi regenerado.

| Arquivo | Total | Fala estimada |
|---|---:|---:|
| referencia.wav | {metrics['referencia.wav']['duration_s']:.3f} s | {metrics['referencia.wav']['estimated_speech_s']:.3f} s |
| refinada.wav | {metrics['refinada.wav']['duration_s']:.3f} s | {metrics['refinada.wav']['estimated_speech_s']:.3f} s |

| Fronteira | Original | Refinada | Acréscimo |
|---|---:|---:|---:|
| desaparecer. / Ele ajuda | 410 ms | 530 ms | 120 ms |
| No fim, / o segredo | 245 ms | 340 ms | 95 ms |

Pausas medidas antes da edição: pico por janelas de 5 ms a -42 dBFS. Fala efetiva é estimativa acústica conservadora, igual à metodologia da Etapa 10; não equivale a reconhecimento linguístico. As duas amostras superam 30 s estimados, com roteiro completo: pergunta, explicação e conclusão.

Somente duas inserções de zeros, sem remover/substituir qualquer amostra original, sem fades, normalização ou time-stretch. O ASR local offline confirmou as palavras adjacentes com probabilidade >0,98; a fronteira exata foi escolhida em zeros consecutivos, no miolo do silêncio real, com RMS local abaixo de -50 dBFS. Todos os fonemas, finais e respirações originais permanecem no PCM. Verificação estrutural de descontinuidades não substitui escuta humana.

Por prudência, períodos com >=450 ms e conectivos com >=350 ms são considerados já longos neste benchmark. São critérios locais, não alterações em configs. Pausas de 475, 545 e 675 ms e todas as junções entre blocos (690–1490 ms) preservadas. Pergunta/resposta mantém 1490 ms. Não se acrescentaram pausas nas demais vírgulas.

**Inferências TTS: 0.** Uma passagem ASR usando faster-whisper-small já instalado/em cache, CPU int8 e rede bloqueada. ASR não é síntese. Não houve instalação ou download. O ASR tem divergências fora dos pontos editados, registradas em resultado.json; não houve tentativa de corrigir a vencedora aprovada. Texto do roteiro e texto comum de legendas idênticos e com hash; nenhuma legenda preexistente foi editada. A garantia de preservação relativa à vencedora vem da identidade de todos os frames, não do ASR.

`analise-original.json`: palavras e pausas antes de editar. `resultado.json`: configuração herdada, métricas, pausas, hashes e limitações. `preservacao-inicial.json`: hashes de todos os arquivos anteriores deste experimento. `validacao.json`: validações leves independentes, incluindo reconstrução exata do PCM e preservação de arquivos antigos.

Scripts novos e exclusivos: `analisar.py` (não repetir; ASR único), `refinar.py` (não repetir; recusa sobrescrita) e `verificar.py` (validação leve, sem TTS). Somente esta pasta foi criada. Nenhum arquivo de produção, motor, vendor, configuração, cache anterior ou histórico git foi modificado.
'''
with (P/'README.md').open('x',encoding='utf-8') as f:f.write(readme)
print(json.dumps(dict(metrics=metrics,tts_inferences=0,edits=edits),ensure_ascii=False))

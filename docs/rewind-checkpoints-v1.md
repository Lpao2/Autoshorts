# Rewinds opcionais — produção v1

Estado: integrado ao criador principal por autorização do usuário em 10/11/2026.
É opcional na autoria: sem `rewindDirector`, nenhum relógio ou áudio muda.
Não foi modificado `motor/`, timer, conta ou publicação.

## O que existe

`rewind_policy.py` valida storyboard e resolve marcadores de fala na timeline; `rewind-director.js` fornece relógios determinísticos e overlay; `rewind_media.py` cria scratch original e mistura apenas nos intervalos declarados. Os três são código próprio AutoShorts.

- `educational_replay`: volta à causa; a repetição precisa acrescentar informação visual. Nenhuma solução nova é introduzida automaticamente. Validado por testes de contrato/runtime; este laboratório renderizado não demonstra esse tipo.
- `causal_branch`: volta a checkpoint, conserva soluções anteriores e permite apresentar uma nova peça/consequência. Demonstrado no laboratório de dois checkpoints.

Ausência de contrato mantém fonte/áudio anteriores byte a byte. Não há novo requisito para roteiros antigos. Não misturar esse relógio com `roteiro.jogo`, pois inverteria o tempo duas vezes.

## Contrato

Ver exemplo concreto em `videos/lab-rewind-causal-v1-20261110/rewind-storyboard.json`.

- `version:1`; `checkpoints:[{id,time,state}]`: tempo físico e estado semântico reconstruído pela cena.
- `events:[{id,type,reason,checkpoint,at:{plano,word,occurrence},duration,pre_state,post_state,reveal,persist,visible_actions,camera,audio,overlay}]`.
- `duration` até1,5s; sem sobreposição e antes do CTA. `post_state` deve ser o checkpoint e manter as soluções anteriores. O `reveal` de um ramo deve introduzir solução nova.
- `camera.during:'hold'`; `audio.kind:'none'|'original_synthetic'`; `gain` do scratch0..0,3. Áudio privado/de referência não é aceito.
- `overlay:{desaturate:.72,static:.035,icon:'rewind'}`: parciais, estática leve, ícone explícito.

`compile_timeline(contract,timeline,content_end=...)` exige a palavra alinhada e planos não ambíguos; não estima o marcador por porcentagem da frase. O laboratório usa ASR local aprovado e `speech_alignment.write_alignment`, seguido do montador de timeline nativo com cache.

## Uso em uma cena própria

```js
const clock=K.rewindDirectorV1.create(AS_REWIND);
const fx=K.rewindDirectorV1.overlay(K);
function cena(editorialTime){
  const s=clock.sample(editorialTime);
  // Reatribuir TODOS os estados/poses necessários a partir de s.sourceTime/s.branch.
  // Nunca depender do quadro anterior, acumular deslocamento ou disparar timers.
  atualizarMecanismo(s.sourceTime,s.branch,s.state);
  atualizarCamera(s.cameraTime); // congela a câmera durante a volta
  atualizarGuia(editorialTime); // guia/narrador não precisam atuar de trás para frente
  fx.apply(editorialTime,s);
}
```

`editorialTime` continua comandando voz/legendas. Não chamar `K.quadro(s.sourceTime)`: isso voltaria também o relógio editorial. O runtime não simula física nem reconstrói automaticamente uma cena arbitrária. A cena precisa reconstruir poses, visibilidade, materiais, peças e câmera determinísticos. Os checkpoints do laboratório também são verificados pelas matrizes mundiais reais.

O overlay é aplicado depois do desenho nativo, pois o kit redefine o filtro CSS a cada quadro. O código do kit foi somente lido. Na produção, a extensão é instalada no canal, mas só ativa o overlay mediante contrato e chamada da cena. `bundle_scene()` permanece disponível para laboratórios isolados.

## Reproduzir

```bash
cd /home/lpao/Documents/ChatGPT/Autoshorts
.venv/bin/python experiments/rewind-checkpoints-v1/run.py --render
```

Reutiliza cache; pode sintetizar somente trechos novos caso o texto mude. Usa o serviço Chatterbox residente, Voice Directorv0.5 vigente e lock de síntese existente. Não inicia nem reinicia serviços, não chama Codex/Gemini, não agenda e não publica. Sem `--render`, produz somente imagens/QAs.

Saída: `/home/lpao/Desktop/maquina-preguica-3d/videos/lab-rewind-causal-v1-20261110/preview.mp4`.

## Áudio e direitos

O scratch é ruído/chirp procedural determinístico gerado por `rewind_media.scratch`; não usa `preview.mp3` nem qualquer amostra do ZIP. A decisão de licença para distribuição do código/efeito pertence ao titular do projeto; não há asset externo incorporado. O áudio de referência v10 permanece apenas como referência privada não liberada.

A voz nunca é revertida, acelerada ou reprocessada pelo rewind. O mixer preserva todas as amostras fora dos intervalos e reduz somente o efeito quando necessário para não clipar. O julgamento do timbre/volume do scratch ainda depende da escuta humana.

## Integração principal

O mesmo comando `autoshorts.main criar ... --render` aceita `rewindDirector` no
`script_json`. A instrução de autoria descreve o contrato e a cena deve consumir
os relógios e overlay explicitamente. A extensão oficial
`canal/pecas/autoshorts-rewind-director-v1.js` resolve os marcadores na timeline
nativa em `K.preparar`, antes de `CENA.montar`; não reescreve `cena.js`.
A revisão visual final acontece após narração/alinhamento reais. Episódios com
rewind pulam somente a revisão preliminar com voz sintética, nunca a revisão final.
`visual_repair.inputs` inclui runtime e tempos resolvidos, invalidando evidências
se eles mudarem. `audio_remix` adiciona scratch original ao stem de narração em
arquivo separado, antes do mix padrão com música/efeitos; hash da política inclui
os eventos e impede duplicação no retry. `creative_video` verifica o contrato e
recibo/checksum do stem. Narração e legendas continuam no tempo editorial normal.

Roll-back por episódio: omitir `rewindDirector` e as chamadas ao relógio/overlay na
cena antes de produzir. Não editar episódios entregues. A integração não converte
cenas antigas automaticamente nem garante didática humana apenas pelo contrato.

Setas: revisão aprovada reduz cabeça e espessura em exatamente 20%, mantendo a
extremidade, comprimento físico e marcador direcional determinístico.

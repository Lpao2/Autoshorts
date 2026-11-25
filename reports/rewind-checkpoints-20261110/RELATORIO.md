# Rewind narrativo v1 — entrega para avaliação humana

**Estado: LABORATÓRIO. Não ativado na autoria, worker, dispatcher ou scheduler.**

## Prévia

`/home/lpao/Desktop/maquina-preguica-3d/videos/lab-rewind-causal-v1-20261110/preview.mp4`

- Duração: 43.382s,1080×1920, H.264/AAC,30fps.
- Conteúdo antes do CTA:37,45s. Não há silêncio artificial para alcançar a duração.
- Volta1:6,445–7,845s; retorna antes da carga e introduz coluna.
- Volta2:20,246–21,646s; mantém a coluna e introduz diagonal.
- Cada volta dura1,4s; narração/legendas continuam no tempo editorial.
- CTA sobre estruturas, seguido do cartão nativo. Não há cálculo de resistência ou recomendação de construção: deformações são qualitativas e identificadas como ilustração.

## Implementação

Código próprio AutoShorts: rewind_policy.py (contrato/amarração à fala), assets/rewind-director.js (relógios absoluto/editorial/câmera e overlay) e rewind_media.py (scratch original/mix). Scene bundle opt-in apenas no laboratório. Não foram instaladas extensões globais.

Contrato suporta educational_replay e causal_branch. O tipo2 foi renderizado com duas soluções persistentes. O tipo1 possui contrato/runtime testados; não foi gerada nova prévia dele nesta execução e o laboratóriov10 anterior não foi alterado. Em ambos, retorno é opcional e exige motivo didático. Não se promete que o runtime reconstrua automaticamente qualquer cena: o código autorado precisa descrever poses/visibilidade/materiais por tempo absoluto.

## Validação e desempenho

- 151quadros de QA de estados,0falhas; avanço/seek repetível e matrizes determinísticas.
- Saltos máximos nos checkpoints:0 nos dois casos medidos. Coluna persiste na segunda volta; diagonal só aparece depois dela.
- Dessaturação e estática/ícone aparecem somente nos retornos; câmera congela nas duas voltas.
- Apoio: pés do guia no piso; base do ensaio apoiada no tapete da bancada por sua altura documentada. Gaps numéricos0 e≈4,5e-10m.
- Oito frases de fala aprovadas. Uma primeira síntese de “coluna” foi reconhecida como “corona”; trocada só essa frase por “mantemos o apoio”. 7/8WAVs originais preservados, sem alterar parâmetros/voz.
- ASR médio local no áudio EXTRAÍDO DO MP4:100%de cobertura, sem palavras faltantes/extras; tailcheck passou.
- Scratch original ~8.9/8.7dB abaixo da voz (RMS dos intervalos); WAV fora desses intervalos idêntico ao original. Codec AAC é naturalmente uma nova codificação.
- Pico do mix0,583FS, sem clipping.
- Render final:77.702s para1302quadros (~1,79×duração). Máximo amostrado:355objetos e28498triângulos. Não é benchmark de GPU isolado; inclui navegador/captura/FFmpeg. Houve renders intermediários para corrigir o laboratório.
- 119 testes passaram na seleção de regressão, incluindo 10 testes novos do rewind. Uma expectativa antiga v3 em test_creative_episode foi atualizada para a direção v4 real; o código de produção v4 não foi revertido. Ruff/sintaxe JS passaram nos módulos de entrega.

## Auditoria/preservação

Handoff:106entradas;104conferiam inicialmente,2documentos auxiliares fora do repo estavam ausentes/diferentes. Nenhum snapshot foi copiado sobre fonte atual. Na comparação final, único arquivo existente do handoff alterado foi a expectativa do teste citada acima (backup local incluído).

33arquivos JS de motor/ conferidos por hash durante o render:nenhuma alteração. Voice Directorv0.5 e direção editorial-cinematic-v4 preservados. Worker TTS continua1422177, identidadee77fb51cd1af07d10f608c1e8dadaa251fe9c4dd3c1d24a2a1b798349af50dff. Não houve reinício de serviço/timer, alteração de conta, publicação, agendamento, deploy, commit ou chamadas pagas. Narração nova usou somente Chatterbox local aprovado.

## Som e direitos

Scratch gerado do zero por ruído/chirp procedural, sem amostras externas. O preview.mp3/efeitov10 do pacote NÃO foi usado nem liberado para publicação. O efeito original atende à intenção de retorno; a semelhança estética e volume dependem da avaliação humana. Não foi simulada uma aprovação auditiva humana por ASR.

## Arquivos

- src/autoshorts/rewind_policy.py
- src/autoshorts/rewind_media.py
- src/autoshorts/assets/rewind-director.js
- experiments/rewind-checkpoints-v1/{prepare.py,compile.py,run.py,check_audio.py,scene.js}
- tools/render_rewind_lab.cjs
- tests/test_rewind_policy.py e tests/js/rewind_director.cjs
- tests/test_creative_episode.py:uma expectativa v3→v4
- docs/rewind-checkpoints-v1.md
- Episódio isolado e evidências em/home/lpao/Desktop/maquina-preguica-3d/videos/lab-rewind-causal-v1-20261110

Roteiro, storyboard, cues medidos, WAVs, MP4,8PNGseQA estão no laboratório. O código/áudio da primeira tentativa está em versoes/.

## Integração e rollback

Rota real atingida:seletor de voz de produção → adaptador ptbr-v03-render.cjs/v0.5 → motor/render.js --so-narracao → ASR/alinhamento existente → K/PAGINA do renderer real/Three.js → FFmpeg local + QA do MP4. A renderização de prévia é comandada pelo driver isolado AutoShorts; não passou pelo criador automático, importador ou scheduler. Não declarar integração automática concluída.

Após aprovação humana:ligar contrato opcional na chamada de autoria já existente; compilar após alinhamento, antes de revisão/render; adaptar mix opt-in; adicionar QA final de checkpoints no caminho automático; feature flag desativada por padrão durante a implantação. Isso ainda NÃO foi ativado.

Rollback:deixar de chamar o runner/bundle e arquivar o diretório de laboratório e os arquivos novos. Sem hooks globais para remover. Se necessário reverter apenas a expectativa do teste, usando diff do backup, preservando mudanças posteriores. Ver docs/rewind-checkpoints-v1.md para comando reproduzível.

## Avaliação solicitada

Assistir à prévia inteira e avaliar clareza das duas consequências, retorno, conservação da coluna, entrada da diagonal, câmera, volume/timbre do scratch e continuidade da fala. Nenhum padrão automático será ligado sem essa avaliação.

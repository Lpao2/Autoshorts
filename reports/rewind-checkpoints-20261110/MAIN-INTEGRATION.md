# Integração principal — 10/11/2026

Autorizada pelo usuário nesta rodada. Rewind opcional agora pertence ao comando
principal de criação: orientação de autoria, validação do contrato, extensão
oficial, resolução de palavras medidas, revisão visual com hashes e mix/QA final.
Não se exige rewind em todos os vídeos. Cenas devem implementar seus estados
absolutos; o runtime não inventa a mecânica nem converte episódios antigos.

Setas: cabeça (largura/comprimento) e diâmetro da haste reduzidos exatamente 20%.
Comprimento físico, origem, extremidade, direção e marcador temporal preservados.
Alvos mínimos agora 48 px de cabeça / 16 px de haste em 1920 px de altura,
respeitados os limites proporcionais. A extensão foi sincronizada com canal/pecas.

## Arquivos

- creative_episode.py: orientação/validação opcionais; apenas a revisão preliminar
  de voz sintética é omitida nos rewinds, conservando revisão final com fala real.
- rewind_policy.py: instalação oficial e compilação contra timeline medida.
- assets/rewind-director.js: resolução nativa em K.preparar, antes de CENA.montar.
- audio_remix.py: scratch procedural em stem separado, antes do mix normal;
  fingerprint inclui eventos/tempos, retry não acumula efeitos.
- creative_video.py: contrato, intervalos e hashes do áudio original/processado.
- visual_repair.py / original_cycle.py: invalidação por runtime/política/tempos.
- assets/annotation-readability.js / visual_direction.py: setas 20% menores.
- testes JS/Python e docs/rewind-checkpoints-v1.md atualizados.

## Evidência real

131 testes selecionados passaram; Ruff e verificação JS passaram.
Teste adicional de proporção confirma fator exato 0,8 e vetor inalterado.
Compiladores Python/JS produzem o mesmo contrato na timeline medida.

Cópia isolada LAB_ONLY: videos/lab-rewind-main-integration-20261110.
Cena sem bundle manual, carregada pela extensão oficial instalada no canal.
Render real pelo motor/render.js: 1302 quadros em 67 segundos; MP4 completo
43,382 s, 1080x1920. Mixer principal executado sobre o MP4 real; segunda execução
manteve SHA256 idêntico. Amostras PCM fora dos intervalos de rewind são idênticas
às do stem original. Revisão densa: 151 estados, zero falhas, seek determinístico,
coluna preservada no segundo checkpoint e overlay restrito às duas voltas.
Imagens 06.png e folha.jpg abertas e examinadas.

Limite do teste: a revisão legada nativa acusa 24 avisos/correções neste laboratório
(por exemplo nomes não registrados no K.pecas e exigência antiga de câmera diferente
por frase). O render isolado usou --mesmo-assim para exercitar o caminho nativo;
isso NÃO equivale a aprovação integral do criador nem foi habilitado como bypass
novo na produção. A revisão final AutoShorts continua obrigatória nas criações.
Não foi chamada autoria nova, entregue ou publicado este teste. Voz v0.5 e direção
v4 preservadas; motor/, serviços, contas e agendamentos não foram editados.

Resultados/checksums: main-integration-results.json. Prévia local: pasta do teste.

# Voice Director PT-BR v0.5 — integracao inicial

Data: 2026-11-10. Implementado no código e habilitado na configuração local.
**Confirmação operacional BLOQUEADA:** o sandbox recusou a leitura HTTP local
`127.0.0.1:3910/health` com `Operation not permitted`. Existe um PID registrado
em `~/tts-lab/run/chatterbox.pid`, mas isso não prova processo vivo nem a versão
carregada. Nenhum serviço foi iniciado/reiniciado. Não se declara que um worker
já residente tenha carregado os fontes novos. Nenhum episódio foi gerado.

## Vencedora identificada

Etapa 11: `experiments/voice-director-v04/listening-v04/mapeamento.json` associa
**Y a refinada.wav**, não a A.wav. O SHA-256 verificado está no relatório desta
integração. A base é o Y da Etapa 10: `listening-v03/A.wav`, também idêntico a
`listening-v04/referencia.wav` (SHA-256
`4618604b436e5e6c3dda352c660d15449558cbb7ed458176754ad38f4aaa0db5`).

Foram lidos README, resultado, mapeamento, plano e scripts reais das duas etapas.
Os registros históricos ainda dizem aprovação pendente: foram preservados; a
aprovação que fundamenta esta integração é a decisão explícita do usuário na
Etapa 12. Nenhum resultado experimental foi reescrito ou executado novamente.

A base tem seis blocos, seed 42 reiniciada por bloco e parâmetros comuns:
exaggeration 0.56, temperature 0.8, cfg_weight 0.45, repetition_penalty 1.2,
min_p 0.05, top_p 1.0. Os alvos de junção eram 180/710/160/300/440 ms; o silêncio
natural excedeu todos eles. Portanto a diferença efetiva da Etapa 10 era a
segmentação/contexto de síntese, não silêncio artificial acrescentado.

Na Etapa 11, 48,560 s viraram 48,775 s somente por inserções de zeros:
+120 ms depois de “desaparecer.” e +95 ms depois de “No fim,”, com alinhamento
ASR adjacente, silêncio acústico verificado e fronteira entre zeros consecutivos.
Não houve inferência TTS. Esses números não viraram duração obrigatória nem regra
para toda ocorrência dessas palavras.

## Comportamento integrado

O módulo próprio `src/autoshorts/voice_director_v05.py` substitui a direção antiga
quando `voice_director.enabled` está ativo. Não altera vendor, checkpoint ou
referência. Os hashes locais dos quatro recursos do modelo e do WAV de referência
foram comparados com os da vencedora e coincidem.

A política conserva uma abertura curta com sua explicação, agrupa no máximo dois
períodos quando a abertura tem menos de 18 palavras e isola perguntas, respostas,
contraste e conclusão com marcadores explícitos. Duas sentenças de conclusão
podem permanecer juntas. Não divide vírgulas, dois-pontos nem pontos decimais.
No roteiro integral do benchmark, o teste confirma exatamente os seis blocos,
parâmetros e alvos da base vencedora. Isso não comprova equivalência auditiva de
uma nova inferência.

Alvos configuráveis de silêncio **total**, e não acréscimos fixos:

| Transição | Alvo ms |
|---|---:|
| Entrada de pergunta | 180 |
| Pergunta para resposta | 710 |
| Fim de período | 160 |
| Contraste explícito | 300 |
| Conclusão explícita | 440 |
| Continuidade de ideia | 0 |
| Conectivo introdutório interno | 0 |

São os controles reproduzíveis herdados da montagem vencedora. Só se completa
o silêncio faltante nas bordas; pausas existentes nunca são encurtadas. O preloader
compensa os 100 ms que o renderizador já acrescenta. A detecção conservadora mede
janelas de 5 ms a -42 dBFS. Todos os frames dos trechos permanecem em ordem;
nenhum corte, fade ou normalização novo. Velocidade e aceleração continuam em 1.

A distinção de conectivo introdutório existe, mas edição interna está explicitamente
**desabilitada** (`internal_pause_edits: false`). Não há localização automática
confiável das duas fronteiras manuais em novos áudios. Não se tenta adivinhar
posição pelo número de palavras, nem se insere pausa em toda vírgula. Assim, os
dois refinamentos internos específicos da Etapa 11 não foram generalizados.

## Caminho real para novos episódios

`original_cycle.create` (automação) → `autoshorts.main criar` →
`creative_episode.production_voice` / `materialize` → snapshot `voz` com modelo
`chatterbox-ptbr-v03`, fingerprint e `voiceDirector: voice-director-ptbr-v0.5` →
renderização com `--require assets/ptbr-v03-render.cjs` → `local-tts.gerar` nativo →
serviço HTTP local backend `ptbr-v03` → `tts_worker.py` →
`autoshorts.ptbr_v03.synthesize` → `voice_director_v05.plan` → junção PCM.

A etapa TTS do produtor usa `~/tts-lab/ttsctl.py start --backend ptbr-v03`.
As cópias instaladas de `tts_service.py` e `tts_worker.py` foram comparadas
byte a byte com `deploy/tts/` e são iguais; importam este adaptador do AutoShorts.
Nenhum arquivo desses diretórios externos foi modificado. Não é necessário rodar
scripts de experiments para a nova rota.

O seletor novo só atua em PT / PT-BR com Chatterbox v0.3. Kokoro, modelo explícito
`chatterbox-multilingual` e outros idiomas não recebem a política. Se houver fallback
explícito para Kokoro, as bordas mantêm o alvo anterior de 550 ms. Os perfis vocais
antigos continuam no bloco `direction` para rollback.

O produtor solicita TTS por frase/cena editorial. A política não reúne áudios de
cenas diferentes para sintetizar um novo bloco: isso exigiria alinhamento para
separá-los novamente. Portanto a reprodução exata dos seis blocos é garantida
pelo teste apenas quando aquele roteiro integral entra na mesma requisição.
A continuidade entre cenas continua sujeita à divisão editorial e revisão humana.

## Texto, cache e timeline

Não se altera texto editorial para forçar pausas. Acentos e pontuação são mantidos;
a preparação nativa já existente de números/unidades continua no `local-tts`.
O novo segmentador valida a identidade textual normalizando apenas espaços.

O fingerprint inclui política e hash do seu código, além de pesos, vendor e ponte.
O cache de síntese inclui texto, referência, parâmetros e política de seed fixa por
bloco, separando-o do cache antigo com seed derivada de hash. Alterar só os alvos
de pausa reutiliza segmentos. Os WAVs de borda são derivados e validados pelo PCM;
cache corrompido é reconstruído atomicamente. Os caches anteriores não foram limpos.

O renderizador mede cada WAV após as bordas para construir a timeline, incluindo
silêncio novo; não conserva duração anterior. A rota existente de speech_qa/fidelity
executa `speech_alignment.write_alignment` sobre o áudio gerado antes da entrega.
Não são editadas legendas de episódios anteriores. Testes de alinhamento/timeline
passaram; não houve vídeo completo para validar sincronização perceptiva nesta etapa.
Snapshots com fingerprint antigo não são atualizados automaticamente: incompatibilidade
é rejeitada, não convertida silenciosamente. Não rerenderizar episódios aprovados.

## Configuração e rollback

Arquivo: `config/production/tts-ptbr-v03.json`.
Estado entregue: `enabled: true` (Chatterbox v0.3) e
`voice_director.enabled: true`, versão `voice-director-ptbr-v0.5`.

Para desativar somente esta melhoria nos **novos** episódios:

```json
"voice_director": {
  "enabled": false
}
```

Alterar apenas esse booleano no objeto existente; manter os outros campos.
Isso recupera o segmentador, perfis, overrides de pontuação, seed derivada e pausas
v0.3 anteriores. Manter o `enabled` do nível raiz em true para preservar o checkpoint
PT-BR. Não é necessário migrar para outro motor. A identidade global muda; criar
snapshots novos, sem modificar episódios já gerados.

Um worker que já importou Python pode exigir reinício **manual e explícito** após
mudança de fontes/configuração; não houve reinício nesta entrega. Na operação local,
verificar `/health` e a identidade da resposta antes de produzir. Se houver versão
residente antiga, o operador pode usar o controle existente em janela adequada:
`python3 ~/tts-lab/ttsctl.py restart --engine chatterbox --backend ptbr-v03`.
Este comando é documentação para operação manual; não foi executado nem agendado.
Também no rollback, não iniciar timer, publicação ou geração automaticamente.

Backups pontuais:
`backups/voice-director-v05/20261110-132819-876210/`, com manifestos SHA-256.
Não sobrescrever esses backups. Há cópias integrais prévias dos seis arquivos
existentes alterados; o fixture JS foi recuperado da leitura inicial, com manifesto
separado. Não restaurar a árvore inteira: pode conter trabalho local independente.

## Validação e limites

122 testes passaram em 4,51 s:

```bash
.venv/bin/python -m pytest -o addopts='' -q \
  tests/test_voice_director_v05.py tests/test_ptbr_v03.py \
  tests/test_creative_episode.py tests/test_original_cycle.py \
  tests/test_speech_alignment.py tests/test_timeline_contract.py \
  tests/test_production_dispatch.py
```

Cobertura: seletor real de produção, idiomas/motores, habilitar/desabilitar,
acentuação/pontuação, plano do benchmark, parâmetros e seeds, cache/idempotência,
PCM e duração, pausas contextuais, silêncio excessivo, corrupção de cache de bordas,
compensação do renderizador, preloader Node, alinhamento/timeline e automação.
Inferências são simuladas nos testes; não há modelos carregados nem chamadas TTS.
Ruff passou para ponte, módulo novo e testes novos.

Sem novas inferências, ASR, download, instalação, APIs externas, serviços reiniciados,
automação diária, servidor remoto, publicação, agendamento ou episódio completo.
O motor de terceiros e os fontes vendor não foram editados. Trabalho local anterior
foi preservado. O relatório operacional está em `reports/voice-director-v05/resultado.json`.

Continuam humanos: naturalidade, completude verbal, tonicidade, abreviações ambíguas,
respirações, continuidade entre cenas e sincronização percebida. Os testes comprovam
os controles e o caminho do código, não equivalência auditiva com o WAV aprovado
nem a versão atualmente residente no serviço inacessível.

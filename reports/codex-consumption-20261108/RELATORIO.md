# Auditoria de consumo Codex — AutoShorts 3D — 08/11/2026

Escopo: fluxo original_cycle → criar → geração/reparo → validações locais → entrega/agendamento. Leitura de código e registros reais. Sem novas chamadas criativas disparadas por esta auditoria; o ciclo de produção anteriormente autorizado continuou rodando.

## Onde há chamada ao Codex

| Etapa | Chamada Codex? | Condição / responsável |
|---|---|---|
| Escolha de tema/histórico | não | Gemini já integrado, em API/orçamento separados |
| Roteiro, inventário, ficha por plano, cena Three.js completa, título, descrição, tags e texto da capa | sim, 1 | creative_episode.run → run_codex; Sol 6.1 high no ciclo atual |
| Checagem JavaScript | não | node --check |
| Reparo da sintaxe | sim, condicional | scene_codex_repair.repair_gate; erro elegível e orçamento de tentativas disponível |
| Revisão visual nativa, auditoria espacial, câmera, atuação e determinismo | não | navegador Three.js + validadores locais |
| Reparo visual antes da narração | sim, condicional | mesmo reparador, não um modelo avaliador separado |
| Chatterbox, cache, normalização de texto, timeline | não | serviço local CPU |
| QA da voz, confirmação, reexecução de frases | não | Whisper small/medium locais + comparação de conteúdo; até 3 reparos de áudio, sem Codex |
| Revisão visual com timeline final | não para avaliar; sim se precisar reparar | compartilha o mesmo orçamento de 2 reparos de cena |
| Render, música, efeitos, legendas e capa | não | Three.js/FFmpeg/kit; capa renderizada, sem imagegen neste fluxo |
| QA MP4/mix/hash/manifesto | não | Python/FFmpeg/Whisper/checksums |
| Transferência, fila, scheduler e upload | não | SSH/YouTube e serviços existentes |

**Limite atual: uma autoria e no máximo dois pedidos de reparo por episódio**, compartilhados entre sintaxe, visual_review e visual_review_final. Não são dois em cada etapa. Chamadas incertas bloqueiam repetição automática. Uma nova revisão/novo episódio pode ter novo orçamento; o custo de tentativas anteriores não desaparece.

Existem ainda os adaptadores script_writer/script_runner para o caminho editorial antigo. Podem chamar Codex quando habilitados, mas não são uma segunda autoria oculta no ciclo dos 19 canais. Runtime central consultado: enabled=true, allow_gemini=false, allow_codex=false nesse caminho antigo.

As conversas interativas de desenvolvimento/status no Codex têm consumo próprio e não aparecem nos usage.json dos episódios. Tempo de espera/render não é um medidor de tokens.

## Evidência de episódios publicados

Os quatro casos abaixo foram confirmados como publicados na auditoria central anterior e têm MP4 local. São anteriores às últimas mudanças visuais, portanto não provam o custo futuro do novo padrão.

| Caso | Entrada | Cache (parte da entrada) | Saída | Chamadas medidas | Total entrada + saída |
|---|---:|---:|---:|---:|---:|
| Contadora de cédulas | 49,807 | 0 | 24,804 | 1 | 74,611 |
| Borrifador | 50,647 | 0 | 26,201 | 1 | 76,848 |
| Binóculo | 51,354 | 51,200 | 21,290 | 1 | 72,644 |
| Turbina Francis | 52,685 | 52,480 | 25,726 | 1 | 78,411 |

Média: 75,628.5; mediana: 75,729.5 tokens/episódio. Nenhum desses quatro precisou de reparo Codex registrado.

## Tentativa atual: impressão térmica — Grana Clara

| Chamada | Entrada | Cache incluído | Saída | Raciocínio incluído na saída | Total |
|---|---:|---:|---:|---:|---:|
| authoring | 59,208 | 0 | 37,779 | 22,560 | 96,987 |
| repair-1 | 61,313 | 30,208 | 1,450 | 984 | 62,763 |
| repair-2 | 69,147 | 34,432 | 8,758 | 6,245 | 77,905 |

**Total: 237.655 tokens; 3 chamadas; episódio FAILED em visual_review, sem MP4 final.** Os reparos somam 140.668 tokens (59,2% do total). Não contabilizar essa tentativa como vídeo entregue. A autoria foi concluída; isso não significa que o código passou na revisão.

Autoria: 59.208 de entrada, 37.779 de saída. Dos tokens de saída, 22.560 foram marcados como raciocínio; já estão incluídos nos 37.779. A resposta tem 23.095 bytes de cena.js e 16.855 bytes de scene_plan: a tarefa é muito maior que escrever a fala de cerca de 170 palavras.

Reparo 1 (62.763 tokens): remover targetMode direction de quatro gestos que não aceitam esse modo. A descrição do próprio reparador confirma a correção de contrato. Reparo aplicado, porém revisão seguinte ainda falhou.

Reparo 2 (77.905 tokens): resposta continha 15 patches; patch_source aceita 1..8 e rejeitou a proposta antes de aplicar. SCHEMA do reparador define array, mas não minItems/maxItems. Essa divergência entre schema e aplicador desperdiçou uma chamada inteira.

Outro caso recente, NFC: 75.550 na autoria +85.559 +111.193 nos reparos =272.302 tokens, também sem vídeo concluído. Houve ainda um episódio de diferencial com 373.607 tokens e MP4, mas falha posterior em QA de fala/mix: arquivo existente não equivale a produção aprovada.

## Como interpretar tokens, créditos e limite

Usar total=input_tokens+output_tokens. Cache é subconjunto da entrada; raciocínio é subconjunto da saída, não somar novamente. Falhas sem usage retornado são consumo desconhecido, não zero. Os totais deste relatório são os contadores gravados pelo CLI, não uma fatura completa da conta.

A documentação oficial OpenAI informa que o uso da assinatura depende de modelo, contexto, raciocínio e cache. Não há conversão confiável destes totais para porcentagem da janela de cinco horas. A hipótese antiga de uma cota fixa de 1,5 milhão de tokens por janela não serve como base de planejamento.

Referências oficiais consultadas: [limites e créditos](https://learn.chatgpt.com/docs/pricing), [contadores de raciocínio](https://developers.openai.com/api/docs/guides/reasoning), [cache](https://developers.openai.com/api/docs/guides/prompt-caching).

Somente como equivalência para créditos adicionais em velocidade Standard, a tabela consultada traz Sol 6.1: 50 créditos/M entrada nova, 2,5/M cache e 250/M saída. Fórmula: (input-cached)*50/1e6 +cached*2.5/1e6 +output*250/1e6. Isso não converte a franquia inclusa nem afirma qual tarifa/velocidade efetivamente se aplicou à conta.

- Impressão térmica: equivalência estimada de 18.41 créditos adicionais Standard, sujeita às condições acima.
- NFC: equivalência estimada de 12.77 créditos adicionais Standard, sujeita às condições acima.

## Estimativa operacional

- Uma produção que passa na primeira autoria: referência atual de 75–100 mil tokens Codex; amostra publicada anterior, 72,6–78,4 mil.
- Com dois reparos semelhantes aos recentes: aproximadamente 200–300 mil; já há caso acima de 370 mil. Não é teto de tokens.
- Para 19 vídeos: projeção aritmética de 1,4–1,9 milhão/dia com uma autoria, ou aproximadamente 4,5–5,2 milhões/dia no perfil das duas tentativas recentes. Falhas sem entrega aumentam o consumo por vídeo efetivamente publicado.
- Tema Gemini: registros reais consultados de 4.011, 4.979 e 4.048 tokens totais por pauta, separados do Codex.

## Melhorias priorizadas — propostas, ainda sem alteração do pipeline

1. **Unificar contratos e validar barato antes do modelo.** Declarar 1..8 patches também no schema; documentar targetMode direction exclusivo de apontar, com exemplos válidos de explicar/curiosidade sem esse campo. Fazer preflight de capacidades/tempo/sobreposição/objetos antes de gastar uma chamada de reparo. Manter runtime estrito para contato físico. Preferir especificação estruturada e compilação determinística a substituições textuais globais.

2. **Corrigir a decisão de avaliação.** O revisor nativo amostra quatro instantes e exige pose acima de 0,3; o auditor novo já mede articulações em 15 instantes e permite pausas nos planos sem personagem obrigatório. Hoje falhas nativas de personagem impedem chegar à auditoria densa e também impedem classificar as heurísticas de câmera, porque candidate exige que TODOS os erros sejam de câmera. Há forte risco de falsos positivos e conflitos com a direção aprovada; medir por amostras e classificar cada problema com evidência. Não declarar todos os erros falsos nem simplesmente desativar a revisão.

3. **Separar severidade.** Bloquear crash, ausência de peça obrigatória, penetração comprovada, áudio truncado, texto alterado e checksum errado. Movimento/câmera intencional deve ser avaliado pelo plano e geometria reais; pequenas questões editoriais podem virar ressalva explícita. Não usar um LLM para julgar algo já mensurável pelo renderer.

4. **Regras locais antes do reparador.** Aplicar somente correções conhecidas, limitadas e verificáveis; testar novamente e preservar diff/rollback. A memória existente já tem cinco lições, usa apenas reparos validados e exige correspondência literal única, o que limita reaproveitamento entre cenas distintas. Ampliar para classes de erro/contratos versionados sem aprender propostas rejeitadas.

5. **Enxugar contexto e eliminar instruções conflitantes.** Hoje seis arquivos de base têm 112.178 bytes brutos antes dos controles/perfil. O manual COMO-FAZER tem 42.811 bytes, índice 26.461 e um exemplo de cena 23.332. Selecionar contratos relevantes ao mecanismo e um exemplo atual mínimo; remover instrução antiga de câmera diferente em cada frase quando a direção aprovada pede continuidade. Teto de 200.000 bytes é proteção, não objetivo de preenchimento nem 200.000 tokens.

6. **Reusar recursos também na saída.** Criar peças complexas uma vez, manter contratos no catálogo e pedir por episódio um plano curto de montagem/ações/câmera compilado pelo motor. Hoje o modelo escreve geometria e bastante código novo em toda autoria. Esse compositor é uma mudança de arquitetura compartilhada que vale planejar com modelo forte; a expansão repetitiva de presets/pacotes pode ser delegada em lotes pelo usuário.

7. **Reparo focado e esforço ajustável.** Enviar funções/planos envolvidos + dependências mínimas, não cena inteira, dez fragmentos e diagnósticos parcialmente duplicados por padrão. Testar Sol medium ou outro backend já autorizado em correções mecânicas, com os mesmos validadores; manter high para novidade geométrica relevante. Nenhum downgrade aplicado nesta análise, nenhuma economia prometida antes de A/B.

8. **Cache e orçamento.** Separar instruções estáveis do tema/dados voláteis; cache depende de correspondência e pontos elegíveis, e o CLI atual não expõe aqui um controle de breakpoints implementado. Medir cached_input_tokens em vez de presumir cache. Definir orçamento agregado por episódio; output_limit atual é checagem de bytes depois da resposta, não teto preventivo de tokens.

9. **Corrigir telemetria.** producao-metricas.json fixa model_calls=1 e inclui só model-usage.json; isso omite reparos e nem chega a ser produzido em muitas falhas. Agregar autoria +todos os reparos +chamadas incertas, inclusive tentativas sem entrega. Separar tokens novos/cache/raciocínio, uso Gemini, tempo de CPU/render e sucesso/publicação.

10. **Cota e retomada.** Ler os eventos do CLI e distinguir quota de erro de modelo/configuração; não continuar três chamadas iguais quando a cota já foi negada. Conservar checkpoints e reconciliar chamadas incertas em vez de apagar authoring_started ou tentar de novo às cegas.

11. **Tempo de máquina é outro orçamento.** Produção materializa 60fps, enquanto a prévia aprovada usa 30fps. Um A/B 30/60 pode reduzir quadros pela metade e medir legibilidade/suavidade; não economiza tokens diretamente. Preservar cache TTS e Whisper (já existentes), fazer ASR secundário só nas divergências e não refazer áudio por mudança visual.

## Sequência recomendada

Primeiro 1 e 2 (contratos + avaliação); depois 4 e 9 (regras/memória + medição completa); depois 5 e 7 (contexto e esforço); por fim 6 (compositor reutilizável). Medir três produções equivalentes por etapa com o mesmo padrão visual, sem gastar novos testes completos apenas para ajustar contratos simples. Não trocar a voz ou remover gates para mascarar custos.

## Reproduzir a auditoria sem consumir modelo

Ferramenta criada nesta análise: tools/auditar_tokens_3d.py. Ela só lê arquivos locais e opcionalmente escreve o relatório solicitado. Não chama Gemini/Codex/TTS, não renderiza e não altera jobs. Campos unmeasured_calls significam chamadas sem contador observado, nunca uso zero.

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python /home/lpao/Documents/ChatGPT/Autoshorts/tools/auditar_tokens_3d.py --episode original-70aca390ae3abe2a1813ebe3
```

A ferramenta foi executada contra os dois episódios com três chamadas e os totais foram conferidos por soma independente dos registros individuais (237.655 e 272.302). Não houve chamada de modelo para validar essa ferramenta.

Arquivos de evidência: usage-all.json (21 episódios com contadores na captura), usage-selected.json e os caminhos por chamada registrados nos próprios JSON. Chamadas em andamento no ciclo podem surgir depois da captura; não tratá-la como inventário futuro de toda a conta.

## Fontes locais principais

- src/autoshorts/creative_episode.py: contexto, autoria, etapas e métricas.
- src/autoshorts/scene_codex_repair.py: schema, dois reparos globais e limitação de patches.
- src/autoshorts/codex_script_provider.py: CLI ChatGPT, uso reportado e falhas.
- src/autoshorts/visual_repair.py e camera_editing.py: auditoria local e classificação editorial.
- src/autoshorts/repair_memory.py: promoção/reuso de reparos aprovados.
- src/autoshorts/creative_speech.py, speech_qa.py, speech_confirmation.py: reparos/ASR locais.
- src/autoshorts/script_writer.py e script_runner.py: caminho alternativo antigo, geração desabilitada no runtime central consultado.

# Planejador editorial Gemini — etapa 2

Implementado em `src/autoshorts/topic_planner.py`, com testes em `tests/test_topic_planner.py`. Reutiliza `gemini_calls` (SDK oficial, timeout, logs) e `analysis_cost` (tabela local e limite mensal). Não modifica os prompts de análise de cortes.

## Contexto e resultado

Usa o nome/título do canal, descrição editorial, público, idioma, duração e receitas de `production_profile`. Consulta publicações **registradas na mesma base AutoShorts**, inclusive as em revisão, e temas já planejados. Não sincroniza neste módulo vídeos publicados diretamente no YouTube; isso exige um conector de histórico antes de operar em canais com conteúdo externo à base.

Envia os 200 registros mais recentes de cada histórico para limitar contexto; o detector local consulta o histórico completo antes de aceitar o resultado. A comparação é por normalização e similaridade textual, além da instrução de diversidade ao Gemini; não garante identificação de todas as paráfrases semânticas.

A resposta estruturada tem feasible, topic, title, angle, reason e recipe. Receita deve existir tanto no perfil do canal quanto no catálogo de capacidades local. O único template atual é engrenagens-14; ele não permite prometer cenas de planetárias ou mecanismos novos. Seu adaptador de roteiro ainda não está implementado e isso está explícito no contexto. O resultado válido é **AWAITING_SCRIPT**, não um job renderizável.

Tabela aditiva `editorial_topic_plans` na base indicada em `--state-db`, sem alterar user_version ou publicações. Registra ID, canal, contexto/hash, modelo, estados, uso e estimativa de gasto. `plan_id` é globalmente único e não pode ser reutilizado em outro canal.

Estados: REQUESTING, AWAITING_SCRIPT, NO_VIABLE_TOPIC, REJECTED_DUPLICATE, NEEDS_RECONCILIATION. Repetir um ID retorna seu registro, sem nova chamada. Outro pedido simultâneo do mesmo canal é bloqueado enquanto REQUESTING. Contexto é revalidado dentro da transação de reserva.

## Orçamento e recuperação

Antes da chamada, reserva uma estimativa conservadora de entrada (bytes UTF-8 mais margem de schema/protocolo) e teto de saída de 2.048 tokens. Bloqueia modelos sem preço local, orçamento por vídeo insuficiente, limite diário do canal ou limite mensal global. O cálculo mensal inclui os gastos Gemini existentes em ai_usage, além das reservas do planejador. O mês segue UTC, como o contador anterior; o dia segue timezone do canal.

Reservas permanecem contabilizadas conservadoramente mesmo após sucesso; o uso informado pela API é salvo separadamente. Resposta inválida também registra gasto. Timeout/erro de comunicação não tem retentativa automática: pode haver cobrança mesmo sem resposta. Reconciliar manualmente registros REQUESTING abandonados ou NEEDS_RECONCILIATION antes de decidir uma nova chamada. Não excluir registros para contornar orçamento.

O limite mensal dos pipelines de cortes existentes não passa a reservar recursos nesta mudança. Não há uma garantia de teto conjunto sob concorrência com esses serviços; unificar reservas de todos os consumidores é trabalho futuro. Modelo gemini-3.8-flash confirmado pelo endpoint de metadados e documentação oficial em 04/11/2026. Preços locais de US$ 0,75/M entrada e US$ 3,75/M saída conferidos em https://aistudio.google.com/docs/pricing#gemini-3.8-flash, vigentes até 31/12/2026; atualizar antes do vencimento. Estimativa local não substitui faturamento do provedor.

## Uso

Na raiz do projeto:

```sh
.venv/bin/python -m autoshorts.topic_planner \
  --config config/automation.local.json \
  --state-db data/autoshorts.db \
  --channel 80ccd65e-05e3-5b4d-b9af-52978a32d1d8 preview
```

`preview` monta contexto sem chamada paga. Substitua por `list` para consultar o histórico. Para chamar Gemini, use `--plan-id tema-engenharia-001 plan`, com GEMINI_API_KEY no ambiente e orçamento positivo previamente definido pelo operador. Modelo por `--model` ou AUTOSHORTS_GEMINI_TOPIC_MODEL, com fallback à configuração Gemini existente. Credencial não é persistida nem exibida.

Comando manual de planejamento é independente de `production_profile.enabled`: não habilita automação, agenda, render ou upload. Nenhum serviço central é instalado/reiniciado nesta entrega. Execute apontando à base autoritativa quando for integrado no servidor; não usar bases diferentes para dois planejadores do mesmo canal.

## Validação desta entrega

69 testes aprovados (planejador e regressões de configuração, arquitetura de canais, despacho e entrega); Ruff aprovado. Cliente Gemini simulado nos testes. Preview real local leu o perfil Engenharia em 3D e duas publicações cadastradas. Teste real da proteção de orçamento zero bloqueou antes da API, sem criar plano. GEMINI_API_KEY presente no ambiente; nenhum valor foi exibido. Após autorização explícita de até US$ 0,02 para uma única chamada, foi executado o teste real abaixo.

### Primeiro teste real autorizado

- Plano `p04-gemini-real-001`, estado AWAITING_SCRIPT, modelo gemini-3.8-flash com thinking low.
- Tema: relação de transmissão e troca de torque por velocidade em engrenagens.
- Título: “Por que engrenagens trocam velocidade por força? | Engenharia em 3D”.
- Tempo 3,92s; 406 tokens de entrada, 560 totais; custo estimado **US$ 0,000882**.
- Reserva conservadora US$ 0,01213575; teto autorizado US$ 0,02, sem alterar permanentemente o orçamento zero do canal.
- Repetição idempotente retornou o mesmo registro, sem segunda chamada.
- Evidência: `/home/lpao/Documents/ChatGPT/autoshorts/p04/evidence/gemini-real.json`.

O tema é uma abordagem mais específica do mesmo mecanismo do piloto. A justificativa do modelo não substitui revisão editorial de possível repetição conceitual. Nenhum roteiro, render ou upload foi iniciado.

Próximos passos: revisar o tema; definir orçamento recorrente se desejado; sincronizar histórico YouTube se necessário; integrar ao roteirista. Não há daemon editorial nem geração de roteiro nesta etapa.

# Roteirista — estrutura base, etapa 3

## Entrega

- `script_contract.py`: contrato JSON versão 1 com título, descrição, tags, texto de capa e 14 legendas/narrações associadas às cenas registradas. Não aceita código JS, comandos, caminhos ou cenas arbitrárias.
- `script_writer.py`: preparação do pedido a partir de um tema AWAITING_SCRIPT, snapshot compacto, persistência, claim atômico, validação, retomada sem repetir geração concluída e exportação com SHA256.
- `codex_script_provider.py`: adaptador não interativo Codex CLI; autenticação ChatGPT obrigatória, sem fallback API. Diretório temporário isolado, configuração pessoal desconsiderada, sandbox read-only, prompt em stdin, JSON schema, timeout e encerramento do grupo próprio. Não carrega repositório/histórico do chat no prompt.
- `docs/script-response-v1.schema.json`: formato de resposta para consumidores e fixtures.

Interface Codex conferida no CLI instalado e na [documentação oficial OpenAI](https://learn.chatgpt.com/docs/non-interactive-mode). `codex login status` confirmou autenticação ChatGPT, sem expor credenciais. Não foi executado um segundo agente/modelo real nesta etapa; adaptador validado por executável simulado.

## Contratos e estados

O contrato das cenas usa a sequência existente: gancho, dentes, motor, contato, mudanca, igual, reducao, torque, conceito, carga, inversao, aplicacoes, conclusao e seguir. Ações e etiquetas existentes restringem o texto; alterações geométricas ou cenas inéditas não são aceitas. Apenas pt-BR e engrenagens-14 estão registrados nesta base.

Tabela aditiva `editorial_scripts` na mesma base do planejador, sem migração da versão operacional. IDs de script e vínculo ao plano são únicos. Estados: PREPARED → RUNNING → READY_FOR_PRODUCTION. Falhas de chamada/validação após execução levam a NEEDS_RECONCILIATION, sem nova chamada automática. Finalização marca o tema SCRIPT_READY. Importação manual só finaliza PREPARED; não contorna um RUNNING abandonado.

O pacote exportado contém `script.json` e `manifest.json`. Mantém legenda original e versão de fala com “torque” → “tórque”; inclui voz, plano, canal e destino YouTube. Duração é alvo, não duração final garantida: deve ser medida após TTS para sincronizar vídeo e legenda.

READY_FOR_PRODUCTION aqui significa que o roteiro passou pelo contrato textual. **Ainda não é um job P0.3 renderizável**: o pacote indica `worker_adapter_ready=false`. O próximo estágio deve consumir o pacote, adaptar a cena com segurança, gerar voz/timeline e submeter o job. O worker anterior continua preservado.

## Consumo

Nenhuma chamada Gemini nova ou API OpenAI adicional. O exemplo foi composto no chat atual e importado; isso não significa que o trabalho deste chat seja isento do limite do assistente.

Execução automática exige `generate --allow-codex --model MODELO_CONFIGURADO`, limites positivos de tokens no perfil e timeout 10..600s. Não altera login nem aceita OPENAI_API_KEY/GEMINI_API_KEY no ambiente do filho. Sem modelo implícito ou retentativas automáticas. A modalidade confirmada é login ChatGPT; não há conversão de porcentagem do limite de cinco horas em tokens ou dólares.

A entrada é limitada conservadoramente antes de executar. Uso retornado pelo CLI é registrado, somando eventos turn.completed. O limite de saída do perfil é **checado após a chamada**, e não um teto de faturamento imposto pelo CLI. Excesso impede entrega, mas não desfaz consumo já ocorrido. Custos USD e limites diário/mensal de assinatura não são inferidos. Antes de habilitar operação contínua, ainda é necessário definir política de invocações e limites reais suportados pela modalidade escolhida. O orçamento de tokens do canal permanece zero, bloqueando geração automática por padrão.

## Operação

Na raiz do projeto, use os argumentos comuns:

```sh
.venv/bin/python -m autoshorts.script_writer \
  --config config/automation.local.json --state-db data/autoshorts.db \
  --channel 80ccd65e-05e3-5b4d-b9af-52978a32d1d8 \
  --script-id p05-engrenagens-001 status
```

Comandos:

- `prepare --plan-id ID`: salva pedido sem consumo.
- `prompt`: mostra somente o contexto necessário ao roteirista.
- `generate --model MODELO --allow-codex`: execução automática, sob guardas acima.
- `import --input ARQUIVO`: valida roteiro já disponível, sem chamada extra.
- `export --output DIRETORIO`: exportação atômica e idempotente; conteúdo diferente nunca é sobrescrito.

## Teste real de dados e testes automatizados

Tema real `p04-gemini-real-001` processado localmente. Roteiro `p05-engrenagens-001` composto neste chat, com 14 cenas e 222 palavras, validado/importado e exportado. Pacote em `/home/lpao/Documents/ChatGPT/autoshorts/p05/entrega/`. O tempo de fala só será conhecido após síntese; o envelope de palavras é uma triagem ampla.

85 testes aprovados no conjunto de roteiro, planejador, configuração, arquitetura, despacho e entrega. Testes cobrem resposta inválida, ordem de cenas, código inesperado, orçamento zero, geração idempotente, uso registrado em falhas, excesso observado, timeout de processo próprio, autenticação API recusada e checksums/exportação imutável. Ruff aprovado. Evidências em `/home/lpao/Documents/ChatGPT/autoshorts/p05/evidence/`.

Nenhum deploy/reinício no servidor, render, síntese, agendamento ou upload nesta etapa. Próximo passo: adaptar o worker ao pacote de roteiro e validar uma produção nova até revisão.

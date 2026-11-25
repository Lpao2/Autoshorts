# Orquestrador editorial 3D — estrutura central

O ciclo fica no servidor AutoShorts e termina em READY_FOR_REVIEW. Não aprova, agenda ou publica vídeos. Os serviços de cortes existentes não são substituídos.

## Fluxo e persistência

`editorial_cycle.py` encadeia THEME_PENDING → SCRIPT_PENDING → PRODUCTION_PENDING → PRODUCING → READY_FOR_REVIEW. Chama o planejador Gemini existente, prepara o pedido compacto de roteiro, chama o runner remoto, valida o pacote, enfileira na fila 3D existente e acompanha o ID da publicação.

As tabelas aditivas editorial_cycles e editorial_cycle_events guardam IDs estáveis de ciclo, tema, roteiro, job e publicação. A versão operacional SQLite permanece 31. Locks e unicidade no banco impedem dois ciclos simultâneos do mesmo canal. Cada execução do timer avança no máximo um estágio por canal, sem uma chamada contínua ao assistente deste chat.

A frequência vem de production_profile.videos_per_week e timezone de posting_policy. A semana é dividida em intervalos; não há geração em lote para compensar semanas perdidas. Ciclos falhos contam para o limite semanal, evitando novas chamadas repetidas ao encontrar um problema. Um ciclo NEEDS_RECONCILIATION segura novas produções do canal. O limite de backlog também impede acumular vídeos em revisão/aprovação/agendamento.

Pausar a geração não impede acompanhar um job já PRODUCING. Produção de outros canais continua isolada de falhas de configuração/chamadas de um canal.

## Roteirista remoto

`script_runner.py` recebe pedidos JSON privados via SSH e usa o adaptador Codex CLI do principal, autenticado com ChatGPT. Nenhuma credencial Codex foi copiada para o servidor. Reutiliza alias `principal`, chave id_ed25519_self e verificação estrita de host existentes.

Cada request_id possui journal e hash de entrada. Resultado DONE pode ser reutilizado mesmo se a geração estiver depois desabilitada. Pedido com ID igual e conteúdo diferente é recusado. RUNNING/NEEDS_RECONCILIATION nunca disparam outra chamada automaticamente. A consulta status não chama modelo. Se a conexão cair durante uma chamada, o ciclo para e precisa de reconciliação; não há promessa de recuperar automaticamente um resultado remoto perdido em todos os cenários.

O runner deve estar habilitado, ter um modelo na allowlist e aceitar o tamanho/timeout solicitados. O orçamento central e os limites do perfil são verificados antes da chamada. O limite de saída do CLI continua sendo observado após uso; não equivale a um teto rígido do limite de cinco horas da assinatura.

## Instalação real

Servidor:

- `/srv/autoshorts/config/editorial.3d.json`: runtime e destino SSH do roteirista.
- `/srv/autoshorts/config/automation.local.json`: perfil Engenharia em 3D incorporado; demais campos preservados.
- `autoshorts-editorial-3d.service`: oneshot independente, timeout 900s.
- `autoshorts-editorial-3d.timer`: habilitado e ativo, aproximadamente um minuto entre execuções.
- Arquivo de ambiente opcional `/srv/autoshorts/config/editorial.env` para credenciais já autorizadas; não foi criado com chaves nesta etapa.

Principal:

- `/home/lpao/.config/autoshorts/script-runner.json`: configuração privada, geração desabilitada e allowlist vazia.
- `/home/lpao/.local/state/autoshorts-script-runner`: journals por pedido.
- Timer de entrega de roteiros da etapa anterior permanece ativo e idempotente.

O runtime central está ativo para acompanhamento, mas allow_gemini=false e allow_codex=false. O perfil de produção do canal está desabilitado, orçamentos em zero e modelo Codex ainda não foi escolhido. Não houve chamada paga ou geração de vídeo nova nesta entrega. A autorização anterior de US$0,02 foi para uma única chamada, já realizada na etapa anterior; não foi convertida em autorização recorrente.

Antes de ativar produção recorrente: definir orçamento/modelo e limites de tokens, disponibilizar a chave Gemini pelo meio seguro, habilitar perfil/runtime/runner e tratar o backlog existente (três vídeos em revisão, limite configurado de um). OAuth não é exigido para produzir até revisão; continua exigido para a futura publicação.

## Operação

```sh
/srv/projects/autoshorts/.venv/bin/python -m autoshorts.editorial_cycle \
  --state-db /srv/autoshorts/data/autoshorts.db \
  --config /srv/autoshorts/config/automation.local.json \
  --runtime /srv/autoshorts/config/editorial.3d.json status
```

Troque status por run-once para avançar um ciclo. `adopt --script-id ID` incorpora um roteiro/job já existente, validando seu vínculo, sem reenfileirar ou renderizar. IDs e perfis são persistentes; iniciar outra execução não reinicia fases concluídas.

## Testes e resultado comprovado

152 testes aprovados em 4,91s, incluindo regressões do orquestrador antigo de cortes. Ruff aprovado. Fluxo completo com clientes simulados de Gemini e roteirista: seleção → roteiro validado → fila → revisão, com uma chamada por estágio. Testes também cobrem reinício, backlog, frequência semanal, orçamento zero, chamadas incertas e journals idempotentes do runner.

No servidor real, o ciclo adotado do tema p04-gemini-real-001 e roteiro p05-engrenagens-001 acompanhou o job existente até a publicação #353 READY_FOR_REVIEW. Repetir execução não criou ciclos, jobs ou publicações adicionais. A consulta SSH servidor → runner principal foi executada de verdade e retornou NOT_FOUND para um ID de teste, sem chamar Codex.

Foram preservados os campos auditados das publicações antigas, os demais campos da configuração, schema 31 e PIDs dos serviços de cortes 1488004/2455191. Backup prévio consistente em `/srv/autoshorts/data/backups/p07-editorial-cycle/`. Nenhum upload, publicação antiga alterada ou endpoint de rede criado.

Ainda não foi realizado um ciclo novo completo com Gemini e Codex reais acionados por esse timer. Isso requer a configuração de consumo acima, e não deve ser confundido com os testes simulados ou a adoção do #353.

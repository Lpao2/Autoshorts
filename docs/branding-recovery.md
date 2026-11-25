# Recuperação do branding — 05/11/2026

## Diagnóstico e evidências

A verificação antiga passava pela preparação incondicional do pacote e por SCP dos quatro arquivos antes de consultar o Studio. O wrapper remoto também exigia o diretório temporário para verificar. Isso explica precisamente a retransmissão indevida. O stderr histórico não foi guardado: a causa exata do exit 1 original do transporte não pode ser reconstruída. Dois testes SCP em um diretório novo preservado tiveram exit 0, hashes corretos e stderr vazio, inclusive na sobrescrita do arquivo de teste. Não há evidência de corrupção ou falta de permissão nos arquivos auditados.

Lente Aberta usava uma única leitura imediata com comparação textual estrita. A leitura real atual confirmou descrição exata e banner esperado; não foi necessário repetir upload. Sem o corpo da resposta original, não é possível distinguir atraso de leitura, conclusão tardia da escrita e diferenças transitórias de formatação naquele momento.

## Implementação

Arquivos: src/autoshorts/branding_rollout.py, src/autoshorts/branding_rollout_remote.py, src/autoshorts/youtube_branding.py e tests/test_branding_recovery.py, no repositório /home/lpao/Documents/ChatGPT/Autoshorts.

- Verificação/reconciliação não transfere assets nem escreve no YouTube.
- Inspeção por SHA256 antes de transferir; arquivos iguais são reutilizados. Transferência para nome temporário exclusivo, validação após SCP, promoção atômica. Canonical divergente bloqueia a operação; históricos e parciais são preservados.
- stdout, stderr, exit status e hashes registrados em diagnostics com sanitização de segredos. Exit não zero só é recuperável na transferência se o arquivo recém-transferido tiver SHA256 esperado.
- Até quatro leituras de validação, intervalos 1/2/4 segundos; normalização conservadora de Unicode e espaços finais. Conteúdo divergente não é aceito. Resultado incerto permanece NEEDS_RECONCILIATION.
- Retomada consulta o estado real antes de escrever; URL de banner conhecido é preservada. Upload incerto sem URL bloqueia repetição automática.
- Recibos anteriores arquivados por hash. COMPLETE exige API, configuração interna, nome, foto e canal pausado/desativado.
- RPC valida versão e hashes dos módulos efetivamente importados no servidor.

## Estado real confirmado

| Canal | YouTube ID | Estado | Pendência |
|---|---|---|---|
| Grana Clara | UCnPVVz0pFpN0qSJc7mSrr5Q | COMPLETE | Nenhuma |
| Eureca Rápida | UCwIclRNC6kcv6_fgi5OKn_Q | WAITING_STUDIO | Foto de perfil no Studio |
| Lente Aberta | UC7YrH40Ty-POs_ld6_yPNNA | API_VERIFIED | Retomar configuração interna; nome e foto no Studio |
| Outros 16 | IDs preservados em proximos-18.json | NOT_STARTED | Aplicação futura explicitamente autorizada |

Nome atual de Lente Aberta: Olho no Olho. Handles não foram alterados. Após aplicação dos restantes, revisar nome e foto individualmente; não presumir que estejam concluídos. Nenhum canal reserva é destino permitido pelo comando.

A primeira reconciliação em lote recebeu exit SSH 255 após uma resposta JSON completa de Lente, sem stderr. O cliente registrou falha conservadoramente. A repetição somente leitura concluiu os 18: 1 WAITING_STUDIO, 1 API_VERIFIED e 16 NOT_STARTED. Evidências nas duas saídas batch-readonly*.jsonl e nos diagnostics locais.

## Testes e preservação

Primeira suíte: 94 testes aprovados em 33,82 segundos. Nova execução após ajuste da sanitização: 102 testes, exit 0 (log sem sumário por configuração de quiet). Ruff aprovado. Escritas na API exclusivamente simuladas nos testes: leitura atrasada, conteúdo errado/incerto, recuperação sem segundo upload, hashes iguais/divergentes, SCP com erro após cópia, parciais, preservação de recibos, proteção de IDs/reservas e critérios de COMPLETE.

Configuração de produção e conteúdo das cinco tabelas no escopo dos 19 canais permaneceram iguais: channel_bindings, channel_brand_kits, publication_jobs, publications e scheduler_channel_settings. SHA256 dos perfis editoriais, registro de workers e arquivo dos 18 destinos também permaneceu igual. Evidência: preservation-result.json, operational-before/after.json e local-protected-before.json. Reservas não foram selecionadas. Sem reinício de serviços, push, upload de vídeo, ativação ou mudança pública neste trabalho.

## Instalação

Versão 2026-11-05-r2. Os dois módulos remotos foram instalados com backup e hashes conferidos; caminhos, SHA256 e backup constam em installation.json. O controlador local é executado pelo comando local e enviado por SSH; não depende de serviço novo.

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -c 'import autoshorts.branding_rollout_remote as r; print(r.RECOVERY_VERSION, r.__file__)'
ssh servidor '/srv/projects/autoshorts/.venv/bin/python -c "import autoshorts.branding_rollout_remote as r; print(r.RECOVERY_VERSION, r.__file__)"'
sha256sum /home/lpao/Documents/ChatGPT/Autoshorts/src/autoshorts/{branding_rollout_remote,youtube_branding}.py
ssh servidor 'sha256sum /srv/projects/autoshorts/src/autoshorts/{branding_rollout_remote,youtube_branding}.py'
```

## Procedimento de recuperação

Estes comandos de leitura já podem ser repetidos, sem SCP ou escrita pública:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish branding-rollout --channel UCwIclRNC6kcv6_fgi5OKn_Q --reconcile
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish branding-rollout --channel UC7YrH40Ty-POs_ld6_yPNNA --reconcile
```

Eureca: aplicar foto manualmente no Studio e usar --verify-studio no mesmo ID. Lente: a futura aplicação explícita consulta novamente a API e, se continuar correspondente, retoma somente a configuração interna sem upload de banner; depois corrigir nome/foto manualmente e verificar. Se surgir divergência real ou resultado incerto, examinar o recibo e diagnostics, sem apagar diretórios ou reiniciar jobs.

Comando futuro de retomada dos 18 — preparado, NÃO executado nesta tarefa; altera branding público dos canais ainda pendentes:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish branding-rollout \
  --channels-file /home/lpao/Documents/ChatGPT/Autoshorts/branding/maquina-preguica-3d/entrega-manual-19/proximos-18.json \
  --confirm-branding
```

Verificação final somente leitura após os passos manuais:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish branding-rollout \
  --channels-file /home/lpao/Documents/ChatGPT/Autoshorts/branding/maquina-preguica-3d/entrega-manual-19/proximos-18.json \
  --verify-studio
```

Exit 0 de leitura não significa que todos estejam COMPLETE: revisar os estados e next_safe_action. Ausência de pacote canônico retorna NOT_STARTED sem promover staging nem transferir. Fotos e nomes dependem de operação supervisionada no Studio; não há bypass de autenticação.

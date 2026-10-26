# Operação

```bash
.venv/bin/pip install -e '.[dev,multiplatform]'
.venv/bin/autoshorts-gui
# Sem reinstalar entrypoints, equivalente:
.venv/bin/python -m autoshorts.multiplatform.cli --help
```

Faça preview da migração antes de aplicar. O servidor e seus serviços não são
alterados por instalar o código. As tabelas da extensão só surgem com migração
explícita. Os READMEs e documentação técnica antigos continuam válidos para YouTube.

## Primeiro vídeo manual

Na GUI: selecionar marca → registrar mestre existente → preparar destino →
dry-run → revisar metadata/declarações → exportar manualmente. O pacote contém
o mesmo MP4, SHA-256, caption, identificação da marca e checklist. Envie no site
oficial e registre ID/URL em **Confirmar manual**. Exportar não marca PUBLISHED.

## Primeiro Reel oficial

Configure app e conta Meta conforme ACCOUNT_ONBOARDING. Aprove somente fase 1,
ative a conta, verifique o perfil e confira mídia/direitos/música/branding.
Não presuma que o MP4 atual é compatível: AAC 192 kbps é bloqueado pelo perfil
Instagram conservador; nenhuma recodificação é feita automaticamente.

Escolha uma URL HTTPS que entregue os mesmos bytes. A origem opcional abaixo
escuta apenas localhost; configure separadamente um proxy HTTPS externo, sem
expor banco, diretórios ou credenciais. Não muda Cloudflare ou firewall.

```bash
# Configure AUTOSHORTS_MP_DELIVERY_SECRET fora do Git, com >=32 caracteres aleatórios.
autoshorts-platforms serve-media --port 8795
autoshorts-platforms delivery-url JOB_ID https://media.seu-dominio.example
```

A URL é imprevisível/assinada, expira em uma hora e aceita HEAD/GET/Range.
Depois de PUBLISHED/CANCELLED é revogada; nenhuma cópia de mídia é necessária.
Não registrar a URL assinada em logs públicos. Verifique acessibilidade externa
sem login, o arquivo correto e prazo suficiente para a Meta buscá-lo. Sem isso,
deixe NEEDS_CONFIGURATION. Em **Revisar metadata**, configure `video_url`,
`delivery_verified=true`, `delivery_checksum` igual ao SHA-256 do mestre que você
conferiu na origem e as declarações explícitas de direitos.
Escolha `privacy_status=public` explicitamente para Instagram; a API não recebe
um pedido silencioso de converter a privacidade privada herdada do YouTube.

Revise o destino e use **Executar confirmado** somente quando autorizar o teste
real. Container criado/FINISHED não é publicação concluída. Enquanto PROCESSING,
aguarde o cooldown e retome o mesmo job; não crie outro. Timeout de POST deixa
UNKNOWN_REMOTE_STATE e exige reconciliação. ID/permalink conhecidos permitem
confirmar o resultado. Sem ID remoto não será feito reenvio cego.

## Fila existente

Novos jobs são preparados, não automaticamente enviados. A GUI pode enfileirar
um destino revisado. Para integrá-lo ao serviço scheduler existente, configure
explicitamente `AUTOSHORTS_MP_RUNNER_ENABLED=1`; por padrão é desativado.
O runner processa um job Instagram devido por tick e observa resultados YouTube.
Não ativa contas, fases, flags ou novas redes. Um destino com falha não cancela
os demais. Pausa global do scheduler também pausa a extensão.

```bash
autoshorts-platforms run-due                 # dry-run
autoshorts-platforms run-due --confirm       # um job explicitamente enfileirado
autoshorts-platforms reconcile JOB_ID
autoshorts-platforms history
```

## Recuperação e armazenamento

Pare o worker anterior antes de `recover --confirm-worker-stopped`. Mutação
interrompida fica UNKNOWN_REMOTE_STATE; trabalho local sem mutação pode ser
retentado com limite/backoff/jitter e Retry-After. Nunca force estado PUBLISHED
sem ID e conferência. Tokens expirados exigem refresh ou nova autorização.

O mestre fica pinned enquanto a extensão pode precisar dele. Releases são
explícitos (`release-master ASSET_ID --confirm`), permitidos apenas quando os
jobs terminaram/cancelaram. A retenção legada respeita pins e destinos pendentes.
Ela continua responsável pela exclusão após a confirmação YouTube; a extensão
não apaga os arquivos de produção por conta própria. Acompanhe espaço livre.

Para testar 4/8/60 contas, siga ROLLOUT; nenhuma fase avança automaticamente.
Não ative 300 contas nem publique em lote como efeito colateral de uma migração.

# Migração e restauração

Feche a GUI e pause os workers antes de aplicar uma migração na cópia operacional.
Esta implementação não migra o servidor automaticamente.

```bash
.venv/bin/python -m autoshorts.multiplatform.cli \
  --state-db data/autoshorts.db --config config/automation.local.json migrate
```

Sem `--apply`, o comando mostra o preview e não instala tabelas da extensão.
Revise marcas, tema, Channel ID e `identity_ref`. Divergências entre ID autorizado
e configurado ou BrandPlan duplicado bloqueiam a execução.

```bash
.venv/bin/python -m autoshorts.multiplatform.cli \
  --state-db data/autoshorts.db --config config/automation.local.json migrate --apply
```

Antes de qualquer instalação, gera backup SQLite consistente, único, com modo
0600: `<banco>.mp-backup-<uuid>.sqlite`. O relatório informa o caminho.
A criação das tabelas é transacional. As associações são transacionais e usam
IDs estáveis; um rerun não duplica marcas/contas nem sobrescreve reatribuições
administrativas feitas pelo usuário. Rode `summary`, `brands`, `accounts` e
`PRAGMA foreign_key_check` depois.

As quatro associações reais de GoogleIdentity dão origem a Google 1–4. Identidades
ausentes deixam a marca sem grupo para classificação manual. Nenhum responsável
Google, token, arquivo de branding, histórico YouTube ou ID externo é modificado.

## Rollback seguro

Pare todos os processos que usam o banco. Preserve o banco atual, WAL e SHM
como um conjunto para investigação; não sobrescreva uma base em uso.
Restaure o backup para **outro caminho** usando a API SQLite backup ou ferramenta
SQLite, execute `PRAGMA integrity_check` e aponte `AUTOSHORTS_STATE_DB` para a cópia
restaurada. Assim o rollback não destrói os dados posteriores à migração.
Retome somente depois de conferir bindings, Publications e jobs existentes.

Backups contêm referências operacionais privadas: manter fora do Git e não
compartilhar. Os manifests e arquivos de mídia não são movidos pela migração.

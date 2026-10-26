# Modelo de dados

O schema legado permanece **31**. A extensão tem versão própria **1** em
`mp_version`, no mesmo arquivo SQLite; instalá-la é explícito.

| Tabela | Papel / identidade |
|---|---|
| mp_groups | Grupo administrativo; GoogleIdentity como referência, sem token |
| mp_brands | BrandPlan ID original; snapshot de tema, prompt, presets e assets |
| mp_accounts | Conta real independente; ID externo único por plataforma |
| mp_rollout | Fase, teto 1/4/8/60, flags, aprovação e data |
| mp_assets | Mestre, SHA-256, FFprobe, metadata existente, manifest e pin |
| mp_jobs | Asset × conta único; metadata snapshot, estado, lease e IDs remotos |
| mp_attempts | Tentativa numerada; checkpoints, datas e erro categorizado |
| mp_onboarding | Etapas/pêndencias por marca × plataforma |
| mp_oauth | Hash de state, redirect, expiração e consumo único; nunca tokens |
| mp_audit | Operações, evidências e alterações administrativas |
| mp_limits | Cooldown compartilhado de quota/rate limit por plataforma/app |

PublicationResult é representado pelos campos finais de `mp_jobs`, sem tabela
redundante. Credenciais são referências de `mp_accounts` a keyring ou arquivo
privado explicitamente configurado. BrandingProfile é resolvido dos BrandPlans
e assets existentes; não há segunda biblioteca de imagens.

IDs determinísticos UUIDv5 tornam migração, registro de mestre e preparação de
jobs idempotentes. Chaves estrangeiras preservam referências. Índice parcial
permite no máximo uma conta ativa por marca/plataforma. Triggers limitam contas
ativas e reatribuições entre grupos; importar por SQL interno não evita esses
limites. Nenhum grupo desconhecido é inferido por ordem dos canais.

Metadados operacionais/exportados recusam chaves de secrets (`access_token`,
`refresh_token`, `client_secret`, `password`, `cookies`, etc.). Erros remotos são
persistidos como categorias, sem payloads ou cabeçalhos de autenticação.

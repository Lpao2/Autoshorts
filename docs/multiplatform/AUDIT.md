# Auditoria inicial — 2026-10-26

Repositório real: `/home/lpao/Documents/ChatGPT/Autoshorts`, branch
`codex/resume-audit`, HEAD inicial `ea417f4`. Working tree inicialmente limpa.
O diretório `autoshorts` em minúsculas não é a cópia de trabalho completa.
Nenhum `AGENTS.md` encontrado na hierarquia da cópia ativa.

Baseline: Ruff PASS, **525 testes PASS em 56,87 s**, compileall PASS,
`git diff --check` PASS. Python >=3.11, setuptools, Tkinter; nenhum framework web.

## Componentes reais

| Responsabilidade | Implementação existente |
|---|---|
| Entrypoints | `pyproject.toml`: autoshorts, gui, publish, editorial, scheduler, ingest, produce, orchestrator |
| GUI | `src/autoshorts/gui.py`, Tkinter, controllers/workers em gui_jobs/automation_jobs |
| Configuração | automation_config/automation_store, JSON privado, GoogleIdentity e PublishingChannel |
| Persistência | state_store, SQLite schema 31, migrações incrementais |
| Temas | theme_catalog, theme_market_profiles, prompts e posting profiles |
| Marca | brand_planning, brand_identity, brand_assets, branding_migration |
| Credenciais | credential_store: referências em SQLite, secrets fora do Git, arquivos 0600 |
| Web | Playwright/Brave persistente por GoogleIdentity, separado do OAuth |
| Produção | ingestion → transcription → analysis/reranking → production → captions → READY |
| Metadados | metadata_pipeline, metadata_drafts, revisão e AUTO_APPROVE |
| Distribuição | orchestrator, inventário/fairness e assignments persistidos |
| Upload YouTube | youtube_publishing.YouTubePublicationService, preflight, aprovação, attempts |
| Fila | scheduler/publication_jobs, eventos, leases e idempotência |
| Histórico | publications, publication_attempts, decisões/ciclos, manifests JSON |
| Retenção | media_retention: exclusão depois de PUBLISHED + remote ID |
| Operação | deploy/systemd, health, backup, retenção |

## Fluxo YouTube preservado

READY → metadata revisada → create_for_review → validação do Brand Plan/assets,
checksum e canal OAuth → approve → scheduler.enqueue → upload_approved →
tentativa durável → videos.insert → remote ID/PUBLISHED ou UPLOAD_UNCERTAIN.
O scheduler existente continua sendo o dono da execução YouTube.

## Decisões de compatibilidade

- Novas tabelas com prefixo `mp_` no MESMO SQLite, migração explícita e backup.
  A versão do schema legado continua 31; a extensão tem versão própria.
- Brand ID reaproveita BrandPlan ID; contas YouTube são importadas por Channel ID.
- Grupos derivados dos vínculos GoogleIdentity reais, sem redistribuir responsáveis.
- Novas redes desabilitadas e publicação real bloqueada até aprovação explícita.
- ContentAsset aponta para o mestre existente; retenção precisa respeitar pins/jobs.
- Publicadores usam checkpoints antes de chamadas externas mutáveis; timeout não
  autoriza segundo envio. Sem mudanças no motor FFmpeg.

## Riscos e dependências externas

Meta: páginas developers.facebook.com retornaram HTTP 429/inacessíveis nesta
consulta; coleção oficial Meta/Postman e referências alternativas são registradas
em PLATFORM_SUPPORT. Credenciais e teste real continuam necessários.
TikTok proíbe Direct Post para utilitários privados de postagem nas próprias
contas; será usado modo assistido, sem declarar elegibilidade.
Portais Kuaishou/Bilibili renderizam por JavaScript e não confirmam acesso
equivalente para Kwai BR ou bilibili.tv; manter modo manual.
Nenhuma conta real, token ou configuração do servidor será modificada.

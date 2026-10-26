# Testes

Baseline antes da extensão: **525 testes PASS**, Ruff/compileall/diff-check PASS.
Extensão: **42 novos testes**, incluindo GUI real com display e APIs simuladas.
Resultado combinado: **567 testes**, sem qualquer publicação externa.

```bash
.venv/bin/pytest tests/test_multiplatform*.py
.venv/bin/ruff check .
.venv/bin/pytest
.venv/bin/python -m compileall src
git diff --check
```

Cenários: migração repetida, backup, grupos reais/desconhecidos, unicidade de
conta, 1/4/8/60 contas por rede, 60 marcas/300 destinos/60 mestres, checksum,
MP4 ausente, codec/áudio incompatível, pin de retenção, separação de credenciais,
conta errada, token expirado, rate limit, timeout após publicação remota,
checkpoints após crash, não duplicação, locks SQLite, cancelamento e falha isolada.

Instagram usa HTTP fake para OAuth, state/redirect/replay, conta profissional,
container, IN_PROGRESS/FINISHED, media_publish, permalink e resultado incerto.
O teste YouTube reaproveita o publicador e uploader fake antigos: não faz um
segundo upload e preserva o BrandPlan. FFprobe também é exercitado com MP4 sintético.

GUI: testes Tk reais quando há display, incluindo worker não bloqueante,
filtros, quatro grupos, 60 marcas e onboarding com browser mockado. Em servidor
headless, esses testes são ignorados pelo pytest; use display virtual quando
quiser exercitá-los. Tokens simulados não podem aparecer em audit/export.

Nenhum teste cria conta ou publica vídeo real. Aprovações e credenciais Meta
reais não estão incluídas. Um conector testado com mock não equivale a um
conector homologado em produção.

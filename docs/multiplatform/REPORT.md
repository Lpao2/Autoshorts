# Entrega — 2026-10-26

## Resultado

IMPLEMENTADO: extensão local opt-in, gestão de grupos/marcas/contas, migração com
backup, mestre único, jobs por destino, auditoria, rollout, CLI, GUI Tkinter,
onboarding, branding/exports, pins de retenção e integração opcional ao scheduler.

TESTADO COM MOCK: Instagram Login/Reels, falhas/quotas/timeouts, credenciais,
isolamento, idempotência, recuperação e delegação ao publicador YouTube.

TESTADO REALMENTE: Tkinter com display, FFprobe sobre MP4 sintético, instalação
editável/entrypoint CLI e migração repetida de uma **cópia** do banco local com
60 marcas, 4 grupos (15/15/15/15), 60 contas YouTube e foreign_key_check vazio.
Publications, jobs, bindings e BrandPlans legados mantiveram suas contagens.

DEPENDENTE DE CONFIGURAÇÃO/AUTORIZAÇÃO: piloto Instagram profissional, app Meta,
revisão/permissões, versão da API, keyring/fallback explícito e origem HTTPS.
O adaptador por URL existe; resumable Meta não foi habilitado sem confirmação
do fluxo/versão. Não houve teste de upload remoto real.

MANUAL_ONLY: publicação TikTok, Kwai e Bilibili nesta versão. Não foi implementado
Direct Post TikTok para uso privado, nem APIs não confirmadas do Kwai BR/bilibili.tv.
Cadastro, verificação de segurança e aplicação de avatar/bio das novas redes
continuam manuais, apoiados por pacotes e histórico. Não se promete monetização.

## Validação

- Baseline: 525 PASS; nova suíte: 42 testes adicionais.
- Total: **567 PASS**; Ruff, compileall e diff-check PASS.
- Matriz sintética: 60 marcas × 5 plataformas = 300 contas/jobs e 60 mestres.
- Nenhuma publicação remota, conta real ou configuração do servidor foi alterada.
- Banco legado: schema 31 preservado; extensão: `mp_version=1`, aplicada somente
  em testes/cópia. A base operacional ainda exige preview + execução explícita.
- Todas as novas redes começam desabilitadas, fase 1, teto 1; real/bulk publish
  desativados. YouTube continua no fluxo existente.

## Arquivos

Criados: `src/autoshorts/multiplatform/{models,schema,repository,credentials,media,
publishers,instagram,manager,onboarding,delivery,cli,gui}.py`, `__init__.py`;
`tests/test_multiplatform{,_instagram,_gui,_safety}.py`; esta pasta de documentação.

Integrações pequenas: `gui.py` (nova aba), `orchestrator.py` (observação opt-in do
mestre READY), `scheduler_cli.py` (runner opt-in), `media_retention.py` (pins).
Atualizados `pyproject.toml`, `.env.example`, `.gitignore` e README.

## Próximo teste humano

1. Abrir a GUI local e fazer preview da migração.
2. Aplicar com backup após revisar os vínculos reais.
3. Escolher UMA marca e UMA rede; preparar cadastro/branding manual.
4. Para Instagram, configurar app/conta, conectar e validar ID.
5. Validar compatibilidade do mestre e direitos por destino.
6. Somente após autorização explícita, testar um Reel e conferir ID/permalink.
7. Reiniciar a aplicação e verificar histórico antes de avançar a quatro contas.

O perfil Instagram conservador bloqueia AAC >128 kbps; um mestre atual de
192 kbps não é recodificado automaticamente. Conteúdo ou música permitidos no
YouTube não recebem direitos presumidos nas demais redes.

# Integração PT-BR v0.3 + cozy — 09/11/2026

Implementada na branch `codex/chatterbox-ptbr-v03-cozy`, partindo de
`codex/resume-audit`. Alterações locais anteriores preservadas; não houve reset,
commit de pesos, instalação de dependências nem modificação dos pesos.

## Entregas

- 38 ZIPs únicos extraídos em
  `/home/lpao/Desktop/Biblioteca-Visual-3D/Personagens-Cozy/`.
- 20 humanos e 18 animais; nenhum pacote único faltou. Três ZIPs repetidos
  separados em `_downloads/duplicates`. Arquivos declarados conferidos por SHA256.
- 58 extensões JS únicas instaladas em `canal/pecas/`, sem substituir namespaces
  V1 antigos. Registro existente ampliado com IDs COZY-L01-I13..I50 e hashes.
- Seletor passa a preferir cozy para novas autorias; diferencia cachorro pequeno
  e gato de pelo longo. Engenharia usa o engenheiro mecânico. Registros/snapshots
  antigos permanecem utilizáveis e o estilo legacy continua configurável.
- 38/38 smoke tests WebGL e consultas desordenadas determinísticas aprovados;
  imagens reais de humano/cão/gato e do piloto foram abertas e examinadas.
- 19/19 perfis locais conferidos: backend v0.3 e ator cozy selecionados; maior
  contexto com 164.138 bytes, abaixo de 200.000. Nenhuma chamada de modelo para isso.
- Novo checkpoint PT-BR em CPU via supervisor existente; carregamento real validou
  somente os dois buffers ausentes permitidos do S3Gen. Motor antigo preservado.
- Perfis/segmentação/junção do laboratório reutilizados. Pausas em JSON editável.
- Texto original das legendas preservado; RPM expandido uma vez na preparação.
- Piloto completo local validado, sem entrega/importação/agendamento/upload.

## Resultado real do piloto

Vídeo: `videos/piloto-ptbr-v03-cozy-20261109/video.mp4` na Máquina.
Seis frases/cenas, 27,95 s, 1080×1920/30fps, H.264/AAC.
SHA256: `881748316912c9953fe3644b9a59c9e5fe759bea417ab91650b992b528f11cf4`.
Todos os 24 checks do QA de vídeo passaram. Fala e fidelidade: 6/6 aprovadas;
tempos baseados em ASR, escala/câmera/apoios em revisão densa atual.
Volume médio −22,1 dB, pico −6,5 dB; música presente e mix sem efeitos sintéticos.
Aprovação estética e vocal humana continua pendente.

Síntese das seis falas: 264,81 s de geração, 1.052,68 s de CPU acumulada em quatro
threads; pico do worker ≈6,58 GiB. Carga inicial observada ≈16,6 s. Render final:
56,39 s, incluindo captura/encode/mix nativo. QA, edição e as revisões intermediárias
não estão incluídos nessa soma; não chamar isso de tempo total da sessão.

Retomada após reiniciar o worker reutilizou os nove segmentos, sem inferência nova;
SHA256 dos seis WAVs permaneceu igual. A extensão de versão escreveu novas entradas
de frase no cache nativo, que chama isso de “frases novas”, mas a geração de modelo
foi um cache hit. Prova em cache-proof.json e resultado.json.

Pausas são alvos, não silêncios adicionados cegamente. Intervalos reais entre cenas:
650/850/740/775/695 ms, contra alvo 550 ms. O algoritmo aprovado preenche silêncio
faltante e preserva silêncio natural maior; não inventamos que todos deram 550 ms.

## Testes

- Suíte combinada final, após todos os ajustes: **181 passaram em 5,08 s**;
  inclui laboratório, produtor multicanal, cache/worker/pausas, alinhamento,
  personagens e regressões de câmera/apoio. Log pytest-final-combined.log.
- 58/58 extensões JS passaram node --check, sem chamadas externas/dinâmicas
  nos padrões auditados. Prova adicional em static-js.json.
- Suíte relacionada final: consultar `pytest-final.log`; 153 testes passaram na
  execução registrada antes do teste adicional de frases repetidas.
- Laboratório + regressões relacionadas: 169 passaram em 5,16 s. A verificação
  antiga do laboratório esperava vírgula=120 ms; foi atualizada para os 60 ms
  explicitamente aprovados, com backup do teste anterior.
- Regressão adicional do adaptador Node: frases idênticas com intenções diferentes
  continuam diferentes; módulo PT-BR + seletor passaram 12 testes em 0,45 s.
- Testados recuperação de worker travado, retomada parcial, WAV inválido, cache por
  perfil, pausa sem duplicação e rejeição de pesos incompatíveis do S3Gen.
- Ruff e compilação Python/Node dos componentes alterados aprovados.
- Suíte ampla executada: 1.312 passaram e 17 falharam, 123,96 s. Não foi declarada
  totalmente verde. Uma fixture antiga de contexto não aceitava visual_selection:
  atualizada e aprovada na suíte relacionada. Restam 16 falhas fora desta integração:
  uma de GUI (21 blueprints atuais contra expectativa 20) e 15 de mocks OAuth
  Playwright sem evaluate. Não alteramos OAuth nem a GUI para contornar isso.

## Arquivos principais

- `src/autoshorts/ptbr_v03.py`, `assets/ptbr-v03-render.cjs`,
  `vendor/tts_ptbr_v03/` e `config/production/tts-ptbr-v03.json`.
- `creative_episode.py`: padrão, backend e injeção do preloader por processo;
  `speech_validation.py`: equivalências acústicas conservadoras.
- `shared_visual_assets.py`, `config/production/visual-style.json` e
  `tools/prepare_cozy_catalog.py`: biblioteca/seletor existentes reutilizados.
- `deploy/tts/` e os correspondentes `~/tts-lab/tts_service.py`, `tts_worker.py`,
  `ttsctl.py`; backup em `~/tts-lab/backups/ptbr-v03-20261109/`.
- `canal/vozes.json`: novo preset; antigo preservado. Não modificamos `motor/`.
- Testes PT-BR/seletor/QA/contratos e documentação em
  `docs/chatterbox-ptbr-v03.md`. Comando manual e rollback nessa documentação.

O serviço TTS de teste foi encerrado para liberar memória. Timer de produção
continua disabled/inactive, produtor inativo, circuito de cota preservado.
Publicador central e pipelines do servidor não foram alterados. Nenhum upload
ou publicação foi iniciado por esta integração.

Lista completa dos 18 animais em ANIMAIS.md. Manifestações históricas de status
“not installed” dentro dos ZIPs foram preservadas; o registro central e as provas
WebGL desta entrega representam o estado instalado atual.

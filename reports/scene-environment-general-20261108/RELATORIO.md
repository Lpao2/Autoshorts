# Correção geral de ambiente e apoio — 08/11/2026

O piso C14-P2 terminava antes da posição lateral do personagem. A regra beside
afastava o ator da bancada e eliminava colisões, mas não exigia um apoio sob seus
pés. O enquadramento reservado à ação/legenda deixava a borda da ilha de piso
visível, expondo grande região azul do fundo. Não era falha de TTS nem do vídeo.

Implementada extensão comum de ambiente e apoio, instalada em canal/pecas,
sem alteração do motor ou das fontes dos pacotes. Mede o chão real, cobre a região
inferior da câmera, mantém material/apoio físico e adiciona complementos conforme
o ambiente. Preserva plataformas válidas. Contato e colisão passam a ser gates
independentes. Preparação antes da animação evita diferença entre iniciar em zero
ou no meio da timeline.

Novas autorias e autorias atuais retomadas usam a camada automaticamente. O SHA
integra a revisão. Alteração de revisão em job ainda não entregue invalida também
render/mix/QA/pacote, arquivando os outputs anteriores; autoria e fala são mantidas.
Jobs com recibo ou rejeição humana são preservados. O motor/timer permaneceram
ativos, circuito fechado, sem interrupção ou mudança no publicador.

Arquivos de implementação:

- src/autoshorts/assets/scene-environment.js
- src/autoshorts/scene_environment.py
- src/autoshorts/creative_episode.py
- src/autoshorts/visual_repair.py
- src/autoshorts/scene_codex_repair.py
- src/autoshorts/original_cycle.py
- tools/preview_spatial_layout.cjs
- tests/js/scene_environment.cjs e tests/test_scene_environment.py
- tests/test_creative_episode.py, expectativa do contrato de novas autorias
- docs/scene-environment.md
- Máquina: canal/pecas/autoshorts-scene-environment-v1.js e registros de aprendizado

## Verificações reais

116 testes aprovados em 1,95 s; Ruff aprovado. Incluem apoio, flutuação,
personagem fora do piso, plataforma elevada, ausência de chão, exceção aérea com
prazo, modo externo sem decoração industrial, seek, hashes e retomada preservando
narração. Sem novas chamadas de modelo para desenvolver/testar esta correção.

Três episódios isolados com cena.js byte a byte igual à fonte:

| Demonstração | Fonte | Revisão nativa + densa |
|---|---|---|
| ambiente-geral-moagem-v1 | original-0d70834e80ee488378cfdc84 | Aprovada, determinística |
| ambiente-geral-plantio-v1 | original-877fe6489381e60deb0b6a7a | Aprovada, determinística |
| ambiente-geral-injetora-v1 | injecao-escala-corrigida-v1 | Aprovada, determinística |

Plantio foi validado também sem groundRequired/environmentRequired novos: o caminho
de autoria atual retomada, custom + continuous-v1, ativa a mesma política.
Nove imagens foram geradas; imagens de conjunto/detalhe de todos os três ambientes
foram abertas e inspecionadas. Medições dos apoios e dos quatro pontos inferiores
da câmera estão em validation.json, sem colisões nas amostras.

Prévia silenciosa de moagem: 10,000 s, H.264, 1080×1920, 30 fps. Captura de três
imagens + render da prévia em 19,438 s no último ensaio; este tempo não é uma
estimativa de produção completa com autoria/TTS. Sem importar/agendar as demos.

MP4 original da moagem preservado por SHA256
a678e222a0c9c64733a20aa70e56a60e69b3dc532a578a44827d1cb6090f6d2a.
Feedback registrado como CHANGES_REQUESTED, sem cancelar publicação 435/scheduler
442, pois o usuário pediu melhoria geral para as próximas versões. Sequência
de estabilidade continua zero; a prévia não conta como episódio aprovado.

## Limites

Testados três cenários reais, não todos os pacotes. Inferência de chão horizontal
retangular; terrenos irregulares, níveis ambíguos e cenas aéreas exigem contrato
explícito. Studio é o padrão neutro para tema desconhecido, evitando decoração
industrial imprópria. O gerador continua orientado a compor objetos secundários
pertinentes do próprio pacote; este fix não substitui direção artística de todos
os temas. Ver docs/scene-environment.md para controles e exemplos.

## Conferência após a interrupção por cota

Conferido em 2026-11-08T21:28:40.494953-03:00. Código, extensão instalada, evidências e prévia ficaram
salvos. Repetidos 116 testes (1,87 s), lint aprovado; três revisões continuam
atuais, fontes das cenas idênticas e MP4 original preservado. Produção hoje está
WAITING_CODEX_LIMIT: o bloqueio abriu às 18h53 de 08/11, durante reparo visual de
Fábrica em Movimento. O timer só verifica o bloqueio e encerra antes de qualquer
planejamento/chamada. Não foi rearmado nem executada nova produção nesta conferência.

# Biblioteca personalizada conectada — 08/11/2026

Conectados 185 pacotes presentes: 97 cenários/mecanismos, 38 personagens e 50 ações.
Os 19 canais recorrentes têm cinco cenários cada (95); os outros dois são os
pacotes existentes de Engenharia em 3D. Faltam somente C01-P3 (fluidos), C01-P4
(estruturas) e C01-P5 (instrumentação), cujas pastas não contêm implementação.
Nenhum pacote foi inventado para preencher essas posições.

## O que mudou

O registro existente ~/.config/autoshorts/visual-assets.json foi ampliado, com
hashes, vínculo ao UUID canônico do canal, demos e manuais reais. O gerador escolhe
um pacote do próprio canal por assunto; envia a lista de cinco opções e o contrato
COMPLETO + exemplo do escolhido. Remove exemplos de cena alheios a esse pacote.
Escolhe apresentador por especialidade; animais entram quando citados na história.
Até duas ações pertinentes recebem seus contratos completos; não há nova chamada
de modelo para selecionar recursos. As 15 manipulações que exigem mão/contato
continuam fora da escolha automática até existir adaptador do rig correspondente.

A escolha é congelada em testes/visual-selection.json antes da autoria e registrada
em roteiro.json/bibliotecaVisual e ambienteAutoShorts. Runtime, manual e demo têm
SHA256 conferidos antes da chamada e da revisão. Se todos os pacotes de um canal
perderem a validação, a autoria para explicitamente; não volta à oficina em silêncio.
A câmera contínua e a política de voz/efeitos continuam comuns aos canais.

## Correções de compatibilidade

- C08-P4: o extrator oculto agora recebe pose absoluta ao voltar a instantes anteriores.
- C09-P5: segmentos de luz ocultos deixam de guardar posição/escala de um tempo futuro.
- L02-I44/I45/I46/I49/I50: controles recebem câmera auxiliar, isolada do reset de
  FOV do motor e das interpolações finais. Helper K.cameraIsoladaV1 instalado.
- Auditoria de atuação reconhece articulações não humanas aninhadas e só conta
  juntas pertencentes ao próprio ator; movimento do mecanismo não substitui atuação.

Os dois JS corrigidos foram preparados em cópias e instalados com hash próprio.
Os originais da biblioteca não foram sobrescritos. A instalação recusa conflito
com arquivos ativos diferentes e publica o registro só depois de copiar os arquivos.

## Validação real

- 185 pacotes passaram smoke test no Three.js/WebGL real: montar, vários tempos,
  salto 3s -> 9s -> 3s e três PNGs por pacote. As sete incompatibilidades iniciais
  foram registradas e passaram no reteste corrigido, incluindo o helper real.
- 99 testes pytest passaram. Ruff passou. Exemplo legado: APROVADO.
- Contextos reais dos 19 canais: todos com cinco opções; máximo 178.440 bytes,
  abaixo do limite de 200.000. Não se envia toda a biblioteca para cada chamada.
- Demo composta: cenário C18-P2 + agricultor L01-I25 + câmera contínua, apoio no
  piso e posicionamento por relação. Revisões nativa e densa aprovadas: 45 amostras,
  duas fronteiras contínuas, seek determinístico, sem falhas.
- Três imagens abertas e examinadas. Corrigidos escala relativa da maquete e apoio
  dos pés antes da prévia final. MP4 silencioso de 10s, H264, 1080×1920/30fps,
  render final 18,856s. Nenhuma chamada adicional de modelo/TTS para esses testes.

Smoke test não é aprovação estética humana dos 185 recursos nem teste de todas
as combinações possíveis. Cada novo episódio continua sujeito à revisão completa.
Não foi feito outro episódio completo via modelo para provar este catálogo.

## Produção

Serviço e timer do principal continuam operacionais. Uma autoria de Casa em Corte
já estava em execução quando o catálogo foi instalado; seu contexto anterior foi
preservado para não repetir cobrança. As próximas autorias criam snapshot do novo
catálogo. Vídeos concluídos, contas, scheduler e serviços do autotech preservados.
Nenhum upload manual ou nova publicação foi disparado por esta integração.

Motor Aberto chegou a MP4 durante a retomada anterior, mas seu QA aponta
`timeline_words=false`; essa falha de áudio/timeline continua registrada, não foi
liberada por este trabalho. Lente Aberta e Energia em Giro mantêm seus limites de
reparos esgotados. O ciclo avançou para Casa em Corte; não está parado nesses casos.

## Seleção conferida na fila

| Canal | Pacote | Apresentador | Contexto (bytes) |
|---|---|---|---:|
| grana-clara | C05-P4 — K.MPTerminalPagamentoV1 | K.MPApresentadorCuriosoV1 | 142775 |
| eureca-rapida | C17-P2 — K.MPTravasCotidianoV1 | K.MPApresentadoraCuriosaV1 | 142657 |
| lente-aberta | C09-P5 — K.MPPrismasFibrasV1 | K.MPEspecialistaOpticaV1 | 148506 |
| motor-aberto | C10-P2 — K.MPTransmissaoV1 | K.MPMecanicaManutencaoV1 | 151265 |
| energia-em-giro | C06-P1 — K.MPHidreletricaV1 | K.MPEngenheiroMecanicoV1 | 162828 |
| voo-por-dentro | C12-P2 — K.MPAerodinamicaAsasV1 | K.MPPilotoAeronauticoV1 | 154767 |
| casa-em-corte | C04-P5 — K.MPInstalacoesV1 | K.MPEngenheiraCivilV1 | 156244 |
| campo-em-camadas | C18-P2 — K.MPIrrigacaoV1 | K.MPAgricultorV1 | 149492 |
| fabrica-aberta | C15-P3 — K.MPInjecaoExtrusaoV1 | K.MPOperadoraIndustrialV1 | 161568 |
| colheita-3d | C03-P1 — K.MPTalhaoV1 | K.MPAgricultorV1 | 152604 |
| prato-limpo | C14-P1 — K.MPLeiteV1 | K.MPTecnicoAlimentosV1 | 167321 |
| do-fundo-da-terra | C08-P5 — K.MPBeneficiamentoMineralV1 | K.MPGeologaV1 | 162552 |
| estrutura-viva | C13-P4 — K.MPEstruturaEdificioV1 | K.MPProfissionalConstrucaoV1 | 156821 |
| canos-e-fluxos | C02-P4 — K.MPPneumaticaV1 | K.MPEngenheiraCivilV1 | 178440 |
| cidade-por-dentro | C20-P2 — K.MPSaneamentoUrbanoV1 | K.MPEngenheiraCivilV1 | 167449 |
| cronosfera | C16-P4 — K.MPMoinhosHistoricosV1 | K.MPRelojoeiraInventoraV1 | 156850 |
| fabrica-em-movimento | C11-P5 — K.MPControleProcessoV1 | K.MPOperadoraIndustrialV1 | 161714 |
| biomecanica-em-foco | C07-P4 — K.MPMovimentoEsportivoV1 | K.MPPesquisadoraBiomecanicaV1 | 158982 |
| tropa-pixel | C19-P3 — K.MPFazendaAutomatizadaVoxelV1 | K.MPMecanicaManutencaoV1 | 130758 |

## Arquivos alterados/adicionados

- src/autoshorts/visual_catalog.py: auditoria, correções estreitas, seleção,
  congelamento e instalação pelo registro existente.
- src/autoshorts/shared_visual_assets.py: validação dos contratos, atores por
  contexto, ações correspondentes e restrições de compatibilidade.
- src/autoshorts/creative_episode.py e visual_packages.py: inclusão do pacote
  selecionado, snapshot antes da autoria e metadados de origem.
- src/autoshorts/visual_repair.py: hashes dos recursos selecionados na revisão.
- src/autoshorts/assets/isolated-camera.js: adaptador de controles de câmera.
- src/autoshorts/assets/actor-direction.js e actor_direction.py: auditoria/guia
  para rigs não humanos.
- tools/test_visual_catalog.cjs, diagnose_catalog_seek.cjs e
  preview_spatial_layout.cjs: testes WebGL, diagnóstico e prévia silenciosa.
- tests/test_visual_catalog.py, test_creative_episode.py e
  tests/js/actor_direction.cjs: regressões.
- Extensões verificadas instaladas em canal/pecas/; nenhuma alteração em motor/.

## Evidências

summary.json; catalogo.json; runtime-results-initial.json; runtime-results.json;
compatibility-retest/runtime-results.json; seek-diagnostic/runtime-results.json;
channel-contexts.json; registry-before.json; legacy-example.log.
Demo na Máquina: videos/catalogo-personalizado-integracao-v1/testes/.

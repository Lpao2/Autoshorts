# M054 · Fossa séptica com filtro em corte

Modelo procedural em corte para **Casa em Corte**.

## Partes

- `base` · Berço do recorte com travessas de apoio.
- `solo` · Faixas de solo e recorte atrás do sumidouro.
- `entrada` · Tê que recebe o efluente e o conduz abaixo da superfície.
- `decantador` · Primeira câmara com crosta e depósito de lodo.
- `transferencia` · Ramal entre a primeira câmara e o fundo do filtro.
- `filtro` · Segunda câmara com leito poroso e tubulação de coleta.
- `sumidouro` · Poço aberto em corte, com parede perfurada e camada drenante.
- `inspecao` · Tampas e gargalos de acesso às duas câmaras.
- `indicador` · Visor do nível e ponteiro demonstrativo.
- `agua` · Líquido translúcido, partículas de decantação e fluxo ao redor do sumidouro.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. As partículas pesadas assentam. O líquido segue para o leito e depois se dispersa no terreno. Em `falha: "filtro_colmatado"`, o nível anterior ao filtro sobe e o escoamento fica lento. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que o lodo fica no fundo? Acompanhe as partículas descendo na primeira câmara.
- O que faz o leito filtrante? Mostre o líquido passando pelos vazios.
- Para onde vai o líquido após o filtro? Enquadre a parede perfurada e a dispersão no solo.

## Cuidados

A seção do solo e os níveis são ilustrativos. O modelo se destina à explicação das etapas.

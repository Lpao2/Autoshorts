# M051 · Aquecedor solar de água em corte

Modelo procedural em corte para **Casa em Corte**.

## Partes

- `base` · Berço verde-petróleo e apoios do recorte do telhado.
- `telhado` · Trecho inclinado com telhas, cumeeira e caibros.
- `coletor` · Caixilho amarelo com placa absorvedora e trecho de vidro em corte.
- `tubos` · Feixe de tubos de cobre e coletores nas duas extremidades.
- `reservatorio` · Meio cilindro com face frontal aberta para ver a água em camadas.
- `isolamento` · Camada clara em torno do reservatório, visível nas bordas do corte.
- `subida` · Ramal que leva a água aquecida do coletor ao alto do tanque.
- `retorno` · Ramal que leva a água mais fria do fundo do tanque ao coletor.
- `consumo` · Conexão de água quente para o ponto de uso.
- `termometro` · Ponteiro da temperatura relativa na camada superior.
- `agua` · Camadas no tanque e bolinhas azuis e laranja em movimento.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A água fria desce para o coletor e a aquecida sobe ao reservatório por termossifão. Em `falha: "sombra"`, a diferença de temperatura cai e a circulação desacelera. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a água sobe sem bomba? Mostre os dois ramais e a diferença de temperatura.
- Por que o tanque fica acima da placa? Use o corte do telhado para mostrar as alturas.
- Onde fica a água mais quente? Compare as camadas do reservatório e a posição do ponto de consumo.

## Cuidados

O circuito representa um termossifão de forma esquemática, com temperatura relativa.

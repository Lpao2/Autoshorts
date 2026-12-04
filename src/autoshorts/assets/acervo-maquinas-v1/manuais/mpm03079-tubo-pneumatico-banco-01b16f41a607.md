# M079 · Tubo pneumático de banco em corte

Transporte de valores entre um posto de envio e o caixa. A tubulação atravessa a vitrine e se bifurca para o caixa e para a estação auxiliar. Modelo para **Grana Clara**.

## Partes

- `base` · Berço, colunas e abraçadeiras que sustentam o percurso.
- `envio` · Doca de envio com batente e abertura frontal.
- `tubo` · Camisa cortada com juntas e bordas amarelas no tubo principal.
- `capsula` · Cartucho de transporte com anéis de vedação e miolo translúcido.
- `soprador` · Carcaça em meia concha com rotor e bocais de ar.
- `desvio` · Junção com a lingueta móvel que seleciona o ramal.
- `ramal_auxiliar` · Caminho superior até a estação de serviço.
- `caixa` · Estação receptora com amortecedor, bandeja e fecho.
- `indicador` · Manômetro relativo e lâmpada de chegada.
- `fluxo` · Bolinhas azuis do ar de transporte, fora dos alvos de câmera.

## Movimentos e controles

O rotor acelera, a lingueta seleciona um ramal e a cápsula percorre o tubo. Na chegada ao caixa, o batente cede e o fecho se abre. `falha: 'perda_pressao'` reduz a indicação e deixa a cápsula parada antes do desvio. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que empurra a cápsula? Acompanhe o giro do soprador e a tendência no manômetro.
- Como duas estações compartilham o mesmo tubo? Mostre a lingueta e compare as trajetórias.
- Por que a cápsula não bate na saída? Mostre o curso do batente no caixa.

## Cuidados

Use +Z para ver a cápsula pelo lado aberto. Pressão e velocidade são relativas e o circuito de ar fica simplificado.

# Transformador em corte

Modelo didático procedural para **Energia em Giro**.

## Partes

- `base` · Plataforma de apoio do tanque.
- `tanque` · Carcaça aberta com borda amarela e faixa inferior translúcida.
- `nucleo` · Pacote de lâminas que une os enrolamentos.
- `primario` · Enrolamento de cobre com maior número de espiras no modelo.
- `secundario` · Enrolamento azul com menos espiras.
- `buchas` · Terminais isolados no teto do tanque.
- `oleo` · Circuito ilustrativo de circulação.
- `radiador` · Aletas externas de resfriamento.
- `medidores` · Dois ponteiros de tensão relativa.
- `corrente` · Partículas amarelas junto aos terminais.

## Movimentos e controles

`tensao` e `razao` controlam as leituras normalizadas. `sobrecarga` esquenta o primário e reduz a leitura da saída.

A criação aceita `escala`, `posicao` e `rotacaoY`. `atualizar(t, controles)` recebe tempo em segundos, com `ligado` ativo e `falha: "nenhuma"` por padrão.

## Usos em vídeo

- Como o transformador reduz tensão? Compare os dois enrolamentos e os ponteiros.
- Por que o tanque tem radiadores? Acompanhe o óleo até as aletas externas.
- Para que servem as buchas? Mostre a passagem entre os cabos externos e o interior.

Os medidores são relativos. O trajeto do óleo é esquemático e o modelo não serve para dimensionamento elétrico.

[Prévia em vídeo](../../../reports/acervo-3d/mpm03013-transformador/MPM03013TransformadorV1-giro.mp4)

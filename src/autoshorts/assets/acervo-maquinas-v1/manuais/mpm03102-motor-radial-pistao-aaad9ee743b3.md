# Motor radial de pistão

`MPM03102MotorRadialPistaoV1` · Voo por Dentro

O modelo dispõe cinco cilindros aletados ao redor de um cárter recortado. A biela mestra, os êmbolos e a manivela ficam voltados para a câmera.

## Partes

- `base` — Berço do motor com calços sob o cárter.
- `carter` — Meia tampa com flange de inspeção e parafusos.
- `cilindros` — Cinco cilindros em estrela, com aletas e camisas abertas.
- `pistoes` — Êmbolos alternativos com anéis de vedação.
- `bielas` — Biela mestra e quatro articuladas ligadas à manivela.
- `virabrequim` — Disco do eixo e pino excêntrico.
- `valvulas` — Molas e hastes das válvulas nos cabeçotes.
- `helice` — Duas pás montadas no cubo à frente do eixo.
- `indicador` — Mostrador de rotação.
- `fluxo` — Pulsos da mistura e do escape no cilindro superior.

## Movimentos e controles

A manivela gira com a hélice. Os pistões deslizam nas camisas, as bielas oscilam e as válvulas pulsam fora de fase. O mostrador acompanha a rotação.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "lubrificacao_baixa"` — O motor gira mais devagar e o ponteiro recua.

## Usos em vídeo

1. Por que os cilindros formam uma estrela? Mostre os cinco eixos ao redor da manivela.
2. Como um pistão faz a hélice girar? Siga a biela mestra, o pino excêntrico e o cubo.
3. O que acontece no cabeçote? Aproxime as molas e mostre o fluxo alternado.

## Cuidados

Os cursos e o número de cilindros são didáticos. Use ângulos frontais para seguir a biela mestra.

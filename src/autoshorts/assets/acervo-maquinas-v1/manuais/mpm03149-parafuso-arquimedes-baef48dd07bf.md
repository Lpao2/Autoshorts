# Parafuso de Arquimedes

`MPM03149ParafusoArquimedesV1` · Cronosfera

Bomba histórica em corte com tubo de madeira cintado em latão. O parafuso eleva água por rotação.

## Partes

- `base` — Estrado com travessas e pés.
- `captacao` — Cuba baixa alimentando a boca da rosca.
- `tubo` — Canal inclinado de aduelas, com a frente retirada.
- `helice` — Lâmina helicoidal contínua com três voltas.
- `eixo` — Árvore de ferro e seus mancais.
- `manivela` — Volante de acionamento solidário à árvore.
- `descarga` — Calha alta que recebe a água.
- `indicador` — Ponteiro da vazão demonstrada.
- `agua` — Bolsões azuis entre espiras e gotas na saída.
- `cavaletes` — Escoras de madeira que sustentam a inclinação.

## Movimentos e controles

A manivela, a árvore e a hélice giram juntas. Os bolsões avançam um passo por volta e se desfazem na calha alta. O ponteiro indica a vazão relativa.

`ligado` inicia ou para a demonstração. `comando` varia o ritmo de 0 a 1. `duracao` aceita de 90 a 3600 s e tem padrão de 120 s.

`falha: "rosca_travada"` — A manivela para junto com a hélice e a descarga deixa de receber água.

## Usos em vídeo

1. Como subir água sem pistão? Siga os bolsões entre duas voltas da hélice.
2. Por que o tubo fica inclinado? Compare as alturas da captação e da calha de descarga.
3. O que acontece se a rosca travar? Compare a saída e o ponteiro em operação e em falha.

## Cuidados de uso

Mostre a entrada à esquerda e a saída alta à direita. A cor azul representa o volume de água de forma esquemática.

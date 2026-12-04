# Fresadora CNC

Modelo didático procedural para **Fábrica Aberta**.

## Partes

- `base` · Apoio aparafusado da máquina.
- `coluna` · Estrutura vertical do cabeçote.
- `guias` · Trilhos da mesa e do cabeçote.
- `mesa` · Dois carros para os deslocamentos X e Y.
- `fuso_esferas` · Hélice e porca translúcida que deixam ver as esferas.
- `cabecote` · Conjunto que desce sobre a peça.
- `ferramenta` · Fresa que gira em torno do eixo vertical.
- `peca` · Material preso à mesa.
- `cavacos` · Partículas que saem no ponto de corte.
- `painel` · Marcador de avanço e luz de falha.

## Movimentos e controles

`avanco` muda a amplitude e a velocidade da mesa. `rpm` controla a fresa. `travamento` para a operação após 2 s e acende a luz vermelha.

A criação aceita `escala`, `posicao` e `rotacaoY`. `atualizar(t, controles)` recebe tempo em segundos, com `ligado` ativo e `falha: "nenhuma"` por padrão.

## Usos em vídeo

- Como a mesa anda em dois eixos? Observe os carros X e Y.
- Como um fuso de esferas converte giro em deslocamento? Enquadre o fuso e a porca em corte.
- De onde sai o cavaco? Mostre a descida do cabeçote e as partículas perto da fresa.

O movimento das esferas e os cavacos são ilustrativos. As marcas na peça não simulam remoção progressiva de material.

[Prévia em vídeo](../../../reports/acervo-3d/mpm03009-fresadora-cnc/MPM03009FresadoraCNCV1-giro.mp4)

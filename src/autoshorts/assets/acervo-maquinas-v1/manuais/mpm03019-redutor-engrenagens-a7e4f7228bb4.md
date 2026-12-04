# M019 · Redutor de engrenagens em corte

Modelo procedural em corte para **Fábrica Aberta**.

## Partes

- `base` · Berço e sapatas do redutor.
- `carcaca` · Cárter em corte com nervuras e aro amarelo.
- `pinhao` · Pinhão menor no eixo rápido.
- `coroa` · Roda de saída maior em engrenamento.
- `eixos` · Eixos de entrada e saída com marcas de rotação.
- `rolamentos` · Pistas e esferas de apoio dos eixos.
- `oleo` · Banho no cárter e gotículas arrastadas.
- `indicador` · Dois ponteiros para comparar velocidades.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'lubrificacao_baixa'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que um eixo fica mais lento? Compare as marcas no pinhão e na coroa.
- Onde o óleo chega? Acompanhe as gotas no mergulho da coroa.
- O que sustenta os eixos? Enquadre os rolamentos em corte.

## Cuidados

O par usa 14 e 26 dentes. O filme mostra a relação cinemática e o banho de óleo de modo visual.

# M003 · Trem de pouso retrátil

Modelo procedural em corte para **Voo por Dentro**.

## Partes

- `base` · Berço de exposição.
- `compartimento` · Baia de recolhimento com nervuras expostas.
- `porta` · Porta articulada na borda da baia.
- `amortecedor` · Meia camisa e câmara óleo-pneumática.
- `pistao` · Haste telescópica com forquilha.
- `roda` · Pneu sulcado e cubo aparafusado.
- `atuador` · Cilindro de retração e tirante móvel.
- `oleo` · Trajeto visual do óleo no amortecedor.
- `indicador` · Luzes de posição e trânsito.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'atuador_fraco'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Para onde vai a roda? Mostre a porta abrir e a perna recolher.
- Como o amortecedor absorve o toque? Enquadre a haste telescópica.
- Como aparece o trem em trânsito? Observe as luzes enquanto a perna gira.

## Cuidados

A trajetória foi desacelerada para leitura. As bolinhas indicam deslocamento de óleo.

# M026 · Joelho em corte

Modelo procedural em corte para **Biomecânica em Foco**.

## Partes

- `base` · Apoio com coluna e braçadeira no fêmur, e a cápsula articular em meia casca de vidro com aro amarelo no corte.
- `femur` · Fêmur em volume: diáfise serrada em cima (medula à mostra), côndilos com cartilagem e o sulco da patela.
- `tibia` · Tíbia com platô, cartilagem, dois meniscos, tuberosidade e fíbula; serrada embaixo.
- `patela` · Patela que acompanha a flexão.
- `ligamentos` · Colateral lateral (até a fíbula) e os dois cruzados no meio da articulação.
- `musculo` · Quadríceps em fuso coral, com fibras e a origem presa no fêmur.
- `tendoes` · Tendão do quadríceps e ligamento patelar.
- `indicador` · Ponteiro do ângulo relativo de flexão.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'extensao_limitada'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que se move quando dobramos o joelho? Observe a tíbia girar sob o fêmur.
- Como o quadríceps estende a perna? Siga o tendão, a patela e a inserção anterior da tíbia.
- Onde a cartilagem e os ligamentos atuam? Mostre as superfícies e as faixas no corte.

## Cuidados

A anatomia está simplificada e os ângulos são relativos. A câmera de frente vê o joelho de lado: a frente da perna fica à direita (patela e quadríceps) e a tíbia dobra para a esquerda. A posição das peças serve à explicação visual.

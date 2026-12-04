# M004 · Hélice de passo variável

Modelo procedural em corte para **Voo por Dentro**.

## Partes

- `base` · Pedestal com suporte do eixo.
- `cubo` · Cubo aberto com face e alojamentos das raízes.
- `pas` · Três pás com pivôs radiais de passo.
- `pistao` · Êmbolo central do comando de passo.
- `contrapesos` · Massas ligadas às raízes das pás.
- `governador` · Pesos centrífugos com luva deslizante.
- `oleo` · Circulação do comando hidráulico.
- `indicador` · Ponteiro de passo das pás.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'governador_lento'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que significa mudar o passo? Observe a torção das pás pela raiz.
- Onde atua o óleo? Aproxime o pistão no cubo em corte.
- Como o governador reage? Observe pesos e luva junto ao indicador.

## Cuidados

As posições são ampliadas e a hélice gira devagar para leitura.

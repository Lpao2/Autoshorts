# M022 · Bombeamento rural em corte

Modelo procedural em corte para **Campo em Camadas**.

## Partes

- `base` · Solo e apoios da estação.
- `poco` · Poço aberto com revestimento e água.
- `bomba` · Motor submerso e estágios do rotor em corte.
- `tubulacao` · Coluna de recalque e tubulação até a caixa.
- `caixa_elevada` · Caixa em meia casca e estrutura elevada.
- `boia` · Braço que acompanha o nível e comanda a bomba.
- `fluxo` · Partículas de água no recalque e no consumo.
- `indicador` · Luz de bomba ligada e ponteiro de nível.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'boia_presa'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Onde fica a bomba no poço? Aproxime o motor e os estágios submersos.
- Como a água chega à caixa elevada? Siga o recalque até a entrada.
- Por que a bomba para? Observe a boia subir e a luz apagar.

## Cuidados

As alturas do poço e da torre são abreviadas para mostrar todo o percurso.

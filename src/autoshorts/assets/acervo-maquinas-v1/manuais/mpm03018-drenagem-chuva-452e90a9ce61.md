# M018 · Drenagem de chuva em corte

Modelo procedural em corte para **Canos e Fluxos**.

## Partes

- `base` · Estrado que sustenta o trecho de rua.
- `sarjeta` · Faixa inclinada que leva água à boca de lobo.
- `grelha` · Barras e aro com abertura para a água.
- `folhas` · Folhas retidas na grelha.
- `caixa_passagem` · Caixa seccionada com poço de sedimentação.
- `areia` · Acúmulo de areia no fundo.
- `cano` · Tubo de escoamento com flange e parede translúcida.
- `indicador` · Régua e flutuador que mostram a subida da lâmina.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'grelha_obstruida'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que as folhas ficam na grelha? Veja a água passar pelas barras.
- Onde a areia se deposita? Abra o enquadramento da caixa de passagem.
- Por que a rua alaga se obstruir? Compare a lâmina na falha.

## Cuidados

A rua é um trecho elevado em corte. A vazão é representada por partículas.

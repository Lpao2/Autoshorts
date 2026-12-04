# Calculadora mecânica de engrenagens

`MPM03152CalculadoraMecanicaEngrenagensV1` · Cronosfera

Calculadora histórica de demonstração com rodas decimais. A caixa de madeira foi aberta para mostrar como uma ordem incrementa a seguinte.

## Partes

- `base` — Estrado de madeira sobre berço verde-petróleo.
- `carcaca` — Caixa de calculadora aberta com friso de latão.
- `manivela` — Entrada manual e seu disco excêntrico.
- `transmissao` — Trem de rodas dentadas e mancais.
- `tambores` — Três rodas de contagem com dez posições cada.
- `mostradores` — Janelas que destacam a posição ativa dos tambores.
- `transporte` — Cames e alavancas do vai-um entre ordens.
- `travas` — Linguetas que retêm as rodas em cada posição.
- `indicador` — Bandeirola do transporte decimal.

## Movimentos e controles

A manivela avança a roda das unidades. Ao completar a décima posição, um came libera o avanço das dezenas e, se necessário, o das centenas. A bandeirola acompanha cada transporte.

`ligado` inicia ou para a demonstração. `comando` varia o ritmo de 0 a 1. `duracao` aceita de 90 a 3600 s e tem padrão de 120 s.

`falha: "transporte_travado"` — As unidades ainda avançam, mas as alavancas não transmitem o vai-um.

## Usos em vídeo

1. Como a calculadora soma uma unidade? Siga a manivela, a transmissão e a primeira roda.
2. Como o vai-um atravessa duas ordens? Veja as duas alavancas agirem em sequência na passagem de 099 para 100.
3. Por que o resultado fica errado se o transporte travar? Compare as três janelas na virada.

## Cuidados de uso

Leia da direita para a esquerda, começando pelas unidades. Cada tambor tem dez faixas geométricas de cor e posição. Sobreponha os algarismos na edição.

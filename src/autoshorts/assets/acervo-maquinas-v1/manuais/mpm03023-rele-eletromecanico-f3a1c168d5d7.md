# M023 · Relé eletromecânico em corte

Modelo procedural em corte para **Engenharia em 3D**.

## Partes

- `base` · Base e tampa translúcida de proteção.
- `bobina` · Enrolamento de comando e seus terminais.
- `nucleo` · Núcleo ferromagnético que concentra o campo.
- `armadura` · Alavanca atraída ao energizar a bobina.
- `contatos` · Par móvel e fixo com pequena faísca de comutação.
- `circuito_comando` · Trajeto do circuito de comando.
- `circuito_carga` · Trajeto independente da carga e sua lâmpada.
- `indicador` · Ponteiro do comando e testemunho de atração.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'contato_preso'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como uma corrente de comando fecha outro circuito? Mostre a bobina e a armadura.
- Por que a lâmpada só acende quando o contato fecha? Siga os dois caminhos.
- O que ocorre se o contato prender? Compare o estado da lâmpada com a bobina desligada.

## Cuidados

As partículas indicam os dois circuitos. O arco elétrico é ilustrativo e breve.

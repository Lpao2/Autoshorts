# M020 · Aspersor de impacto

Modelo procedural em corte para **Campo em Camadas**.

## Partes

- `base` · Plataforma de corte com solo e tubo de alimentação.
- `registro` · Registro com volante que muda a vazão.
- `corpo` · Coluna e corpo rotativo em meia casca.
- `bocal` · Bico e defletor do jato.
- `braco` · Braço de impacto com pá, mola e batente.
- `jato` · Arco de gotas que sai do bocal.
- `solo` · Área molhada que acompanha o alcance.
- `indicador` · Ponteiro de alcance relativo.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'jato_fraco'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que o aspersor avança aos pulos? Enquadre o braço batendo no batente.
- O que muda quando fecha o registro? Diminua `comando` e compare o arco.
- Até onde a água chega? Mostre o setor molhado de cima.

## Cuidados

A altura do jato foi concentrada na maquete para mostrar bico, gotas e solo no mesmo quadro.

# M056 · Tear de cartões perfurados em corte

Modelo procedural em corte para **Cronosfera**.

## Partes

- `base` · Berço verde-petróleo e sapatas.
- `estrutura` · Pórtico de madeira e ferragens, com abertura frontal amarela.
- `cartoes` · Cadeia de cartões com perfurações que selecionam a urdidura.
- `leitor` · Tambor e fileira de agulhas que leem o cartão.
- `ganchos` · Seleção mecânica ligada aos fios da urdidura.
- `urdidura` · Fios longitudinais que abrem a passagem da trama.
- `lancadeira` · Peça de madeira que leva a bobina de um lado para o outro.
- `batente` · Pente móvel que junta uma passagem de trama ao tecido.
- `tecido` · Faixa tecida que avança sobre o rolete de saída.
- `indicador` · Ponteiro da quantidade relativa de fios selecionados.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O cartão avança, as agulhas selecionam os ganchos, os fios abrem e a lançadeira atravessa. A cada passagem o pente bate a trama. Em `falha: "cartao_travado"`, o ciclo para no cartão. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como um cartão vira um desenho? Compare os furos com os fios que sobem.
- Para que serve a lançadeira? Veja a bobina atravessar a abertura entre os fios.
- Por que há um pente? Mostre o batente encostando cada nova trama no tecido.

## Cuidados

A seleção e a largura são ilustrativas. Os cartões têm furos de verdade no modelo.

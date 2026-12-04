# M039 · Autoclave de enlatados em corte

Modelo procedural em corte para **Prato Limpo**.

## Partes

- `base` · Berços do vaso e travessas de apoio.
- `vaso` · Câmara de pressão com a parede frontal cortada e contorno amarelo.
- `porta` · Tampa circular, dobradiça e anel com fechos.
- `cesto` · Gaiola perfurada com rodas sobre os trilhos.
- `latas` · Recipientes com tampa e nervuras, arrumados em dois níveis.
- `admissao` · Coletor, registro de entrada e distribuidor de vapor.
- `dreno` · Linha baixa para o condensado e válvula de descarga.
- `manometro` · Ponteiro que acompanha a pressão na câmara.
- `termometro` · Ponteiro da temperatura indicativa.
- `vapor` · Partículas que mostram a entrada e a dispersão do vapor.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O cesto avança para dentro da câmara, a circulação de vapor começa e os dois ponteiros sobem. Em `falha: "perda_pressao"`, o manômetro indica pressão baixa e o vapor escapa pelo ramal de descarga. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o calor chega a todas as latas? Veja a distribuição de vapor em torno do cesto.
- Por que a tampa é tão robusta? Mostre a dobradiça, os fechos e o manômetro.
- O que o dreno remove? Acompanhe a parte baixa do vaso durante o ciclo.

## Cuidados

A animação comprime um ciclo e usa escalas ilustrativas.

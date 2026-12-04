# M024 · Embreagem em corte

Modelo procedural em corte para **Motor Aberto**.

## Partes

- `base` · Berço, mancais e apoio do pedal.
- `carcaca` · Meia campana com aro de corte.
- `volante` · Volante do motor e dentes da cremalheira.
- `disco` · Disco de atrito estriado no eixo de saída.
- `plato` · Prato de pressão e diafragma com dedos visíveis.
- `garfo` · Garfo e colar de desengate.
- `pedal` · Pedal articulado que aciona o garfo.
- `indicador` · Ponteiros de rotação de entrada e saída.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`, com a opção `acoplado`, `desacoplado`. Selecione `falha: 'patinagem'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o motor transmite giro? Mostre o disco prensado entre volante e platô.
- O que muda ao pisar? Acompanhe pedal, garfo e diafragma.
- Como aparece a patinagem? Compare os dois ponteiros e as marcas nos eixos.

## Cuidados

O conjunto foi aberto na parte superior. A distância de desengate foi ampliada para leitura.

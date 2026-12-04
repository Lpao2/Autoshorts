# M055 · Prensa de tipos móveis em corte

Modelo procedural em corte para **Cronosfera**.

## Partes

- `base` · Estrado verde-petróleo com calços e trilhos.
- `estrutura` · Montantes de madeira com ferragens e travessa do fuso.
- `fuso` · Parafuso helicoidal com barra de manobra em latão.
- `platina` · Placa de pressão que desce acionada pelo fuso.
- `carro` · Mesa deslizante que traz a forma para baixo da platina.
- `rama` · Moldura com tipos metálicos em relevo e cunhas de aperto.
- `tinteiros` · Bolas de entintar, cabos e bandeja.
- `folha` · Papel sobre quadro articulado, com linhas impressas abstratas.
- `indicador` · Ponteiro da posição da platina.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O carro entra após o entintamento. A platina baixa e o quadro abre mostrando a folha marcada. Em `falha: "curso_interrompido"`, a platina fica acima da folha. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que torna o tipo móvel? Mostre os blocos que se encaixam na rama.
- Como a barra se transforma em pressão? Observe a rotação do fuso e a descida da platina.
- Quando a impressão fica visível? Acompanhe a folha abrindo após a subida da platina.

## Cuidados

Os tipos e as linhas são formas abstratas. O mecanismo foi disposto em corte para mostrar a sequência.

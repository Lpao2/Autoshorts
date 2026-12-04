# Torrador de café

`MPM03145TorradorCafeV1` · Prato Limpo

Torrador de café com tambor horizontal aberto, queima indireta demonstrativa e resfriador circular após a descarga.

## Partes

- `base` — Berço do torrador.
- `moega` — Funil de entrada dos grãos verdes.
- `tambor` — Câmara cilíndrica em corte.
- `revolvedor` — Eixo e aletas que tombam os grãos.
- `queimador` — Módulo térmico na parte inferior.
- `comporta` — Portinhola e calha de descarga.
- `graos` — Grãos antes e depois da torra.
- `resfriador` — Bandeja perfurada com pás.
- `indicador` — Mostrador de evolução da torra.
- `calor` — Pulsos de ar quente.
- `ar` — Pulsos de ar frio.

## Movimentos e controles

O tambor tomba os grãos, as correntes quentes circulam, a cor dos grãos escurece e a portinhola libera a batelada para as pás do resfriador.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "queimador_apagado"` — A chama apaga e o ciclo fica em repouso, com o indicador baixo.

## Usos em vídeo

1. Por que o tambor gira? Mostre as aletas erguendo e derrubando os grãos.
2. Como a torra muda a cor? Compare o início e o fim da batelada.
3. Por que o café vai para uma bandeja? Siga os grãos na saída e as pás do resfriador.

## Cuidados

A mudança de cor é qualitativa. Os pulsos laranja mostram calor e os azuis mostram ar frio.

# Corte a laser CNC

`MPM03126CorteLaserCncV1` · Fábrica Aberta

Mesa de aletas com pórtico CNC e cabeçote em corte. Um recorte oval na chapa deixa visíveis o caminho da ferramenta e o ponto de foco.

## Partes

- `base` — Estrado e apoios nos cantos.
- `grelha` — Fileira de aletas que suporta a chapa.
- `chapa` — Chapa de trabalho com trajetória e recorte progressivo.
- `portal` — Travessa que corre sobre os trilhos laterais.
- `carro` — Carrinho com guias e cabeamento.
- `cabecote` — Corpo aberto, lente e bico.
- `gaveta` — Bandeja de recolhimento abaixo das aletas.
- `indicador` — Leitura do progresso do corte.
- `fluxo` — Feixe focalizado e faíscas.

## Movimentos e controles

O pórtico e o carro cruzam dois eixos, o bico acompanha a superfície e as faíscas descem pela grelha. O contorno avança até liberar o recorte.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "feixe_interrompido"` — O carro continua o percurso com o facho apagado, a chapa fica inteira e as faíscas somem.

## Usos em vídeo

1. Como o CNC contorna a peça? Siga o carro em dois eixos.
2. Onde o laser se concentra? Observe o segmento afunilado entre a óptica e a chapa.
3. Por que há aletas sob a chapa? Acompanhe as faíscas passando pelas frestas até a gaveta.

## Cuidados

O trajeto, os clarões e a chapa são estilizados para leitura em vídeo. O mostrador indica o avanço no contorno.

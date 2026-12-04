# Colhedora de café

`MPM03138ColhedoraCafeV1` · Colheita 3D

Colhedora que cavalga a linha de cafeeiros. O túnel aberto expõe as varetas vibratórias, as lâminas recolhedoras e a esteira de descarga.

## Partes

- `base` — Piso e faixa da linha de cultivo.
- `rodas` — Pneus altos que ladeiam a linha.
- `portico` — Chassi que cavalga o cafeeiro.
- `cafeeiro` — Planta com frutos junto às varetas.
- `varetas` — Hastes montadas em tambores vibratórios.
- `recolhedores` — Lâminas que fecham os lados do caule.
- `esteira` — Transportador inclinado de frutos.
- `descarga` — Bandeja de recebimento.
- `frutos` — Frutos que caem e seguem na esteira.
- `indicador` — Mostrador da vibração.

## Movimentos e controles

As varetas oscilam de encontro aos galhos, frutos caem nas lâminas e a esteira os leva ao recipiente. As lâminas retomam a posição após a passagem do caule.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "varetas_paradas"` — As varetas, o recolhimento e o transporte param. O ponteiro fica no repouso.

## Usos em vídeo

1. O que derruba os frutos? Mostre as varetas vibrando nos ramos.
2. Por que os frutos não caem no chão? Aproximam-se as lâminas em torno do caule.
3. Como o café sai da colhedora? Siga as taliscas até a bandeja.

## Cuidados

As plantas e frutos foram ampliados para que se acompanhe a queda até o recolhimento.

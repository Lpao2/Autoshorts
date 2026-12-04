# Catraca de metrô

`MPM03143CatracaMetroV1` · Cidade por Dentro

Catraca de tripé com leitor inclinado e metade da coluna aberta. Um cartão liso aproxima-se do validador e aciona a liberação.

## Partes

- `base` — Soleira e pés da coluna.
- `coluna` — Carcaça seccionada com bordas do corte.
- `validador` — Leitor inclinado com antena e luz de retorno.
- `cartao` — Cartão liso em aproximação.
- `solenoide` — Bobina que recolhe o pino.
- `trava` — Pino, mola e disco de indexação.
- `bracos` — Tripé responsável pela passagem.
- `indicador` — Sinais de autorização e espera.
- `fluxo` — Pulsos entre cartão, leitor e solenoide.

## Movimentos e controles

O cartão se aproxima, o solenoide recolhe o bloqueador, o tripé avança um terço de volta e a mola devolve a trava ao disco.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "acesso_negado"` — O leitor sinaliza retenção, o pino fica engrenado e os braços permanecem parados.

## Usos em vídeo

1. Como a catraca reconhece a aproximação? Veja o cartão chegando ao leitor.
2. O que libera a rotação? Enquadre o pino recolhendo.
3. Por que a catraca para depois de uma passagem? Mostre o disco encostando na próxima posição.

## Cuidados

O cartão é um adereço genérico. A sequência representa somente a lógica visual de validação e passagem.

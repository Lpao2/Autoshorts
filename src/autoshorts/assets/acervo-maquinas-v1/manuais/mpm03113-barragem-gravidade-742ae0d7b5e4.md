# Barragem de gravidade

`MPM03113BarragemGravidadeV1` · Estrutura Viva

A barragem aparece em seção, entre reservatório e bacia de dissipação, com setas no corte.

## Partes

- `base` — Berço e corte da fundação.
- `fundacao` — Camadas de rocha sob o corpo da barragem.
- `barragem` — Seção espessa de concreto, com face inclinada a jusante.
- `reservatorio` — Lâmina d'água e limnímetro aberto do lado de montante.
- `comporta` — Comporta vertical com guias e haste.
- `vertedouro` — Crista, calha e degraus por onde a água passa.
- `jusante` — Bacia de dissipação e blocos no pé do vertedouro.
- `indicador` — Ponteiro que relaciona a leitura ao nível de montante.
- `fluxo` — Setas de pressão e representação do peso próprio.
- `agua` — Pulsos no vertedouro e na bacia.

## Movimentos e controles

A lâmina varia, as setas crescem com a coluna de água, a comporta sobe e o fluxo desce os degraus. O ponteiro acompanha o nível.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "comporta_travada"` — A comporta fica fechada, a leitura de nível sobe e o fluxo pelo vertedouro para.

## Usos em vídeo

1. Onde a água empurra mais? Compare as três setas em alturas diferentes.
2. Como a barragem resiste? Veja a base larga e a seta vertical do peso.
3. Por onde sai o excesso? Abra a comporta e siga a água pela bacia de dissipação.

## Cuidados

As setas indicam distribuição, sentido e peso próprio de forma qualitativa. As proporções representam uma seção didática.

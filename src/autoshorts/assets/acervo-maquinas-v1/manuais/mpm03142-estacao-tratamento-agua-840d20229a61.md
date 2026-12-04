# Estação de tratamento de água

`MPM03142EstacaoTratamentoAguaV1` · Cidade por Dentro

Estação de água em quatro estágios sobre a mesma bancada, com floculação, decantação, filtração e desinfecção. As paredes frontais abertas mostram o nível e as camadas.

## Partes

- `base` — Plataforma que sustenta as bacias.
- `entrada` — Tubo que alimenta a primeira câmara.
- `floculador` — Bacia com agitador de pás.
- `decantador` — Tanque de sedimentação com raspador e vertedouro.
- `filtro` — Câmara com camadas filtrantes.
- `cloracao` — Dosador e chicanas do tanque de contato.
- `indicador` — Mostrador qualitativo de fluxo.
- `agua` — Níveis e pulsos de água ao longo do processo.
- `fluxo` — Flocos na água e pulsos do dosador.

## Movimentos e controles

O agitador gira devagar, os flocos crescem e sedimentam, a água passa pelas camadas do filtro e o dosador pulsa no contato com cloro.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "agitador_parado"` — O agitador e o dosador param e o indicador mostra a interrupção do processo.

## Usos em vídeo

1. Por que a água é agitada devagar? Observe o crescimento dos flocos no primeiro tanque.
2. Onde a sujeira decanta? Siga os flocos descendo abaixo do vertedouro.
3. Como as últimas etapas se distinguem? Compare a passagem pelo filtro e o percurso entre chicanas.

## Cuidados

Cores e pulsos ilustram etapas qualitativas. O modelo não especifica dosagens nem atesta potabilidade.

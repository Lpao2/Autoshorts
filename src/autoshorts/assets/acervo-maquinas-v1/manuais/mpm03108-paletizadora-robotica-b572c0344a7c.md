# Paletizadora robótica

`MPM03108PaletizadoraRoboticaV1` · Fábrica em Movimento

A célula reúne esteira de caixas, braço articulado de dois elos, pinça e palete desmontado em camadas.

## Partes

- `base` — Base e berços da linha de paletização.
- `esteira` — Chassi, roletes e faixa transportadora.
- `caixas_entrada` — Volumes chegando ao ponto de coleta.
- `coluna` — Pedestal, motor e apoio do ombro.
- `braco` — Dois elos articulados entre ombro e punho.
- `garra` — Cabeçote com duas mandíbulas móveis.
- `caixa_transportada` — Volume que o braço recolhe e deposita.
- `palete` — Estrado que recebe duas camadas de caixas.
- `indicador` — Sensor de presença com lâmpada e corpo em corte.

## Movimentos e controles

A esteira gira, o braço coordena ombro e cotovelo, e a garra fecha e abre nos pontos de transferência. A luz acompanha a presença de caixa.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "caixa_ausente"` — A esteira e o braço seguem a sequência a vazio, com a luz de presença apagada.

## Usos em vídeo

1. O que decide o ponto de pega? Mostre a caixa chegando ao sensor e a garra fechando.
2. Como a caixa se mantém nivelada? Siga o punho durante o arco do braço.
3. Como surge a segunda camada? Acompanhe os quatro destinos alternados no palete.

## Cuidados

O ciclo reinicia o palete após quatro caixas. A cinemática é ilustrativa.

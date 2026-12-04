# Máquina de sorvete

`MPM03146MaquinaSorveteV1` · Prato Limpo

Máquina de sorvete expresso seccionada. O reservatório está acima do cilindro refrigerado, com raspador e alavanca visíveis.

## Partes

- `base` — Berço da máquina.
- `carcaca` — Moldura estrutural aberta.
- `reservatorio` — Depósito superior para a mistura.
- `congelador` — Camisa fria do cilindro em corte.
- `raspador` — Eixo helicoidal que raspa a parede.
- `compressor` — Conjunto de refrigeração mostrado abaixo do cilindro.
- `entrada_ar` — Bobina e bocal de entrada de ar.
- `bico` — Válvula com alavanca e saída.
- `porcao` — Copo e espiral de sorvete.
- `indicador` — Mostrador de passagem.
- `ar` — Pulsos de incorporação no cilindro.

## Movimentos e controles

O raspador gira e remove as camadas frias da parede. Pulsos azuis representam ar incorporado. Quando a alavanca baixa, o sorvete sai e a espiral cresce.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "mistura_bloqueada"` — O raspador e o enchimento param. A leitura recua.

## Usos em vídeo

1. Por que a mistura não congela só na parede? Veja o raspador descolar a camada fria.
2. Onde entra o ar? Siga os pulsos chegando ao cilindro.
3. Como sai a porção? Observe a alavanca acionar a válvula e a espiral crescer.

## Cuidados

Os pulsos de ar são didáticos e a porção reinicia ao fim de cada ciclo.

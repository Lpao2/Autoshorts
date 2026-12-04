# Forno rotativo de cimento

`MPM03130FornoRotativoCimentoV1` · Do Fundo da Terra

Forno de clínquer em meio corte, inclinado sobre roletes e com revestimento refratário aparente. A alimentação entra pelo lado elevado e o queimador atua pelo lado baixo.

## Partes

- `base` — Berço e apoios da linha.
- `entrada` — Funil e conduto de alimentação do lado alto.
- `tambor` — Meia casca inclinada com refratários expostos.
- `roletes` — Apoios e aros de rodagem.
- `acionamento` — Coroa segmentada, pinhão e motor.
- `queimador` — Bocal fixo e alimentação pelo lado baixo.
- `descarga` — Coifa em corte e calha do clínquer.
- `indicador` — Leitura térmica qualitativa.
- `fluxo` — Grãos ao longo do forno e chama em contracorrente.

## Movimentos e controles

O casco aparece por dentro com a abertura voltada para a câmera, enquanto roletes e coroa entram em rotação e grãos tombam e avançam. A chama pulsa em contracorrente e o material muda de cor até a descarga.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "queimador_apagado"` — A chama desaparece, o termômetro baixa e os grãos passam com a cor da alimentação.

## Usos em vídeo

1. Por que o tubo é inclinado? Observe o avanço dos grãos entre a entrada e a descarga.
2. Onde o calor atua? Compare a chama entrando com o sentido do material.
3. Onde o clínquer sai? Siga os grãos quentes até a calha.

## Cuidados

As cores indicam regiões do processo. A meia casca fixa é um recurso de corte e as nervuras internas em movimento representam a rotação.

# Trator em corte

`MPM03139TratorCorteV1` · Colheita 3D

Trator agrícola seccionado com motor, transmissão e engate traseiro de três pontos expostos. A saída de potência é visível atrás do câmbio.

## Partes

- `base` — Berço da demonstração.
- `rodas` — Rodas dianteiras e traseiras com ressaltos.
- `chassi` — Capô seccionado, plataforma e arco de proteção.
- `motor` — Bloco aberto com três pistões e virabrequim.
- `embreagem` — Discos de acoplamento.
- `cambio` — Pares de engrenagens visíveis.
- `tomada` — Eixo traseiro estriado.
- `hidraulico` — Cilindro e linha do levantador.
- `engate` — Dois braços inferiores e terceiro ponto.
- `indicador` — Ponteiro de posição do engate.
- `oleo` — Pulsos no circuito hidráulico.

## Movimentos e controles

Os pistões e o virabrequim trabalham, a embreagem aproxima os discos, o câmbio transmite o giro e a tomada de força o leva à traseira. O cilindro levanta os braços do engate.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "embreagem_aberta"` — A embreagem fica aberta, o motor gira e a transmissão deixa de levar movimento à tomada e às rodas.

## Usos em vídeo

1. Como o câmbio recebe movimento? Siga o virabrequim, os discos e os primeiros pinhões.
2. Para que serve a tomada de força? Mostre sua rotação na traseira.
3. Como o implemento sobe? Observe o cilindro e os três pontos do engate.

## Cuidados

Pistões, pinhões e engate estão reunidos em um recorte demonstrativo. O conjunto traseiro usa dois braços inferiores e um elo superior.

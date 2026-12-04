# Turbocompressor em corte

**M03.092 · Motor Aberto** · `MPM03092TurbocompressorCorteV1`

Turbocompressor de motor em corte com as duas volutas, o eixo comum e a válvula de desvio dos gases.

## Peças e efeitos

- `base` — Apoio inferior do conjunto.
- `coletor_quente` — Bocal que leva gases de escape à voluta quente.
- `voluta_quente` — Carcaça de geometria espiral que guia os gases até a turbina.
- `turbina` — Roda acionada pelos gases de escape.
- `eixo` — Eixo compartilhado, colares e mancal central.
- `voluta_fria` — Carcaça que recolhe o ar pressurizado.
- `compressor` — Roda que acelera o ar da admissão.
- `admissao` — Entrada axial na face do compressor.
- `descarga` — Saída tangencial de ar comprimido.
- `valvula_alivio` — Atuador e portinhola que desviam parte do escape.
- `indicador` — Ponteiro que acompanha a pressão de admissão.
- `fluxo` — Partículas quentes em laranja e frias em azul.

## Movimentos e controles

O escape gira a turbina e o mesmo eixo gira o compressor. Na parte alta do ciclo, a haste abre a válvula de alívio, parte do escape passa pelo desvio e o manômetro reduz. Em falha a válvula fica aberta e a pressão diminui.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'alivio_aberto'` para o defeito descrito acima.

## Pautas

1. Como o escape comprime o ar fresco? Mostre as duas rodas e a união pelo eixo.
2. Por onde entra e sai o ar frio? Siga a entrada axial e a descarga tangencial do compressor.
3. O que a válvula de alívio faz? Compare o fluxo de escape pela turbina com o caminho de desvio.

## Cuidados de uso

A leitura de pressão e as cores de fluxo são qualitativas. Enquadre pelo lado +Z para mostrar o corte.

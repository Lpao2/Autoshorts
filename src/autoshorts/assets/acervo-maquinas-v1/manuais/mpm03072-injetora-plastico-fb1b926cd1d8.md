# M072 · Injetora de plástico com rosca e molde em corte

Injetora horizontal que plastifica grânulos com uma rosca e injeta o polímero em um molde bipartido. O recorte frontal acompanha a peça até a calha. Modelo para **Fábrica Aberta**.

## Partes

- `base` · Chassi com painéis ventilados e postes do conjunto de fechamento.
- `funil` · Funil aberto e garganta por onde entram os grânulos.
- `motor` · Acionamento aletado e luva que transmite giro à rosca.
- `rosca` · Rosca helicoidal que gira e avança no cilindro.
- `cilindro` · Meia camisa com bordas de corte amarelas.
- `aquecimento` · Quatro resistências externas que mudam de cor com o ciclo.
- `bico` · Bico cônico que liga o cilindro à entrada do molde.
- `molde_fixo` · Placa e inserto fêmea que recebem a injeção.
- `molde_movel` · Placa móvel com núcleo, que recua para abrir espaço.
- `extrator` · Haste e pinos que empurram a peça para fora.
- `calha` · Guia inclinada que recebe a peça e a traz para a frente.
- `peca` · Tampa nervurada moldada, visível na abertura e na ejeção.
- `indicador` · Mostrador de pressão relativa durante a injeção.
- `fluxo` · Grânulos e polímero aquecido, fora dos alvos de câmera.

## Movimentos e controles

`ligado` aciona o ciclo e `comando` muda a cadência de 0 a 1. O molde fecha antes da injeção, a rosca avança, a placa recua e os pinos liberam a peça. `falha: 'bico_obstruido'` reduz o avanço, eleva a pressão ilustrada e impede a formação de uma nova peça. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Onde o plástico derrete? Siga os grânulos desde o funil e mostre o cilindro, a rosca e as resistências.
- Por que o molde fecha antes da injeção? Acompanhe a placa móvel e o ponteiro de pressão.
- O que tira a tampa do molde? Mostre os pinos de ejeção e a queda na calha.

## Cuidados

Use +Z para ver a rosca e o molde ao mesmo tempo. As fases de resfriamento e dosagem foram comprimidas para demonstração e o manômetro usa escala relativa.

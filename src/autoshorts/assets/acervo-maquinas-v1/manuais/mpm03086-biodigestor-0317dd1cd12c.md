# M086 · Biodigestor rural em corte

Modelo procedural em corte para **Campo em Camadas**.

## Partes

- `base` · Estrado e fundações do biodigestor e do gasômetro.
- `alimentacao` · Moega curta com rosca de alimentação em corte.
- `digestor` · Tanque fechado com cúpula, aberto na frente para mostrar o processo.
- `agitador` · Eixo com pás que misturam o substrato.
- `biomassa` · Leito com formas que representam a atividade dos microrganismos.
- `linha_gas` · Duto que sai do topo da cúpula e leva gás ao reservatório.
- `gasometro` · Campânula móvel com guias e cuba de vedação.
- `digestato` · Vertedor e bocal da fração líquida residual.
- `indicador` · Ponteiro que acompanha a posição da campânula.
- `fluxo` · Porções de alimentação, bolhas de gás e partículas do digestato.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A alimentação entra, as bolhas sobem na cúpula e o gás eleva a campânula. Em `falha: "gas_baixo"`, o fluxo de gás diminui e a campânula permanece mais baixa. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- De onde vem o biogás? Mostre o substrato, a biomassa e as bolhas que sobem.
- Como o gás é armazenado? Siga o duto até a campânula e compare suas alturas.
- O que acontece com o resíduo? Acompanhe a saída de digestato na parte baixa.

## Cuidados

As formas da biomassa, as alturas e os tempos são ilustrativos.

# Colhedora de algodão

`MPM03137ColhedoraAlgodaoV1` · Colheita 3D

Colhedora com cabeçote de fusos seccionado, desfibradores e duto aberto até o cesto superior.

## Partes

- `base` — Berço da demonstração.
- `rodas` — Pneus com ressaltos e cubos visíveis.
- `cabine` — Posto de condução acima do cabeçote.
- `algodao` — Linha de plantas com capulhos abertos.
- `cabecote` — Guias que conduzem as plantas aos fusos.
- `fusos` — Tambor com fusos cônicos em diferentes níveis.
- `desfibradores` — Discos que retiram a pluma dos fusos.
- `ventoinha` — Rotor que impulsiona ar pelo duto.
- `duto` — Condutor seccionado que leva a pluma ao cesto.
- `cesto` — Gaiola alta onde os tufos se acumulam.
- `pluma` — Tufos em trânsito do capulho ao cesto.
- `indicador` — Mostrador de carga da ventoinha.
- `ar` — Pulsos de ar no transporte.

## Movimentos e controles

O tambor apresenta fusos giratórios à planta, os discos desfibradores retiram a pluma, a ventoinha a aspira e os tufos entram no cesto. O ponteiro indica a carga de ar.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "duto_obstruido"` — O cabeçote para, os tufos ficam retidos e a leitura de ar cai.

## Usos em vídeo

1. Como se tira a pluma da planta? Veja os fusos cônicos girando ao tocar os capulhos.
2. Como a pluma sai do fuso? Mostre o encontro com os discos desfibradores.
3. Para onde vai a pluma solta? Siga os tufos pelo duto e mostre a entrada do cesto.

## Cuidados

A sequência foi desacelerada para mostrar a transferência da pluma. Os discos representam os removedores de pluma.

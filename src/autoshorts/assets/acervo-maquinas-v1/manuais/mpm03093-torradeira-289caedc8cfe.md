# Torradeira

**M03.093 · Eureca Rápida** · `MPM03093TorradeiraV1`

Torradeira de duas fendas em corte, com o carro do pão guiado por uma mola e liberado por um termostato bimetálico.

## Peças e efeitos

- `base` — Apoio isolante com pés de borracha.
- `carcaca` — Parede traseira, laterais e aros de corte.
- `fendas` — Guias superiores que mantêm as fatias alinhadas.
- `resistencias` — Fios resistivos apoiados em placas isolantes.
- `pao` — Duas fatias com crosta e miolo modelados.
- `elevador` — Carro, mola e alavanca que movimentam as fatias.
- `bimetal` — Lâmina de dois metais que se curva com calor.
- `trava` — Lingueta que prende o carro até a liberação térmica.
- `bandeja` — Gaveta coletora de migalhas.
- `indicador` — Mostrador qualitativo de aquecimento.

## Movimentos e controles

O carro desce, as resistências aquecem e a lâmina bimetálica se curva. Quando o contato abre, a trava libera o carro e a mola faz o pão subir. Em trava presa o aquecimento corta e o pão permanece no fundo. O indicador acompanha o calor.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'trava_presa'` para o defeito descrito acima.

## Pautas

1. Como o calor chega às fatias? Abra a fenda e compare as duas faces irradiadas.
2. O que aciona a subida do pão? Aproxime a câmera da lâmina curvada, da trava e da mola.
3. Como é o ciclo após o corte? Mostre o brilho baixando enquanto o pão sobe.

## Cuidados de uso

O mecanismo representa uma torradeira didática com comando térmico por bimetal. Enquadre pelo lado +Z para mostrar o corte.

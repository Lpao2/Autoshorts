# Turbina Pelton

**M03.091 · Energia em Giro** · `MPM03091TurbinaPeltonV1`

Turbina de impulsão com roda de conchas duplas, bico tangencial, eixo e calha de água em corte.

## Peças e efeitos

- `base` — Berço para a roda, o bico e a calha.
- `carcaca` — Proteção posterior da roda com borda frontal em corte.
- `roda` — Coroa com conchas duplas e crista divisora em cada par.
- `eixo` — Eixo solidário à roda que transmite a rotação.
- `mancal` — Apoio do eixo, com nervuras e flanges.
- `bico` — Injetor convergente que aponta para a tangente da coroa.
- `agulha` — Êmbolo regulador que abre e fecha a passagem.
- `calha` — Coletor inferior que recebe a água desviada.
- `indicador` — Mostrador de rotação.
- `jato` — Pulsos do jato antes das conchas.
- `agua` — Pulsos dos dois ramos de descarga.

## Movimentos e controles

O injetor retira a agulha, o jato cresce e acelera a roda e seu eixo. As conchas dividem o jato em dois. O indicador acompanha a rotação. Em obstrução a roda para e o jato desaparece.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'bico_obstruido'` para o defeito descrito acima.

## Pautas

1. Onde o jato acerta? Mostre o encontro tangencial abaixo do eixo.
2. Por que as conchas têm duas metades? Enquadre a crista central separando os dois rastros de água.
3. Como se regula a potência? Observe a mudança de curso da agulha e a leitura no mostrador.

## Cuidados de uso

A escala entre diâmetros e vazão é ilustrativa. Enquadre pelo lado +Z para mostrar o corte.

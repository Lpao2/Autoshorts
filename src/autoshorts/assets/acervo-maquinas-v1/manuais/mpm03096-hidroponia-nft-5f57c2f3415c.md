# Hidroponia NFT

**M03.096 · Campo em Camadas** · `MPM03096HidroponiaNftV1`

Bancada NFT com duas canaletas inclinadas, plantas, raízes visíveis e recirculação para o reservatório.

## Peças e efeitos

- `base` — Apoio do reservatório e das duas bancadas.
- `suportes` — Cavaletes que mantêm a queda das canaletas.
- `canaletas` — Leitos inclinados e abertos para mostrar o filme.
- `cultivo` — Folhas e vasos vazados nos leitos superiores.
- `raizes` — Raízes que tocam o filme nutritivo.
- `reservatorio` — Tanque de solução com nível visível.
- `bomba` — Impulsor que eleva a solução.
- `alimentacao` — Tubulação entre a bomba e a entrada alta.
- `retorno` — Linha que recolhe o líquido nas saídas baixas.
- `indicador` — Ponteiro da circulação no circuito.
- `agua` — Filme nutritivo e pulsos de alimentação e retorno.

## Movimentos e controles

O rotor bombeia solução até a entrada alta e o filme fino passa sob as raízes. O retorno cai no reservatório, cujo nível alimenta o indicador. Com a bomba parada, o filme escoa, o rotor para e a leitura recua.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'bomba_parada'` para o defeito descrito acima.

## Pautas

1. Por que a canaleta é inclinada? Siga a película da entrada alta até a ponta mais baixa.
2. As raízes ficam mergulhadas? Mostre o filme raso sob as raízes.
3. Para onde a solução volta? Siga as duas saídas, o reservatório e a bomba.

## Cuidados de uso

A espessura do filme e as dimensões das raízes são ampliadas para a leitura em vídeo. Enquadre pelo lado +Z para mostrar o corte.

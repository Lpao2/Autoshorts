# M047 · Vagonete voxel com desvio

Um vagonete aberto recebe minério de uma moega e atravessa um aparelho de mudança de via para escolher entre dois destinos. Modelo para **Tropa Pixel**.

## Partes

- `base` · Corte em camadas do leito com o berço verde-petróleo embaixo.
- `trilhos` · Via principal e ramal com travessas e trilhos de duas cores.
- `agulhas` · Lâminas móveis que fecham a rota escolhida no ponto de bifurcação.
- `alavanca` · Motor do desvio, curso da haste e ligação transversal com as agulhas.
- `moega` · Depósito em degraus com comporta de carregamento.
- `vagonete` · Caçamba aberta, rodas quadradas em camadas e minério a bordo.
- `batentes` · Amortecedores em blocos nas duas terminações do percurso.
- `indicador` · Mostrador da rota selecionada e de via bloqueada.

## Movimentos e controles

A comporta alimenta a caçamba, as rodas acompanham o avanço e a haste encosta as agulhas na rota do ciclo. `falha: 'desvio_travado'` para o vagonete antes da junção, mostra a haste oscilando e acende o indicador vermelho. `ligado` habilita o ciclo e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o carro escolhe a saída? Mostre as agulhas encostando antes da passagem.
- De onde vem o minério? Mostre a descarga da moega dentro da caçamba.
- Onde o carro para quando o desvio trava? Acompanhe a aproximação até o aviso vermelho.

## Cuidados

As curvas e as rodas são escalonadas pela grade. As duas vias representam destinos conceituais de uma mesma linha.

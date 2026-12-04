# M048 · Ponte levadiça voxel com contrapeso

Ponte de folha única sobre um canal, com o poço do contrapeso aberto em +Z e correntes visíveis nas duas laterais. Modelo para **Tropa Pixel**.

## Partes

- `base` · Berço verde-petróleo sob as duas margens.
- `canal` · Margens de pedra em fiadas com o vão de navegação no centro.
- `acessos` · Trechos fixos de pista e soleiras amarelas nos encontros.
- `pivo` · Mancais da articulação no encontro esquerdo.
- `tabuleiro` · Folha móvel em degraus com bordas amarelas e guarda-corpo.
- `contrapeso` · Placas suspensas pelo braço posterior da folha, abaixo da pista.
- `correntes` · Dois ramais de elos entre o guincho e a folha.
- `guincho` · Pórtico e tambor abertos para mostrar a passagem dos elos.
- `barco` · Embarcação em blocos que cruza o vão com a folha elevada.
- `indicador` · Mostrador de ponte fechada, elevada ou travada.

## Movimentos e controles

A corrente encurta e o tabuleiro sobe enquanto as placas do contrapeso descem. A embarcação passa durante a pausa superior. `falha: 'corrente_travada'` imobiliza a folha entre as duas posições, segura o barco antes do vão e ativa a janela vermelha. `ligado` habilita o ciclo e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o tabuleiro abre espaço para navegação? Compare o vão fechado com a passagem do barco.
- Onde fica a massa que ajuda a levantar a folha? Mostre o braço e o poço em corte.
- O que muda quando a corrente trava? Mostre o movimento interrompido e o alerta.

## Cuidados

A inclinação é rasterizada em células de 0,1 m. A travessia e as manobras das correntes são demonstrações conceituais.

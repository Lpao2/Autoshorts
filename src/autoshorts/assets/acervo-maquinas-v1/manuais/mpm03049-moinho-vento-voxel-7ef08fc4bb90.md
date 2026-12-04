# M049 · Moinho de vento voxel em corte

Moinho com quatro pás claras, transmissão dentada aberta e duas mós empilhadas ao lado da tremonha de grãos. Modelo para **Tropa Pixel**.

## Partes

- `base` · Berço verde-petróleo sob o piso de trabalho.
- `carcaca` · Oficina em madeira e pedra, com telhado escalonado e abertura frontal amarela.
- `pas` · Quatro pás feitas de células da grade que mudam de posição conforme o vento.
- `eixo` · Eixo horizontal com mancais e marca de rotação, mais o veio vertical que desce à mó.
- `engrenagens` · Par dentado e coroa que redirecionam a rotação para o veio vertical.
- `mo` · Mó superior girante sobre a mó inferior fixa.
- `tremonha` · Funil aberto com grãos e duto de alimentação da mó.
- `bica` · Saída escalonada e gaveta de farinha.
- `indicador` · Quatro janelas de ritmo e sinal vermelho de emperramento.

## Movimentos e controles

As pás giram em passos da grade, as rodas dentadas correm em sentidos opostos e a mó superior arrasta o grão para a bica. `falha: 'mo_emperrada'` interrompe a transmissão, mantém grãos na entrada e ativa o alerta vermelho. `ligado` habilita o ciclo e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o vento chega à mó? Siga o eixo horizontal, a coroa e o veio vertical.
- Por onde entram os grãos e de onde sai a farinha? Compare as partículas da tremonha e da bica.
- Como se vê que a mó emperrou? Mostre a transmissão parada, os grãos retidos e a luz vermelha.

## Cuidados

O giro é mostrado com silhuetas discretas em 0,1 m. A demonstração representa o processo de moagem em proporções didáticas.

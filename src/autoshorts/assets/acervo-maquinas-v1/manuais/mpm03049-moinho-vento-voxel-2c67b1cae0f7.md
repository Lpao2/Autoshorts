# M049 · Moinho de vento voxel em corte

Torre de moinho afunilada em pedra, com quatro pás de madeira e lona e abertura frontal para a transmissão e as mós. Modelo para **Tropa Pixel**.

## Partes

- `base` · Berço verde-petróleo sob o piso de trabalho.
- `carcaca` · Torre de pedra em fiadas, com cobertura escalonada e aro amarelo no corte frontal.
- `pas` · Quatro velas de voxels, com travessas e ripas em quadrícula e lona clara nas pontas.
- `eixo` · Eixo inclinado que sobe em direção às pás em +Z, com mancais, marca de rotação e veio vertical até a mó.
- `engrenagens` · Par de rodas dentadas e coroa horizontal que levam o giro das pás ao veio da mó.
- `mo` · Mó superior girante sobre a mó inferior fixa.
- `tremonha` · Funil aberto com grãos e duto de alimentação da mó.
- `bica` · Saída escalonada e gaveta de farinha.
- `indicador` · Quatro janelas de ritmo e sinal vermelho de emperramento.

## Movimentos e controles

As pás giram em passos da grade em torno do eixo inclinado. A roda dentada move a coroa e a mó superior gira. Os grãos entram pela tremonha e a farinha sai pela bica. `falha: 'mo_emperrada'` interrompe a transmissão, mantém grãos na entrada e ativa o alerta vermelho. `ligado` habilita o ciclo e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o vento chega à mó? Siga o eixo inclinado, a coroa e o veio vertical.
- Por onde entram os grãos e de onde sai a farinha? Compare as partículas da tremonha e da bica.
- Como se vê que a mó emperrou? Mostre a transmissão parada, os grãos retidos e a luz vermelha.

## Cuidados

O giro é mostrado com silhuetas discretas em 0,1 m. A demonstração representa o processo de moagem em proporções didáticas.

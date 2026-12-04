# Roda d’água com noria voxel

`MPM03153RodaDAguaV1` · Tropa Pixel

Noria genérica em voxels, em corte frontal. A correnteza move a própria roda que leva água para cima.

## Partes

- `base` — Berço verde-petróleo com saída sinalizada.
- `canal` — Leito baixo com margens em fiadas de pedra.
- `suportes` — Cavaletes e travessas de madeira que sustentam o eixo.
- `roda` — Aro recortado em degraus e raios móveis.
- `eixo` — Árvore quadrada e mancais protegidos em latão.
- `baldes` — Caçambas distribuídas na periferia da roda.
- `calha` — Canal elevado onde os baldes despejam.
- `indicador` — Luzes do fluxo de elevação.
- `agua` — Correnteza, volumes nos baldes e descarga.
- `comporta` — Comporta de entrada com cremalheira que regula a correnteza.

## Movimentos e controles

Os raios e as caçambas sobem pelo lado esquerdo. As caçambas entram no canal inferior, carregam água e despejam na calha alta. O indicador mostra a vazão relativa. A comporta de captação abre de acordo com o comando.

`ligado` inicia ou para a demonstração. `comando` varia o ritmo de 0 a 1. `duracao` aceita de 90 a 3600 s e tem padrão de 120 s.

`falha: "correnteza_fraca"` — A roda para, os baldes ficam vazios e o painel sinaliza falta de vazão.

## Usos em vídeo

1. Como a água move a própria roda? Observe a correnteza empurrando a parte de baixo.
2. Como a noria levanta água? Siga os baldes do canal à calha alta.
3. O que muda com correnteza fraca? Compare o movimento da roda e o painel de vazão.

## Cuidados de uso

A discretização em células de 0,1 permanece durante a animação. As caçambas são mostradas em três poses de bloco.

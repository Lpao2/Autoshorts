# Roda-gigante voxel

`MPM03155RodaGiganteVoxelV1` · Tropa Pixel

Roda-gigante com seis cabines suspensas, cavaletes traseiros e acionamento no cubo. O aro amarelo do corte frontal deixa o motor à vista.

## Partes

- `base` — Estrado verde-petróleo com borda reforçada.
- `cavaletes` — Apoios em A com sapatas, travessa e mancal fixo.
- `aro` — Dois aros em degraus, unidos pelos pinos das suspensões.
- `raios` — Raios que unem o cubo ao perímetro em fiadas de voxels.
- `pivos` — Pinos que orbitam com os aros e sustentam as cabines.
- `cabines` — Assentos suspensos que mantêm o piso na horizontal.
- `motor` — Carcaça em corte com bobinas fixas e polos móveis do rotor.
- `eixo` — Árvore central com cubo e chaveta que acompanha o giro.
- `embarque` — Plataforma com guarda-corpo e abertura para acesso às cabines.
- `indicador` — Luzes de operação, velocidade e freio.

## Movimentos e controles

Os polos do rotor mudam de posição, a chaveta acompanha o eixo e os raios arrastam os pivôs. As cabines acompanham os pivôs em translação e conservam o piso paralelo à plataforma.

`ligado` inicia ou para a demonstração. `comando` ajusta o ritmo de 0 a 1 e a quantidade de luzes acesas. A primeira luz pulsa com o giro. `duracao` aceita de 90 a 3600 s e tem padrão de 120 s. Em `falha: "freio_acionado"`, a roda fica parada e a primeira luz fica vermelha.

## Usos em vídeo

1. Por que a cabine não vira de cabeça para baixo? Mostre o pivô e compare o piso da cabine com a plataforma durante o giro.
2. De onde vem o movimento da roda? Comece nos polos expostos do motor e siga a chaveta, os raios e o aro.
3. Onde se entra na cabine? Acompanhe a cabine chegando ao ponto baixo alinhado à abertura da plataforma.

## Cuidados de uso

Mantenha o corte voltado para +Z. Os aros têm perfil constante e o giro aparece nos raios, pinos e cabines. As posições são amostradas na grade de 0,1.

# M084 · Ensiladeira de milho em corte

Modelo procedural em corte para **Colheita 3D**.

## Partes

- `base` · Berço verde-petróleo e travessas de apoio.
- `bandeja` · Mesa de entrada nervurada.
- `rolos` · Par de rolos alimentadores estriados.
- `camara` · Meia proteção do picador com contorno amarelo.
- `rotor` · Tambor com facas e suportes circulares.
- `contrafaca` · Aresta fixa junto ao caminho das facas.
- `bica` · Bica curvada com abraçadeiras reforçadas.
- `defletor` · Palheta na extremidade da bica.
- `reboque` · Compartimento de coleta com frente aberta.
- `carga` · Monte de forragem picada no reboque.
- `indicador` · Mostrador de carga relativa no rotor.
- `fluxo` · Pedaços de forragem na entrada e na descarga.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. Os rolos puxam a forragem. As facas passam junto à contrafaca e o picado sobe à bica, que descarrega sobre o reboque. Em `falha: "alimentacao_travada"`, rolos e rotor param, e a descarga fica vazia.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a forragem chega às facas? Acompanhe a bandeja e os rolos.
- Onde ocorre o corte? Aproxime o rotor e a contrafaca.
- Por que a bica tem um defletor? Siga o fluxo até o reboque.

## Cuidados

O material está ampliado para leitura. A animação ilustra o percurso dentro de uma ensiladeira, com o equipamento montado em bancada.

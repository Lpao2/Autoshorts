# M067 · Treliça sob carga

Modelo procedural em corte para **Estrutura Viva**.

## Partes

- `base` · Estrado verde-petróleo.
- `sapatas` · Blocos que recebem as reações da estrutura.
- `apoio_fixo` · Articulação que restringe a translação na extremidade esquerda.
- `apoio_movel` · Rolete que deixa o tabuleiro se deslocar na horizontal.
- `nos` · Chapas e pinos nos encontros das barras.
- `banzo_inferior` · Barras horizontais inferiores.
- `banzo_superior` · Barras superiores inclinadas e horizontais.
- `diagonais` · Barras intermediárias que formam os triângulos.
- `travessas` · Perfis entre os planos da treliça.
- `plano_recuado` · Segundo plano resistente, atrás do corte.
- `tabuleiro` · Pista segmentada no nível inferior.
- `carga` · Carrinho com lastro móvel.
- `indicador` · Mostrador da flecha relativa no meio do vão.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. Uma carga passa pelo tabuleiro. As barras e os nós acompanham a flecha ampliada, e as cores mostram o sinal do esforço axial. Em `falha: "carga_retida"`, a carga permanece no meio do vão.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que há tantos triângulos? Siga a ligação das diagonais aos banzos.
- Que barras trabalham em tração? Acompanhe as barras azuis e acobreadas enquanto a carga passa.
- Por que um apoio pode deslizar? Compare os roletes com a articulação do outro lado.

## Cuidados

Azul indica tração e cobre indica compressão. Os esforços vêm de um modelo plano idealizado com nós articulados. A flecha foi animada para fins didáticos.

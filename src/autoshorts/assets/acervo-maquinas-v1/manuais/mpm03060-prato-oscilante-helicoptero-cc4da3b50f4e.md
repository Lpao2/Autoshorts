# M060 · Prato oscilante do helicóptero em corte

Modelo procedural em corte para **Voo por Dentro**.

## Partes

- `base` · Berço da bancada com escoras.
- `caixa` · Meia caixa de transmissão com borda da abertura em amarelo.
- `transmissao` · Engrenagens expostas na frente da caixa.
- `mastro` · Eixo vertical com colares e mancais.
- `prato` · Aros fixo e giratório do prato oscilante.
- `atuadores` · Cilindros que posicionam o prato.
- `rotor` · Cubo que distribui o giro para as quatro pás.
- `pas` · Pás com articulação longitudinal na raiz.
- `bieletas` · Hastes que ligam o prato giratório às raízes das pás.
- `indicador` · Ponteiro da inclinação do prato.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. O mastro gira, o prato sobe e inclina, os atuadores se alongam e as bieletas alteram o passo de cada pá conforme ela percorre o disco. Em `falha: "ciclico_travado"`, a inclinação cíclica fica neutra e a rotação e o coletivo continuam.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o comando estacionário chega a uma peça que gira? Compare os dois aros do prato.
- Por que o passo varia durante a volta? Acompanhe uma pá e a bieleta que a move.
- Qual é o efeito do coletivo? Observe o prato subir e mudar o passo médio.

## Cuidados

Curso e passo foram ampliados para leitura. O instrumento mostra a inclinação relativa do prato.

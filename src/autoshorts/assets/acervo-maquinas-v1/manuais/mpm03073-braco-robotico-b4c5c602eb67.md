# M073 · Braço robótico industrial de seis eixos

Manipulador serial de seis juntas rotativas com garra paralela. A máquina pega um anel no alimentador e o deposita sobre uma bandeja de roletes. Modelo para **Fábrica Aberta**.

## Partes

- `base` · Chassi e pedestal aparafusados ao piso.
- `mesa_giratoria` · Primeiro eixo, que gira o braço sobre a base.
- `ombro` · Segundo eixo, com redutor exposto e braço superior nervurado.
- `cotovelo` · Terceiro eixo, que dobra a ligação entre braço e antebraço.
- `antebraco` · Quarto eixo, que gira o elo inferior sobre seu comprimento.
- `punho` · Quinto eixo, que inclina o punho.
- `flange` · Sexto eixo, que gira a flange da ferramenta.
- `garra` · Dois dedos que convergem em torno da peça.
- `alimentador` · Berço de origem com prato indexador.
- `bandeja` · Estação de destino com roletes.
- `peca` · Anel com faces usinadas que permanece alinhado à garra durante o transporte.
- `indicador` · Mostrador do fechamento da garra com posição de alerta.

## Movimentos e controles

`ligado` aciona o movimento e `comando` regula a cadência de 0 a 1. As juntas se coordenam para manter a garra alinhada com cada estação. `falha: 'garra_aberta'` impede o fechamento e deixa o anel na origem enquanto o trajeto continua. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que um braço industrial tem seis juntas? Mostre o giro da base, os elos e a orientação do punho enquanto transfere o anel.
- Como a garra chega alinhada sobre a peça? Compare a aproximação no alimentador com a inclinação durante o transporte.
- Como o braço solta a peça? Enquadre os dedos ao abrir sobre os roletes.

## Cuidados

Use a frente ou três quartos para manter as duas estações no quadro. O trajeto e as juntas são de demonstração visual.

# M033 · Britador de mandíbula em corte

Britador de um eixo excêntrico e uma placa de articulação, para **Do Fundo da Terra**. A câmara em V recebe rocha por cima, comprime a rocha em golpes sucessivos e descarrega brita por baixo.

## Partes

- `base` · Berço com longarinas, travessas e pés ancorados no piso.
- `moega` · Funil de alimentação com a lateral frontal removida e a borda do corte em amarelo.
- `mandibula_fixa` · Placa dentada de aço que recebe a reação à compressão.
- `mandibula_movel` · Placa dentada em cobre que acompanha o excêntrico no topo e a articulação no pé.
- `excentrico` · Munhão deslocado do centro do eixo que transforma a rotação em oscilação.
- `volante` · Roda de inércia solidária ao eixo, com raios e contrapeso visíveis.
- `articulacao` · Placa basculante que transmite esforço do pé da mandíbula móvel ao assento.
- `regulagem` · Fuso e cunha que deslocam o assento e alteram a abertura inferior da câmara.
- `descarga` · Calha inclinada que conduz a brita para a frente do corte.
- `indicador` · Ponteiro da abertura instantânea e lâmpada de bloqueio.
- `fluxo` · Rochas inteiras, fragmentos e partículas do impacto, fora dos alvos de câmera.

## Movimentos e controles

`atualizar(t, controles)` usa tempo em segundos. `ligado` aciona o britador e `comando` regula a velocidade de 0 a 1. Use `abertura` de 0 a 1 para fixar a posição da cunha ou `null` para demonstrar o ajuste em um ciclo de 6 s no modo `demo`. `duracao` aceita de 90 a 3600 s para uso no roteiro. `falha: 'bloqueio'` trava o conjunto com uma rocha entre as mandíbulas, acende a lâmpada e interrompe a descarga de novas britas. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como uma rocha vira brita? Mostre a rocha entrando pela moega e os fragmentos descendo entre as mandíbulas para a calha.
- Por que a mandíbula móvel oscila? Enquadre o volante, o munhão fora do centro e a placa de articulação.
- O que muda o tamanho da brita? Compare duas posições da cunha e acompanhe a abertura no ponteiro e o tamanho dos fragmentos na saída.

## Cuidados

Use a vista frontal (+Z) ou em três quartos para manter a câmara aberta em quadro. O indicador e a granulometria são didáticos e usam uma escala ilustrativa.

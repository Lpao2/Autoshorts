# M046 · Esteira voxel com separador

Linha em corte que lê volumes roxos e laranja e os encaminha a caixas coletoras distintas. Modelo para **Tropa Pixel**.

## Partes

- `base` · Chassi com pés apertados sobre o berço verde-petróleo.
- `alimentador` · Boca de entrada em degraus com uma fila de volumes.
- `esteira` · Tapete de taliscas e retorno exposto em +Z.
- `motor` · Acionamento junto ao rolete de entrada, com cubo e tampas aletadas.
- `sensor` · Pórtico com cabeças de detecção e janela de leitura.
- `desviador` · Par de empurradores transversais com curso ligado à classe do volume.
- `volumes` · Cubos roxos ou laranja em trânsito.
- `coletores` · Rampas em degraus e bandejas abertas nas duas saídas.
- `indicador` · Mostrador de rota e de enrosco.

## Movimentos e controles

As taliscas avançam, o leitor reage ao volume e o empurrador o leva para a saída da sua classe. `falha: 'enrosco'` imobiliza o volume na bifurcação, interrompe a esteira e mostra o empurrador tentando completar o curso. `ligado` habilita o ciclo e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a esteira separa duas classes? Siga um volume de cada cor até a caixa correspondente.
- Que parte transfere o volume para a outra linha? Mostre o curso transversal do empurrador.
- Como aparece um enrosco? Associe o volume retido ao aviso vermelho.

## Cuidados

O desvio e a queda aparecem em passos de 0,1 m. Use +Z para mostrar o retorno e as bandejas.

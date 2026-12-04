# M045 · Guindaste de torre voxel

Torre treliçada, lança horizontal em corte e carro de içamento transportando uma carga em blocos. Modelo para **Tropa Pixel**.

## Partes

- `base` · Fundação com apoios e duas áreas de pouso da carga.
- `torre` · Montantes ligados por diagonais em degraus.
- `lanca` · Treliça superior e trilho amarelo do carrinho, abertos de frente.
- `contrapeso` · Pilhas que equilibram o momento na parte de trás da lança.
- `guincho` · Motor e tambor com ranhuras visíveis no lado da contralança.
- `carrinho` · Conjunto de rodas que transladam no trilho.
- `gancho` · Moito com cabo, gancho escalonado e duas pernas de suspensão.
- `carga` · Volumes cúbicos sobre um estrado de transporte.
- `indicador` · Faixa de extensão do carrinho com alerta vermelho de sobrecarga.

## Movimentos e controles

O tambor recolhe o cabo, o moito sobe e o carrinho transporta a carga até o outro apoio. `falha: 'sobrecarga'` bloqueia o içamento com a carga no primeiro apoio, mantém o cabo estendido e acende a sinalização vermelha. `ligado` habilita o ciclo e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que faz a carga correr pela lança? Siga o carrinho e as rodas sobre a guia.
- Para que servem os blocos da contralança? Compare sua posição com a do gancho.
- O que aparece quando a sobrecarga interrompe o içamento? Mostre o cabo estendido e a janela vermelha.

## Cuidados

O giro da torre e as forças nos tirantes são omitidos da demonstração. Use a vista +Z para mostrar o tambor e a treliça da lança.

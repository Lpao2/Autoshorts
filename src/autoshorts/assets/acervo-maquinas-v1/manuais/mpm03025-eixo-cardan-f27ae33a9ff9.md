# M025 · Eixo cardan em corte

Modelo procedural em corte para **Motor Aberto**.

## Partes

- `base` · Berço com mancais em ângulo.
- `entrada` · Eixo motriz inclinado e garfo de entrada.
- `primeira_cruzeta` · Cruzeta visível entre os dois garfos.
- `deslizante` · Tubo com janela e estrias do eixo telescópico.
- `segunda_cruzeta` · Cruzeta e garfo do lado de saída.
- `saida` · Eixo acionado com marca de rotação.
- `indicador` · Marcador de velocidade instantânea e referência de entrada.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'cruzeta_dura'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o giro muda de direção? Mostre os dois garfos de uma cruzeta.
- Para que servem as estrias? Aproxime a janela no tubo deslizante.
- A velocidade sai sempre igual? Compare os ponteiros com ângulos diferentes.

## Cuidados

Os dois ângulos foram feitos desiguais para mostrar a oscilação residual. A velocidade do marcador é relativa.

# M036 · Peneira vibratória em corte

Modelo procedural em corte para **Do Fundo da Terra**.

## Partes

- `base` · Berço fixo reforçado para receber as cargas da peneira.
- `molas` · Quatro apoios helicoidais que isolam a vibração.
- `alimentacao` · Moega curta que distribui o material pela primeira tela.
- `bandeja` · Quadro inclinado com bordas amarelas no corte frontal.
- `tela_grossa` · Primeiro deck, com vãos maiores para separar pedra grossa.
- `tela_fina` · Segundo deck, com vãos menores para separar brita média e finos.
- `vibrador` · Motor com massas excêntricas expostas na ponta do eixo.
- `descarga_grossa` · Calha da fração retida no primeiro deck.
- `descarga_media` · Calha intermediária que recebe a fração retida no segundo deck.
- `descarga_fina` · Coletor inclinado da fração que atravessa os dois decks.
- `indicador` · Medidor visual da intensidade da vibração.
- `fluxo` · Pedras e britas animadas em três classes de tamanho.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O vibrador movimenta o quadro e as duas telas juntas. Em `falha: "tela_cega"`, a segunda tela entupida segura os finos e manda mais material para a saída intermediária. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que existem dois andares? Siga cada tamanho de pedra até sua calha.
- Como o motor faz o quadro vibrar? Mostre o eixo girando com a massa fora de centro.
- O que acontece se a malha entope? Compare o caminho dos finos nos dois estados.

## Cuidados

Os vãos são ampliados para leitura em vídeo. Use o corte frontal para enxergar os dois decks.

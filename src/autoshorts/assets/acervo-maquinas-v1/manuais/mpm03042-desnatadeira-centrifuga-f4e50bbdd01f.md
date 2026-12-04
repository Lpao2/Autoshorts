# M042 · Desnatadeira centrífuga em corte

Modelo procedural em corte para **Prato Limpo**.

## Partes

- `base` · Estrado, pés e pedestal do conjunto centrífugo.
- `alimentacao` · Copo superior e duto de entrada no centro do tambor.
- `tambor` · Meia carcaça com flanges e contorno amarelo na abertura.
- `discos` · Pilha de discos cônicos com espaçadores rotativos.
- `distribuidor` · Eixo oco com furos que repartem o leite entre os discos.
- `acionamento` · Motor aletado, correia e polia do eixo vertical.
- `nata` · Canal de coleta da fração mais leve, que migra para o centro.
- `leite_magro` · Canal da fração mais densa, coletada na periferia.
- `regulagem` · Controle do ramal de creme.
- `indicador` · Mostrador da rotação do conjunto.
- `fluxo` · Leite de entrada e bolinhas das duas frações em percursos separados.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O leite entra pelo centro, é distribuído entre os discos e se divide em duas correntes. Em `falha: "rotacao_baixa"`, o giro diminui e a coleta de creme fica intermitente. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Para onde vai a gordura? Mostre a corrente de creme perto do eixo.
- Por que há tantos discos? Observe os espaços entre cones e a distribuição do leite.
- O que muda se a rotação cai? Compare o ponteiro e a saída de creme.

## Cuidados

A escala e o rendimento são ilustrativos. Mostre as duas saídas no mesmo enquadramento.

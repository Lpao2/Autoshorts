# M050 · Quadro de luz em corte

Modelo procedural em corte para **Casa em Corte**.

## Partes

- `base` · Base de apoio do quadro e do painel demonstrativo.
- `caixa` · Gabinete com tampa removida, trilhos e aro amarelo no corte.
- `geral` · Disjuntor geral com dois polos e alavanca conjunta.
- `barramento` · Pente metálico que distribui a alimentação aos ramais.
- `disjuntores` · Três proteções de ramal com alavancas independentes.
- `diferencial` · Dispositivo diferencial com núcleo, bobina e alavanca.
- `bornes` · Bornes separados de neutro e proteção, com parafusos.
- `circuitos` · Trecho de conduítes e caixas de passagem dos ramais.
- `indicador` · Três luzes de estado e o ponteiro do ramal destacado.
- `fluxo` · Bolinhas amarelas do percurso elétrico e clarão breve do curto.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A demonstração mostra a corrente em três ramais, um curto breve e o desligamento do ramal afetado. Use `falha: "curto"` para manter o disjuntor aberto ou `falha: "fuga"` para mostrar o DR desligando os ramais. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que o disjuntor cai? Mostre o clarão e a alavanca do ramal baixando.
- Para que serve o DR? Compare o desligamento do ramal com a abertura do diferencial.
- Como a energia se divide? Siga as bolinhas pelo pente e os três ramais.

## Cuidados

As conexões são esquemáticas e as cores servem à leitura da animação.

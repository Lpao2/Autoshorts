# M015 · Turbina Francis em corte

Modelo procedural em corte para **Energia em Giro**.

## Partes

- `base` · Chassi e montantes.
- `caracol` · Voluta de seção decrescente.
- `distribuidor` · Diretrizes pivotantes e anel de comando.
- `rotor` · Cubo com pás curvas do rotor Francis.
- `eixo` · Eixo de potência e acoplamento.
- `tubo_saida` · Difusor com saída em expansão.
- `agua` · Percursos da voluta, das diretrizes e do difusor.
- `indicador` · Ponteiro de abertura efetiva.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'distribuidor_preso'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a água entra por uma voluta? Mostre o percurso em volta do distribuidor.
- O que o distribuidor regula? Mostre as diretrizes pivotando antes do rotor.
- Para onde vai a água depois das pás? Siga as bolinhas pelo difusor.

## Cuidados

A turbina foi montada com eixo horizontal para expor o caminho radial e axial no mesmo quadro.

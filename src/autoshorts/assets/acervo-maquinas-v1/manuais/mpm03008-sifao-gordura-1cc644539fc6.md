# M008 · Sifão de pia e caixa de gordura

Modelo procedural em corte para **Canos e Fluxos**.

## Partes

- `base` · Berço que une os dois cortes.
- `pia` · Cuba parcial, ralo e tela.
- `sifao` · Tubo em U com flanges.
- `selo` · Água retida no fundo do U.
- `caixa_gordura` · Caixa aberta com defletores e divisórias.
- `gordura` · Camada que flutua na primeira câmara.
- `agua` · Percurso da pia, do selo e da saída.
- `indicador` · Ponteiro do nível de montante.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'obstrucao'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que o cheiro fica bloqueado? Mostre a água parada no U.
- Para onde vai a gordura? Observe a camada acima da água na caixa.
- O que acontece quando entope? Ative a obstrução e observe o nível.

## Cuidados

O modelo mostra escoamento e separação por densidade de forma esquemática.

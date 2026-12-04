# M017 · Filtro de água em corte

Modelo procedural em corte para **Canos e Fluxos**.

## Partes

- `base` · Chassi, pés e apoio dos tubos.
- `tanque` · Vaso aberto com fundo drenante.
- `areia` · Camada superior de areia graduada.
- `carvao` · Leito escuro de carvão sob a areia.
- `sujeira` · Depósito que cresce e se desprende na lavagem.
- `fluxo` · Caminhos da filtragem e da lavagem invertida.
- `valvulas` · Registros superiores e dreno da contracorrente.
- `manometros` · Ponteiros de montante e jusante.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`, com a opção `filtragem`, `lavagem`. Selecione `falha: 'entupimento'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Onde a sujeira fica retida? Mostre o depósito crescer sobre a areia.
- O que indicam dois manômetros? Compare a diferença conforme o filtro carrega.
- Como se limpa o leito? Acione `lavagem` e siga o fluxo invertido.

## Cuidados

A lavagem na prévia começa após a filtragem. Os ponteiros indicam pressão relativa.

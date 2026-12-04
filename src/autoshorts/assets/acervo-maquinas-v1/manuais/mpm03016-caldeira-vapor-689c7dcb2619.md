# M016 · Caldeira e turbina a vapor em corte

Modelo procedural em corte para **Energia em Giro**.

## Partes

- `base` · Chassi da central didática.
- `fornalha` · Câmara aberta com queimadores e chama.
- `caldeira` · Tambor em corte, dutos de subida e água no interior.
- `vapor` · Linha quente de vapor da caldeira à turbina.
- `turbina` · Carcaça aberta e três estágios de pás.
- `condensador` · Serpentina de resfriamento e tanque de retorno.
- `retorno` · Percurso fechado do condensado até a caldeira.
- `indicador` · Pressão relativa e luz de geração.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'condensacao_fraca'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a água vira vapor? Mostre a fornalha, os tubos e o tambor.
- Onde o vapor faz trabalho? Acompanhe a linha quente até as pás.
- Como a água volta? Siga o condensador e a linha azul de retorno.

## Cuidados

Vapor e água têm trajetórias ilustrativas. A cor laranja distingue a linha quente da água de retorno.

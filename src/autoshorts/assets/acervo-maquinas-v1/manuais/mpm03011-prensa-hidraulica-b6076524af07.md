# M011 · Prensa hidráulica em corte

Modelo procedural em corte para **Fábrica Aberta**.

## Partes

- `base` · Sapatas e travessa de apoio.
- `estrutura` · Montantes perfurados, mesa e travessa superior.
- `cilindro` · Meia camisa com câmaras visíveis.
- `pistao` · Êmbolo, haste e prato móvel.
- `circuito` · Bomba e percursos de alimentação e retorno.
- `corpo_prova` · Peça que se comprime sobre a mesa.
- `manometro` · Ponteiro sincronizado com a pressão.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'perda_pressao'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a pressão vira força? Mostre a entrada de óleo e o êmbolo descendo.
- Quando o manômetro sobe? Observe o contato do prato com a peça.
- O que muda se houver perda de pressão? Compare o curso e a agulha.

## Cuidados

O corpo de prova é didático. O manômetro informa uma pressão relativa.

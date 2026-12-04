# M010 · Torno mecânico em corte

Modelo procedural em corte para **Fábrica Aberta**.

## Partes

- `base` · Barramento do torno e pés.
- `cabecote` · Cabeçote aberto com transmissão por engrenagens.
- `placa` · Placa rotativa com três castanhas radiais.
- `peca` · Barra giratória com diâmetro reduzido pela ferramenta.
- `carro` · Carro com guias, avanço e volante.
- `ferramenta` · Pastilha de corte e porta-ferramenta.
- `cavacos` · Cavacos que saem do ponto de corte.
- `indicador` · Ponteiro de avanço no painel.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'ferramenta_gasta'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a peça gira no torno? Mostre placa, castanhas e eixo.
- Como a ferramenta tira uma camada? Mostre o carro avançar e o diâmetro diminuir.
- De onde saem os cavacos? Aproxime a pastilha durante o avanço.

## Cuidados

O passe e os cavacos foram ampliados para leitura em vídeo. Use a maquete para explicar o mecanismo.

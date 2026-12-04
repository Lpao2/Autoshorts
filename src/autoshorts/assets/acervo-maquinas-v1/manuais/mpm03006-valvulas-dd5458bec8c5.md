# M006 · Válvulas gaveta e esfera

Modelo procedural em corte para **Canos e Fluxos**.

## Partes

- `base` · Berço comum das duas válvulas.
- `gaveta` · Corpo em corte e guias de subida.
- `volante` · Volante multivoltas e haste roscada.
- `obturador` · Disco da gaveta que sobe no canal.
- `esfera` · Corpo aberto e esfera perfurada no eixo.
- `alavanca` · Comando de quarto de volta preso à esfera.
- `agua` · Percursos independentes de água.
- `indicador` · Dois ponteiros de passagem.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'obstrucao'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que uma leva várias voltas? Veja o volante subir a gaveta.
- Por que a outra abre em um quarto de volta? Veja o furo alinhar ao tubo.
- O que muda no fluxo? Compare as bolinhas e os dois ponteiros.

## Cuidados

O modelo compara mecanismos independentes e usa partículas para indicar passagem.

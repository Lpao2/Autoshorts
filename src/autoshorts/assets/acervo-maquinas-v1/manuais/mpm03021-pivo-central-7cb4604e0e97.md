# M021 · Pivô central, trecho em escala

Modelo procedural em corte para **Campo em Camadas**.

## Partes

- `base` · Faixas de solo e suportes da maquete.
- `torres` · Duas torres com pernas trianguladas.
- `trelica` · Vão de irrigação com contraventamento e tubo principal.
- `motores` · Motores e redutores abertos nos dois eixos.
- `rodas` · Quatro pneus sulcados com cubos marcados.
- `bicos` · Bicos pendentes e caminhos das gotas.
- `indicador` · Luzes de alinhamento e ponteiro de avanço.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'torre_parada'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que mantém o tubo suspenso? Mostre o vão e as diagonais da treliça.
- Como uma torre anda? Enquadre roda, motor e redutor.
- Por que as torres avançam em etapas? Compare os dois lados e a luz de alinhamento.

## Cuidados

A maquete mostra duas torres próximas. O trecho move-se pouco para manter motores, bicos e rodas no plano.

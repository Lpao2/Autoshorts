# M007 · Caixa d’água com boia

Modelo procedural em corte para **Canos e Fluxos**.

## Partes

- `base` · Berço e sapatas.
- `reservatorio` · Tanque nervurado em meia casca.
- `nivel` · Volume azul com a superfície subindo e descendo.
- `boia` · Flutuador e braço que fecham o registro.
- `registro` · Válvula de alimentação com obturador visível.
- `ladrao` · Tubo de extravasamento acima do nível útil.
- `saida` · Tomada de consumo e caminho da água.
- `indicador` · Régua visual e ponteiro de nível.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'boia_presa'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a caixa interrompe a entrada? Observe a boia subir e fechar o registro.
- Por onde o excesso escapa? Acione a falha da boia e veja o ladrão.
- Por que o nível desce? Mostre a saída de consumo e o novo enchimento.

## Cuidados

O ciclo comprime o tempo. A boia presa demonstra o extravasamento.

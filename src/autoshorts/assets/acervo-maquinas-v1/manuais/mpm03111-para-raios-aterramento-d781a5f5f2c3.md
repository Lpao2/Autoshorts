# Para-raios e aterramento

`MPM03111ParaRaiosAterramentoV1` · Casa em Corte

O diorama mostra uma ponta captora acima da cobertura, o condutor à vista e a haste enterrada em um corte do solo.

## Partes

- `base` — Berço que recebe a maquete em corte.
- `edificacao` — Trecho da cobertura e da parede com a face frontal removida.
- `captor` — Ponta metálica e suporte na cobertura.
- `descida` — Condutor que desce junto da parede.
- `conexao` — Junta de inspeção e ligação inferior.
- `haste` — Eletrodo visível no corte do solo.
- `solo` — Estratos de terra e pedras ao redor da haste.
- `indicador` — Ponteiro auxiliar da passagem de corrente na terra.
- `fluxo` — Descarga, pulsos no condutor e dispersão no solo.

## Movimentos e controles

A descarga aparece em pulsos, a corrente percorre a descida, a frente de dispersão se expande e o indicador responde à corrente na terra.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "descida_interrompida"` — O pulso chega ao ponto aberto. A haste e a leitura de corrente na terra deixam de responder.

## Usos em vídeo

1. Por onde passa a descarga? Mostre a passagem do captor ao cabo e do cabo à haste.
2. Onde o caminho aparece dentro do solo? Aproxime a conexão e o eletrodo no corte.
3. O que acontece se o caminho estiver interrompido? Compare a chegada do pulso e o ponteiro.

## Cuidados

O modelo é conceitual. Use-o para explicar o caminho da corrente e a dispersão no solo.

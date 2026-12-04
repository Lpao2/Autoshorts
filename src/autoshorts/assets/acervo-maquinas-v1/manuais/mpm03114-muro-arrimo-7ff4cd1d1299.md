# Muro de arrimo

`MPM03114MuroArrimoV1` · Estrutura Viva

O corte mostra solo estratificado e parede de concreto sobre uma sapata em L.

## Partes

- `base` — Placa de apoio e berço do corte.
- `sapata` — Pé de concreto em L com barras de armadura expostas.
- `muro` — Fuste de concreto que retém o maciço do lado direito.
- `solo` — Formações de terra e vegetação na face superior.
- `filtro` — Coluna de brita ao redor dos drenos.
- `drenos` — Dois barbacãs e seus bocais na face livre.
- `valeta` — Canal que recebe a água das saídas.
- `piezometro` — Coluna visível de água atrás do muro.
- `indicador` — Ponteiro auxiliar de pressão sobre o muro.
- `fluxo` — Setas de empuxo e da parcela de pressão de água.
- `agua` — Pulsos através do maciço e dos drenos.

## Movimentos e controles

A coluna de água sobe e desce, as setas variam, a água atravessa as saídas e se espalha na valeta. O mostrador responde à pressão.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "drenos_obstruidos"` — A água se acumula atrás do muro, o escoamento para e a leitura de pressão aumenta.

## Usos em vídeo

1. Por que o muro tem um pé enterrado? Enquadre a sapata e a terra apoiada acima dela.
2. Onde a água vai depois da chuva? Siga as partículas entre o filtro, os drenos e a valeta.
3. Como a água aumenta a pressão? Obstrua os drenos e compare o nível e as setas.

## Cuidados

O diorama representa tendências qualitativas. As setas e a espessura da sapata têm escala ilustrativa.

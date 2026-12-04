# Isolador sísmico de base

`MPM03116IsoladorSismicoBaseV1` · Estrutura Viva

O corte vertical mostra a estrutura acima do solo móvel, apoiada em quatro conjuntos laminados.

## Partes

- `base` — Berço verde-petróleo que sustenta a maquete.
- `terreno` — Corte de camadas sujeito ao movimento do solo.
- `fundacao` — Viga inferior que se desloca junto do terreno.
- `isoladores` — Quatro apoios com camadas elásticas e chapas de aço.
- `laje_transferencia` — Viga acima dos isoladores que sustenta os pilares.
- `predio` — Estrutura em corte com três pisos sobre a viga.
- `junta` — Folga lateral e sobreposição de chapas móveis.
- `indicador` — Dois ponteiros que comparam o deslocamento do solo e da estrutura.

## Movimentos e controles

O solo e a fundação oscilam, as camadas cisalham e o prédio responde com amplitude menor. Os ponteiros separam os dois deslocamentos.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "apoios_rigidos"` — As camadas deixam de cisalhar e a estrutura acompanha quase todo o deslocamento lateral do solo.

## Usos em vídeo

1. Por que a terra se move e o prédio quase fica parado? Compare os dois ponteiros.
2. Onde o apoio se deforma? Aproxime as chapas alternadas com borracha.
3. O que ocorreria com apoio rígido? Ative a falha e compare a amplitude nos dois estados.

## Cuidados

A deformação está ampliada. O modelo ilustra isolamento de base em uma direção horizontal.

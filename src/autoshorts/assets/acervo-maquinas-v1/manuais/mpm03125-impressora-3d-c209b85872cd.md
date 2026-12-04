# Impressora 3D

`MPM03125Impressora3DV1` · Fábrica Aberta

Impressora FDM cartesiana com pórtico aberto e extrusora em corte. Um pequeno vaso facetado cresce sobre a plataforma.

## Partes

- `base` — Berço e caixa inferior.
- `estrutura` — Colunas, travessa superior e fixação traseira.
- `bobina` — Carretel e fio de alimentação.
- `eixo_vertical` — Fusos e suportes do pórtico.
- `carro` — Trilho horizontal e carrinho de impressão.
- `extrusora` — Bloco quente, dissipador e bico.
- `mesa` — Plataforma aquecida sobre o carro de profundidade.
- `camadas` — Paredes em construção no percurso da extrusora.
- `indicador` — Leitura qualitativa da deposição.
- `fluxo` — Marcadores no guia do filamento.

## Movimentos e controles

O cabeçote percorre X, a mesa avança em profundidade e o pórtico sobe em Z. As camadas aparecem sob o bico e a bobina gira ao alimentar o filamento.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "bico_entupido"` — O bico se desloca sem acrescentar camadas. A alimentação e o indicador de deposição param.

## Usos em vídeo

1. Como a peça cresce? Compare o bico na trilha atual com as camadas já depositadas.
2. Como os eixos se dividem? Acompanhe o cabeçote na horizontal, a mesa em profundidade e o fuso vertical.
3. De onde vem o plástico? Siga o filamento da bobina até o bico aquecido.

## Cuidados

O objeto já começa com algumas camadas para concentrar a demonstração no que acontece junto ao bico. O acabamento e a velocidade são ilustrativos.

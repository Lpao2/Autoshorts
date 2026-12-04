# Aríete hidráulico

**M03.099 · Canos e Fluxos** · `MPM03099ArieteHidraulicoV1`

Carneiro hidráulico em corte, entre um reservatório elevado, uma válvula de impulso e uma linha de recalque.

## Peças e efeitos

- `base` — Berço estrutural e suportes.
- `entrada` — Reservatório elevado e tubo de alimentação em declive.
- `corpo` — Bloco hidráulico onde convergem impulso e recalque.
- `valvula_impulso` — Haste, mola e sede da válvula que fecha o escape.
- `retencao` — Disco unidirecional que abre durante o pico de pressão.
- `camara_ar` — Vaso seccionado contendo água e ar comprimido.
- `descarga_recalque` — Tubulação que leva a água a um nível mais alto.
- `indicador` — Mostrador analógico do pulso de pressão.
- `agua` — Percursos de alimentação, escape e recalque.

## Movimentos e controles

A água desce até a válvula aberta. Quando ela bate e fecha, a pressão ergue a válvula de retenção, comprime o ar da câmara e envia um pulso ao recalque. O manômetro acompanha a sequência. Com a válvula de impulso travada aberta, a água sai pelo escape e para de subir.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'valvula_travada'` para o defeito descrito acima.

## Pautas

1. O que faz a água subir sem motor? Mostre o fechamento brusco do impulso e a abertura da retenção.
2. Para onde vai a água em cada fase? Compare escape e recalque.
3. Qual é a função da câmara de ar? Mostre a interface ar-água subindo e descendo.

## Cuidados de uso

Alturas e duração dos pulsos foram escolhidas para visualizar as duas fases. Enquadre pelo lado +Z para mostrar o corte.

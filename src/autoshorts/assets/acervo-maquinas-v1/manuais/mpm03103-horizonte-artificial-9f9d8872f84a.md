# Horizonte artificial

`MPM03103HorizonteArtificialV1` · Voo por Dentro

O instrumento amplia a esfera do horizonte e abre sua carcaça para mostrar o cardã e o rotor.

## Partes

- `base` — Berço que sustenta a demonstração do instrumento.
- `carcaca` — Corpo cilíndrico aberto, com flange e moldura móvel.
- `carda` — Aro suspenso em dois munhões que permitem rotação relativa.
- `esfera` — Esfera bicolor com a linha de horizonte e marcas de arfagem.
- `giroscopio` — Rotor didático visível no lado aberto da caixa.
- `aeronave` — Silhueta solidária à caixa que representa o avião.
- `referencia` — Marca fixa ao instrumento e escala de inclinação.
- `indicador` — Ponteiro auxiliar que amplia a inclinação relativa.

## Movimentos e controles

A carcaça e o avião inclinam juntos, o cardã muda de posição relativa, o rotor gira e a esfera mantém o nível em rolagem. O ponteiro acusa o ângulo relativo.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "giro_baixo"` — Com o rotor lento, a esfera acompanha parte da inclinação da caixa e perde a referência.

## Usos em vídeo

1. Como o piloto lê a inclinação? Compare a aeronave e a marca frontal com a faixa da esfera.
2. Onde o cardã permite movimento? Aproxime os dois munhões.
3. O que muda se o rotor perder velocidade? Compare a referência nivelada com a deriva ilustrada.

## Cuidados

O rotor foi deslocado lateralmente para aparecer em corte. A falha ilustra deriva sem reproduzir a resposta de um instrumento específico.

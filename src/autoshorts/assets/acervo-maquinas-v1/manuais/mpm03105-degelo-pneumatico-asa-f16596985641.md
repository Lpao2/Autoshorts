# Degelo pneumático da asa

`MPM03105DegeloPneumaticoAsaV1` · Voo por Dentro

A seção de bordo de ataque mostra câmaras dianteiras flexíveis e a alimentação pneumática por baixo.

## Partes

- `base` — Berço de apoio do perfil de asa.
- `asa` — Seção dianteira com longarina e nervuras expostas.
- `bota` — Câmaras flexíveis do revestimento pneumático.
- `gelo` — Placas que se soltam quando o revestimento infla.
- `bomba` — Fonte de pressão com rotor aparente.
- `distribuidor` — Posição da válvula que alterna inflação e desinflação.
- `mangueiras` — Ramais que ligam a válvula às câmaras.
- `indicador` — Mostrador da pressão no revestimento.
- `fluxo` — Pulsos de ar seguindo os ramais.

## Movimentos e controles

O rotor gira, a válvula comuta, o revestimento infla e os fragmentos de gelo se afastam. O ponteiro acompanha a pressão.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "bota_furada"` — A pressão cai e a bota faz um curso pequeno, insuficiente para soltar a camada de gelo.

## Usos em vídeo

1. É preciso aquecer a asa? Mostre como a expansão do revestimento rompe o gelo.
2. Como a borracha volta ao perfil? Mostre a alternância da válvula e o esvaziamento das câmaras.
3. O que vê o piloto com perda de pressão? Compare o ponteiro e a camada que fica presa.

## Cuidados

O gelo que retorna entre ciclos repõe a condição inicial. Use a sequência para mostrar a inflação e o desprendimento do gelo.

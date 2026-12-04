# Combustível nas asas

`MPM03104CombustivelNasAsasV1` · Voo por Dentro

O segmento em corte abre as duas células de combustível e põe as linhas e bombas à frente.

## Partes

- `base` — Berço de exposição do segmento de asa.
- `asa` — Revestimento traseiro, longarinas e nervuras recortadas.
- `tanque_esquerdo` — Célula esquerda com combustível aparente.
- `tanque_direito` — Célula direita com combustível aparente.
- `bombas` — Rotores das bombas à saída dos dois tanques.
- `valvula_cruzada` — Obturação central que liga as linhas de alimentação.
- `tubulacao` — Coletores entre tanques, válvula e motores.
- `motores` — Dois consumidores com entradas abertas.
- `indicador` — Ponteiro de alimentação da linha esquerda.
- `fluxo` — Pulsos de querosene nas linhas.

## Movimentos e controles

Os níveis variam, as duas bombas giram, e a válvula abre na alimentação cruzada. Os pulsos continuam a chegar às entradas dos motores em falha.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "bomba_esquerda_parada"` — A bomba esquerda para e a válvula abre o caminho do tanque direito aos dois motores.

## Usos em vídeo

1. Onde fica o querosene do avião? Apresente as células entre as nervuras das asas.
2. Como o combustível sai do tanque? Siga as bombas e as linhas até as duas naceles.
3. Como um lado pode alimentar o outro? Ative a falha esquerda e acompanhe a linha cruzada.

## Cuidados

A escala dos reservatórios e dos motores foi condensada. A sequência da válvula é ilustrativa e varia conforme o sistema da aeronave.

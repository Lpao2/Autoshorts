# Reator nuclear em corte

**M03.088 · Energia em Giro** · `MPM03088ReatorNuclearCorteV1`

Maquete didática de um reator de potência a água pressurizada com vaso e gerador de vapor em corte.

## Peças e efeitos

- `base` — Berço aparafusado que apoia os vasos e as linhas.
- `vaso` — Vaso de pressão com a tampa e a parede traseira preservadas.
- `nucleo` — Feixe de combustível organizado por grades espaçadoras.
- `barras_controle` — Hastes que entram no feixe e absorvem nêutrons.
- `primario` — Tubulações que fecham o circuito de água entre os vasos.
- `bomba` — Impulsor que força a circulação no primário.
- `gerador_vapor` — Casca e tubos em U que transferem calor ao secundário.
- `secundario` — Bocais separados de alimentação e saída de vapor.
- `indicador` — Ponteiro que acompanha a potência de fissão.
- `agua` — Pulsos qualitativos nas linhas líquidas, com o calor do núcleo em subgrupo próprio.
- `vapor` — Pulsos ascendentes no secundário.

## Movimentos e controles

As barras descem juntas, o brilho do núcleo varia com a inserção e a bomba gira enquanto a água circula. O indicador acompanha a potência. Em parada automática, as barras ficam inseridas, a potência de fissão cai e o primário segue circulando na demonstração de remoção de calor residual.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'parada_automatica'` para o defeito descrito acima.

## Pautas

1. O que muda quando as barras descem? Mostre as hastes entrando no feixe e a queda no mostrador.
2. O que separa a água do reator do vapor? Mostre a tubulação primária passando dentro dos tubos do gerador de vapor.
3. Por que a bomba continua após a parada? Siga a água circulando enquanto o mostrador de potência cai.

## Cuidados de uso

O tamanho dos componentes e a resposta térmica são esquemáticos. Enquadre pelo lado +Z para mostrar o corte.

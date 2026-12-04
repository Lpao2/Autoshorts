# Fritadeira contínua

`MPM03147FritadeiraContinuaV1` · Prato Limpo

Fritadeira industrial em corte longitudinal. A esteira mergulha o alimento, cruza o banho e sobe sobre uma rampa de escorrimento.

## Partes

- `base` — Berço da linha de fritura.
- `cuba` — Tanque seccionado com linha de corte amarela.
- `alimentacao` — Calha inclinada de entrada.
- `esteira` — Guias, roletes e taliscas de imersão.
- `aquecedor` — Bancos de tubos abaixo da esteira.
- `escorredor` — Rampa perfurada que devolve óleo à cuba.
- `motor` — Motor aletado e transmissão.
- `produto` — Porções que mudam de cor em trânsito.
- `indicador` — Mostrador qualitativo da operação.
- `oleo` — Nível e gotas de retorno.
- `bolhas` — Pulsos de convecção no banho.

## Movimentos e controles

Os roletes e as taliscas avançam, o alimento escurece à medida que atravessa o banho e as gotas retornam da rampa. O ponteiro acompanha a operação.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "esteira_parada"` — As esteiras param e o indicador cai.

## Usos em vídeo

1. Como o alimento entra no óleo? Veja a calha e a primeira descida da esteira.
2. Por que o produto sai dourado? Compare as porções ao longo do banho.
3. Para onde vai o excesso de óleo? Observe as gotas na rampa de saída.

## Cuidados

O âmbar translúcido indica o nível do óleo e as cores do alimento são ilustrativas.

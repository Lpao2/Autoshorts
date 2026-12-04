# Poste com fotocélula

`MPM03144PosteFotocelulaV1` · Cidade por Dentro

Poste de iluminação com luminária e cabeçote fotoelétrico cortados. O sensor superior aparece ligado ao relé e à lâmpada.

## Partes

- `base` — Fundação com parafusos de ancoragem.
- `fuste` — Coluna afunilada do poste.
- `braco` — Tubo que sustenta a luminária.
- `sensor` — Cúpula translúcida e elemento fotossensível.
- `rele` — Bobina, armadura basculante e contatos.
- `luminaria` — Refletor, lâmpada e proteção.
- `alimentacao` — Caixa elétrica e condutor aberto.
- `referencia` — Disco iluminado que representa a claridade ambiente.
- `indicador` — Mostrador de acionamento.
- `fluxo` — Pulsos de luz incidente e de corrente.

## Movimentos e controles

Os pulsos de luz diminuem sobre o sensor. O relé bascula, o contato fecha e a lâmpada acende. O indicador muda junto com o estado do circuito.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "rele_aberto"` — O braço do relé permanece aberto e a lâmpada apagada durante a fase escura.

## Usos em vídeo

1. Como o poste percebe o anoitecer? Compare o brilho incidente com a posição do relé.
2. Qual contato liga a lâmpada? Observe o movimento da armadura.
3. O que acontece com o dia claro? Acompanhe o contato abrir e a lâmpada apagar.

## Cuidados

O disco à esquerda representa a claridade incidente. O ciclo foi acelerado para mostrar a transição.

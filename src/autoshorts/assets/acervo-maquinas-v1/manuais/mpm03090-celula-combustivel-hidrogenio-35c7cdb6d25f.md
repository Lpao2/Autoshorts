# Célula a combustível de hidrogênio

**M03.090 · Energia em Giro** · `MPM03090CelulaCombustivelHidrogenioV1`

Célula a combustível de membrana polimérica em corte, com os canais de gás expostos e uma lâmpada no circuito externo.

## Peças e efeitos

- `base` — Sapatas e travessa de apoio.
- `placas` — Placas terminais e tirantes que comprimem a pilha.
- `entrada_hidrogenio` — Bocal e linha que alimentam o lado do ânodo.
- `entrada_oxigenio` — Bocal e linha que alimentam o lado do cátodo.
- `anodo` — Face com canal em serpentina para hidrogênio.
- `catodo` — Face com canal em serpentina para oxigênio.
- `membrana` — Película de passagem de prótons e suas duas camadas catalíticas.
- `circuito` — Cabos externos e lâmpada de carga.
- `separador_agua` — Cuba onde é recolhida a água do cátodo.
- `indicador` — Mostrador da corrente.
- `agua` — Gotas geradas no cátodo.
- `fluxo` — Pulsos de hidrogênio, prótons e elétrons, com o ar em subgrupo próprio.

## Movimentos e controles

Hidrogênio e oxigênio percorrem seus próprios canais, prótons cruzam a membrana e elétrons seguem pelo circuito da lâmpada. A produção de água movimenta a saída e o ponteiro. Com falta de hidrogênio, a luz e a água param.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'falta_hidrogenio'` para o defeito descrito acima.

## Pautas

1. Por onde passa cada gás? Siga os dois canais em serpentina até o conjunto da membrana.
2. Por que a lâmpada acende? Compare a travessia dos prótons com a corrente de elétrons no fio externo.
3. Onde a água aparece? Acompanhe as gotas do cátodo até o separador.

## Cuidados de uso

Os pulsos mostram o sentido do transporte. O modelo simplifica a geometria dos canais e do catalisador. Enquadre pelo lado +Z para mostrar o corte.

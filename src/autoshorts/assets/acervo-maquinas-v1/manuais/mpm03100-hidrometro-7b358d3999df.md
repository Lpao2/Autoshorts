# Hidrômetro

**M03.100 · Canos e Fluxos** · `MPM03100HidrometroV1`

Hidrômetro mecânico em corte com turbina, transmissão aberta, contador por roletes e mostrador auxiliar de vazão.

## Peças e efeitos

- `base` — Berços da seção de tubo e do hidrômetro.
- `entrada` — Bocal e linha de alimentação.
- `carcaca` — Corpo de bronze com aro de corte na câmara inferior.
- `turbina` — Rotor horizontal de pás que reage à vazão tangencial.
- `eixo` — Eixo vertical e colares de transmissão.
- `engrenagens` — Trem redutor que transmite ao contador.
- `contador` — Roletes com bandas e janela de inspeção.
- `mostrador` — Ponteiro de vazão no mostrador auxiliar.
- `saida` — Bocal de descarga do hidrômetro.
- `agua` — Marcadores que atravessam a câmara.

## Movimentos e controles

A água movimenta a turbina e o eixo aciona a redução de engrenagens. Os roletes avançam com o volume e o indicador acompanha a vazão. Se a turbina prender, os pulsos de água continuam enquanto a transmissão e o contador param.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'rotor_preso'` para o defeito descrito acima.

## Pautas

1. Como a água movimenta o hidrômetro? Siga a entrada tangencial e as pás.
2. Como a rotação chega ao contador? Mostre a redução e o avanço dos roletes.
3. O que acontece se a turbina travar? Compare o fluxo visível com a leitura parada.

## Cuidados de uso

As bandas nos roletes mostram o avanço do contador dentro da regra de ausência de texto. A leitura de vazão é qualitativa. Enquadre pelo lado +Z para mostrar o corte.

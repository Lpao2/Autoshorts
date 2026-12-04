# Máquina de café espresso

**M03.094 · Eureca Rápida** · `MPM03094MaquinaCafeEspressoV1`

Máquina de espresso com circuito de água exposto, caldeira seccionada, porta-filtro aberto e xícara.

## Peças e efeitos

- `base` — Apoio da máquina e bandeja com grelha de drenagem.
- `estrutura` — Montantes, painéis laterais e perfis amarelos do corte.
- `reservatorio` — Recipiente traseiro que alimenta a bomba.
- `bomba` — Bomba vibratória cujo pistão aparece no corte.
- `caldeira` — Câmara de aquecimento e resistência em espiral.
- `grupo_extracao` — Distribuidor, cesto de café e cabo do porta-filtro.
- `lanca_vapor` — Bocal lateral e volante de comando de vapor.
- `xicara` — Xícara que recebe o café.
- `indicador` — Mostrador analógico da pressão.
- `agua` — Bolinhas nas linhas fria e aquecida e no café extraído.
- `vapor` — Bolinhas na saída da lança.

## Movimentos e controles

A bomba dá curso aos pulsos, a caldeira aquece e o café cai na xícara. O manômetro sobe durante a extração e recua na pausa. Com filtro obstruído há pulsação antes do porta-filtro e a leitura sobe, sem gotejamento de café.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'filtro_obstruido'` para o defeito descrito acima.

## Pautas

1. Por onde a água passa? Siga do reservatório até a bomba, caldeira e grupo.
2. Onde o café é extraído? Mostre a água atravessando o leito de pó e chegando à xícara.
3. O que o manômetro mostra com o filtro obstruído? Compare a agulha, a pulsação da bomba e a xícara.

## Cuidados de uso

A cor indica temperatura e tipo de fluxo. Os ciclos e a leitura do mostrador são qualitativos. Enquadre pelo lado +Z para mostrar o corte.

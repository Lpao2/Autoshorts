# Estação meteorológica com sensores de solo

**M03.097 · Campo em Camadas** · `MPM03097EstacaoMeteorologicaSensoresV1`

Estação rural com anemômetro de conchas, pluviômetro transparente, painel e três sondas em profundidades diferentes.

## Peças e efeitos

- `base` — Apoio do módulo de terreno e do mastro.
- `solo` — Camadas de solo expostas no corte.
- `mastro` — Coluna aparafusada e braço transversal.
- `anemometro` — Três conchas que giram com o vento.
- `biruta` — Leme direcional que acompanha rajadas.
- `pluviometro` — Bocal e funil que recolhem a chuva.
- `bascula` — Duas cubas que alternam sob o funil.
- `sensores_solo` — Sondas e cabos em três profundidades.
- `indicador` — Painel com três barras de umidade.
- `agua` — Chuva e pulsos de infiltração.

## Movimentos e controles

As conchas e a biruta reagem ao vento, e a chuva enche as cubas da báscula alternadamente. No corte do solo a leitura responde primeiro na sonda rasa e depois nas mais profundas. O painel mostra o avanço da umidade por três faixas. Com coletor entupido, a chuva continua, mas a báscula para.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'coletor_entupido'` para o defeito descrito acima.

## Pautas

1. Como se mede o vento? Acompanhe a rotação das conchas e o leme direcional.
2. Como se conta cada pulso de chuva? Mostre uma cuba enchendo e virando em torno do pivô.
3. Por que a leitura profunda demora? Veja a frente úmida descer até as sondas.

## Cuidados de uso

As faixas do painel e a velocidade de infiltração apresentam valores qualitativos. Enquadre pelo lado +Z para mostrar o corte.

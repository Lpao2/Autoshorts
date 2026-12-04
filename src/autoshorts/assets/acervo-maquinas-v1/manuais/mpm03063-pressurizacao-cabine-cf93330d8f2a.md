# M063 · Pressurização da cabine em corte

Modelo procedural em corte para **Voo por Dentro**.

## Partes

- `base` · Berço da seção de cabine.
- `fuselagem` · Meia casca curva com cavernas e contorno amarelo.
- `janelas` · Conjunto de janelas da meia casca.
- `piso` · Piso em corte que separa cabine e porão.
- `assentos` · Poltronas que identificam o salão de passageiros.
- `motor` · Compressor em meia carenagem.
- `sangria` · Duto de ar quente vindo do motor.
- `condicionador` · Módulo aletado de tratamento do ar com ventoinha.
- `duto` · Distribuição de ar tratado por bocais no teto.
- `valvula` · Palheta da válvula de descarga da cabine.
- `indicador` · Altímetro de cabine, com indicação relativa.
- `fluxo` · Partículas de ar de entrada, distribuição e saída.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. O compressor e a ventoinha giram. O ramal laranja leva ar quente ao condicionador e o azul distribui ar tratado. A válvula modula a saída e o altímetro indica a altitude relativa da cabine. Em `falha: "valvula_aberta"`, a cabine perde pressão e o altímetro de cabine indica altitude maior.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- De onde vem o ar da cabine? Siga o ramal quente até o condicionador.
- Por que abrir uma válvula ajuda a regular a cabine? Observe a descarga variando.
- O que significa altitude de cabine? Compare a tendência do ponteiro com a pressão relativa.

## Cuidados

O esquema representa uma arquitetura com sangria. O instrumento mostra a tendência relativa e as partículas ilustram o caminho do ar.

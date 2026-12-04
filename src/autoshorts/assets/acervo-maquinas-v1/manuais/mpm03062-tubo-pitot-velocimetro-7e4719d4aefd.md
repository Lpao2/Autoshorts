# M062 · Tubo de pitot e velocímetro em corte

Modelo procedural em corte para **Voo por Dentro**.

## Partes

- `base` · Berço com montantes para os instrumentos.
- `sonda` · Sonda longitudinal com boca de pressão total vazada.
- `estatica` · Tomada estática na lateral do painel.
- `linha_total` · Ramal de pressão total até a cápsula.
- `linha_estatica` · Ramal que admite pressão estática na caixa.
- `carcaca` · Caixa aberta do instrumento diferencial.
- `capsula` · Cápsula aneroide corrugada ligada à pressão total.
- `alavanca` · Transmissão mecânica da cápsula ao ponteiro.
- `indicador` · Mostrador da velocidade indicada relativa.
- `fluxo` · Marcadores azuis da tomada frontal.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. As partículas marcam a tomada frontal de pressão total. A cápsula se dilata com a diferença em relação à pressão estática e aciona o ponteiro por uma alavanca. Em `falha: "pitot_obstruido"`, a indicação fica congelada em um valor ilustrativo.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O tubo mede velocidade diretamente? Compare as entradas total e estática.
- O que se move dentro do instrumento? Mostre a cápsula abrindo e a alavanca girando.
- Por que uma indicação pode ficar congelada? Compare o fluxo didático com o ponteiro na falha.

## Cuidados

As partículas indicam a transmissão da pressão. O circuito real usa um volume de ar praticamente confinado. A cápsula e seu curso estão ampliados.

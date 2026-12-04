# M043 · Moinho de trigo de rolos em corte

Modelo procedural em corte para **Prato Limpo**.

## Partes

- `base` · Estrado e armação de sustentação dos dois estágios.
- `moega` · Funil e rolo dosador de trigo.
- `quebra` · Rolos estriados que rompem o grão.
- `reducao` · Rolos lisos que reduzem as partículas maiores.
- `transferencia` · Canal em corte que conduz o produto entre os estágios.
- `transmissao` · Motor, polias e correia dos estágios.
- `peneira` · Quadro plano oscilante com tela e bordas de corte em amarelo.
- `saida_farinha` · Calha inferior para a fração que atravessa a malha.
- `saida_farelo` · Bocal lateral que recolhe a fração retida na malha.
- `indicador` · Mostrador da carga dos rolos.
- `fluxo` · Trigo, partículas da moagem, farinha e farelo em movimento.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. Os rolos em cada par giram em sentidos opostos. A peneira oscila e separa as frações. Em `falha: "tela_obstruida"`, o escoamento de farinha diminui e a carga sobe. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como se rompe o grão de trigo? Veja a passagem entre os rolos estriados.
- Por que o segundo par é liso? Compare as superfícies e o tamanho do material que chega a cada par.
- Como a farinha se separa do farelo? Observe o que atravessa a tela e o que sai pela lateral.

## Cuidados

Os vãos e os grãos são ampliados para leitura. Este é um trecho esquemático de moagem e classificação.

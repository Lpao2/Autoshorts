# M074 · Estampagem progressiva de chapa em corte

Uma tira de chapa avança um passo por vez sob quatro ferramentas. A prensa fura, recorta, dobra e separa a peça, deixando o material das bordas como esqueleto. Modelo para **Fábrica Aberta**.

## Partes

- `base` · Bancada rígida, leito da matriz e chassi com painéis.
- `colunas` · Colunas e travessa superior que sustentam e guiam a prensa.
- `volante` · Volante raiado, correia e excêntrico que acionam a biela.
- `carro` · Porta-ferramentas móvel sobre guias verticais.
- `alimentador` · Par de rolos que indexa a tira entre golpes.
- `tira` · Tira contínua representada por células com estágios sucessivos.
- `puncao` · Punção cilíndrico que abre o furo central.
- `recorte` · Ferramenta que recorta o contorno e libera as abas.
- `dobra` · Estação que levanta as duas abas da chapa.
- `separador` · Lâmina que rompe as pontes e solta a peça do esqueleto.
- `calha` · Plano inclinado que recolhe a peça cortada.
- `produto` · Componente com o furo e as abas levantadas, da separação à bandeja.
- `indicador` · Ponteiro de esforço relativo do golpe.

## Movimentos e controles

`ligado` aciona a prensa e `comando` regula a cadência de 0 a 1. Os rolos avançam com o carro elevado, as estações trabalham juntas no golpe e a matriz libera uma peça ao final. `falha: 'tira_travada'` interrompe o avanço e eleva o ponteiro para marcar a falha. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que se chama progressiva? Siga um trecho da tira desde o furo até a peça pronta.
- Quando a tira pode avançar? Enquadre os rolos e o carro para ver a alternância entre avanço e golpe.
- Por que sai uma peça a cada golpe? Mostre os quatro estágios trabalhando ao mesmo tempo e o esqueleto saindo pelo lado direito.

## Cuidados

Use +Z para ler a ordem das quatro estações. A espessura da chapa e o curso das ferramentas são ampliados.

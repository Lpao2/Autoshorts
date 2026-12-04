# M052 · Caixa de descarga acoplada em corte

Modelo procedural em corte para **Casa em Corte**.

## Partes

- `base` · Berço verde-petróleo que apoia o conjunto.
- `cisterna` · Caixa de louça com recorte frontal e guarnição amarela.
- `boia` · Flutuador, braço articulado e registro de reposição.
- `acionador` · Botão, haste e balancim que levantam o obturador.
- `valvula` · Obturador, assento e tubo de transbordo.
- `bacia` · Louça curva em corte com aro e anel de distribuição.
- `sifao` · Canal curvo que esvazia a bacia e mantém um selo de água.
- `alimentacao` · Registro e ramal inferior de entrada.
- `indicador` · Ponteiro do nível na cisterna.
- `agua` · Níveis, jatos de lavagem e bolinhas que passam pelo sifão.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O acionador abre o obturador. A cisterna esvazia, a boia desce e a entrada volta a encher o reservatório. Em `falha: "boia_presa"`, a reposição continua e o excedente passa pelo transbordo. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a boia fecha a entrada? Acompanhe o braço conforme o nível sobe.
- Por que o vaso esvazia tão rápido? Veja a água alimentar o sifão e vencer a curva.
- Por que sobra água na bacia? Mostre o selo após o fim da descarga.

## Cuidados

O ciclo e o volume são ilustrativos. A vista frontal mantém a caixa e o sifão expostos.

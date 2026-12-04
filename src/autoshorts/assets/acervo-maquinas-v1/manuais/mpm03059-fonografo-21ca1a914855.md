# M059 · Fonógrafo de cilindro em corte

Modelo procedural em corte para **Cronosfera**.

## Partes

- `base` · Estrado e calços verde-petróleo.
- `gabinete` · Caixa de madeira com corte frontal e guarnição amarela.
- `manivela` · Manípulo que representa a corda do mecanismo.
- `transmissao` · Engrenagens e volante expostos no corte do gabinete.
- `cilindro` · Mandril com revestimento de cera e sulcos aparentes.
- `carro` · Carro da cabeça de leitura e guia longitudinal.
- `agulha` · Ponta que acompanha o sulco do cilindro.
- `diafragma` · Membrana da cabeça que vibra com a agulha.
- `corneta` · Bocal de latão aberto que projeta o som.
- `indicador` · Ponteiro da vibração relativa.
- `fluxo` · Bolinhas que representam a propagação acústica na corneta.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O cilindro gira, o carro se desloca e a agulha vibra no sulco. O diafragma acompanha a vibração. Em `falha: "agulha_levantada"`, o cilindro gira e o sinal acústico some. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Onde está o som no cilindro? Mostre as linhas de cera passando pela agulha.
- Como a vibração vira som audível? Acompanhe a agulha, a membrana e a corneta.
- Para que servem a manivela e as engrenagens? Enquadre o mecanismo por trás da caixa aberta.

## Cuidados

Sulcos e vibração estão ampliados. A visualização de som é esquemática.

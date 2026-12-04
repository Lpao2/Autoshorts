# M064 · Ponte estaiada sob carga

Modelo procedural em corte para **Estrutura Viva**.

## Partes

- `base` · Estrado de exposição verde-petróleo.
- `fundacoes` · Sapatas que recebem os apoios e a torre.
- `encontros` · Apoios extremos do tabuleiro com aparelhos de apoio.
- `torre` · Torre bifurcada com dois montantes inclinados.
- `travessas` · Contraventamento da torre e ligações transversais.
- `tabuleiro` · Pista em painéis com a face da viga exposta.
- `ancoragens` · Blocos onde os estais prendem o tabuleiro.
- `estais` · Cabos em leque com cor variável sob carga.
- `carga` · Veículo com lastro que cruza o vão.
- `indicador` · Mostrador da flecha relativa no vão maior.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. O veículo percorre o tabuleiro. Ele, o tabuleiro e as ancoragens acompanham a flecha ampliada. Os cabos mais próximos da carga ficam acobreados. Em `falha: "carga_parada"`, o veículo fica imobilizado perto do encontro esquerdo.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que uma ponte estaiada tem cabos inclinados? Siga as ligações do tabuleiro até a torre.
- Onde a carga aparece nos cabos? Acompanhe os estais acobreados durante a passagem.
- Para onde vão as forças da torre? Mostre a torre, as travessas e as sapatas.

## Cuidados

As cores e a flecha ilustram a transferência de carga. O demonstrador não calcula tensões estruturais reais.

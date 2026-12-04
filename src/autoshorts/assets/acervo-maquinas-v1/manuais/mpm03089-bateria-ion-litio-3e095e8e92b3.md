# Bateria de íon-lítio em corte

**M03.089 · Energia em Giro** · `MPM03089BateriaIonLitioV1`

Célula prismática aberta com as camadas ampliadas e um circuito externo que alterna carga e descarga.

## Peças e efeitos

- `base` — Pés verdes de apoio.
- `involucro` — Bandeja traseira com a face frontal removida.
- `anodo` — Eletrodo negativo com coletor de cobre e região de grafite.
- `catodo` — Eletrodo positivo com coletor metálico e material ativo.
- `separador` — Membrana porosa que mantém os eletrodos isolados.
- `terminal_negativo` — Borne ligado ao coletor de cobre.
- `terminal_positivo` — Borne ligado ao coletor positivo.
- `circuito` — Percurso externo e chave didática de carga e descarga.
- `indicador` — Ponteiro e faixa que acompanham o nível de carga.
- `fluxo` — Íons em azul e elétrons em amarelo.

## Movimentos e controles

Na carga, íons partem do eletrodo positivo e chegam ao negativo. Na descarga fazem o caminho inverso. Os elétrons se deslocam pelo circuito externo, e a chave inverte a fase com o ponteiro e o nível de carga. Em circuito aberto a tampa da chave levanta e os dois transportes param.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'circuito_aberto'` para o defeito descrito acima.

## Pautas

1. O separador deixa passar o quê? Mostre íons atravessando os poros e elétrons circulando por fora.
2. Para onde vão os íons ao carregar? Acompanhe o fluxo do positivo para o negativo e veja a carga aumentar.
3. O que acontece na descarga? Mostre a inversão das correntes e a queda do nível.

## Cuidados de uso

Os volumes e as cores representam as regiões do modelo de forma esquemática. O cabo representa o percurso por uma fonte ou uma carga externa. Enquadre pelo lado +Z para mostrar o corte.

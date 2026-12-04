# M068 · Farol com lente de Fresnel em corte

Uma fonte fixa no centro da lanterna ilumina um painel giratório de Fresnel. Os anéis refratam os raios divergentes para enviá-los em direções quase paralelas. Modelo para **Lente Aberta**.

## Partes

- `base` · Berço de longarinas que sustenta a maquete.
- `torre` · Embasamento cônico com fiadas, porta e ferragens.
- `varanda` · Piso saliente e guarda-corpo ao redor da lanterna.
- `cupula` · Cobertura nervurada com montantes e abertura frontal.
- `acionamento` · Coroa dentada e pinhão que giram o painel em torno da lâmpada.
- `lampada` · Bulbo translúcido, filamento e contatos fixos.
- `lente` · Painel de anéis prismáticos concêntricos montado em aro metálico.
- `indicador` · Ponteiro que marca a passagem do facho pela direção de referência diante do farol.
- `fluxo` · Raios e pulsos antes, dentro e depois do painel, fora dos alvos de câmera.

## Movimentos e controles

`ligado` aciona a lâmpada e a rotação. `comando` de 0 a 1 regula a velocidade. Em `falha: 'lampada_queimada'`, a coroa continua girando, o filamento se apaga e o indicador deixa de registrar passagem do facho. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que uma lente de Fresnel tem anéis? Mostre os degraus de vidro e acompanhe dois raios até a saída.
- Por que o farol parece piscar à distância? Deixe a câmera fixa enquanto a coroa varre o facho.
- A lâmpada acompanha a lente? Enquadre o bulbo fixo por trás do painel em rotação.

## Cuidados

Mantenha +Z ou três quartos frontal para ver o recorte da lanterna. O desenho dos raios ilustra a colimação com uma única seção óptica e uma distância de saída abreviada.

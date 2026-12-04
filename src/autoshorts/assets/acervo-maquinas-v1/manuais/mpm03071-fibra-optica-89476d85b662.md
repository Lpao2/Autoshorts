# M071 · Fibra óptica em curva e em corte

O cabo ampliado mostra a jaqueta externa, a casca óptica e o núcleo na curva. Os raios se refletem na interface do núcleo antes de chegar ao receptor. Modelo para **Lente Aberta**.

## Partes

- `base` · Berço com pedestais que mantém a fibra suspensa.
- `emissor` · Fonte pulsada com porta de saída e carcaça aletada.
- `acoplamento` · Luva seccionada que alinha a fonte com a fibra.
- `revestimento` · Jaqueta de proteção aberta, com bordo amarelo e cintas exteriores.
- `casca` · Camada óptica de índice menor ao redor do núcleo.
- `nucleo` · Guia transparente onde a luz se propaga, inclusive na curva.
- `receptor` · Fotodetector montado no terminal de saída.
- `indicador` · Ponteiro que acompanha a intensidade recebida, defasada da fonte.
- `fluxo` · Feixes poligonais e pulsos fora dos alvos de câmera. Os vértices dos raios seguem a superfície do núcleo.

## Movimentos e controles

`ligado` aciona a fonte e `comando` regula a cadência de 0 a 1. A intensidade da fonte, os pulsos em trânsito e o sinal recebido mudam ao longo do ciclo. `falha: 'desacoplada'` desloca a luva, interrompe o feixe na fibra e zera o indicador. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a luz não escapa na curva? Acompanhe os pontos de reflexão nos limites do núcleo.
- O que diferencia núcleo, casca e jaqueta? Enquadre o trecho com as três camadas abertas.
- Como chega um sinal ao outro lado? Compare o emissor pulsando com a resposta do receptor e acione o desacoplamento.

## Cuidados

Use +Z para acompanhar os dois raios ao longo da curva. O diâmetro é ampliado e o caminho usa óptica de raios no plano do corte, sem simular perdas ou modos de onda.

# Moedeiro separador

`MPM03133MoedeiroSeparadorV1` · Grana Clara

Separador aberto de três diâmetros, com uma rampa inclinada sobre três coletores. As fichas são discos geométricos genéricos.

## Partes

- `base` — Berço com dois pés e fixações.
- `entrada` — Boca alta com paredes convergentes.
- `dosador` — Disco com bolsões que liberam as fichas.
- `rampa` — Trilho inclinado com três vãos crescentes.
- `separadores` — Calhas e portinholas de cada tamanho.
- `coletores` — Três bandejas que recebem as fichas separadas.
- `fichas` — Discos genéricos sem inscrições.
- `indicador` — Ponteiro de passagem.

## Movimentos e controles

O dosador libera uma ficha por vez, as fichas giram sobre a rampa e caem na abertura do seu tamanho. As portinholas amortecem a queda e o indicador responde à passagem.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "rampa_obstruida"` — O dosador para, uma ficha fica retida na entrada e a leitura cai.

## Usos em vídeo

1. Como uma máquina separa moedas por tamanho? Acompanhe a ficha menor até o primeiro vão.
2. Por que uma ficha grande segue adiante? Veja a distância entre os apoios.
3. Como se evita a chegada de várias fichas juntas? Aproxime o disco dosador.

## Cuidados

O aparelho compara diâmetros. A posição das aberturas e os tempos de queda são didáticos.

# Caixa registradora mecânica

`MPM03136CaixaRegistradoraMecanicaV1` · Grana Clara

Registradora de balcão em corte, com teclas, rodas acumuladoras e gaveta de divisórias. O dinheiro é representado por fichas e retângulos lisos.

## Partes

- `base` — Pés e berço de balcão.
- `carcaca` — Laterais inclinadas e caixa do visor.
- `teclado` — Fileiras de teclas sobre hastes mecânicas.
- `alavancas` — Barras que transferem a força das teclas.
- `acumulador` — Rodas que avançam em passos.
- `visor` — Discos de leitura com marcas geométricas.
- `trinco` — Lingueta da gaveta.
- `gaveta` — Bandeja móvel com dinheiro abstrato.
- `indicador` — Mostrador qualitativo da operação.

## Movimentos e controles

As teclas descem em sequência e suas alavancas fazem girar as rodas de soma. O trinco recua, a gaveta desliza e o indicador acompanha a operação.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "gaveta_travada"` — As teclas e a transmissão param e a gaveta permanece fechada.

## Usos em vídeo

1. Como a tecla aciona uma engrenagem? Siga a haste e a alavanca até os dentes.
2. Como a soma se acumula? Compare os passos das quatro rodas.
3. O que libera a gaveta? Observe a lingueta recuando e a bandeja nas guias.

## Cuidados

A adição é ilustrada por incrementos e marcas geométricas. Os retângulos da gaveta são adereços abstratos sem estampas.

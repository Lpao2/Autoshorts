# M085 · Debulhadora de milho em corte

Modelo procedural em corte para **Colheita 3D**.

## Partes

- `base` · Berço com sapatas e escoras.
- `moega` · Funil de alimentação das espigas.
- `carcaca` · Meia caixa do cilindro, marcada em amarelo.
- `cilindro` · Tambor axial com batedores distribuídos ao redor.
- `concavo` · Grade curva que deixa os grãos passarem.
- `calha_graos` · Plano inclinado que recolhe os grãos.
- `saida_sabugos` · Rampa lateral para sabugos inteiros.
- `transmissao` · Polias, correia e marca de curso.
- `indicador` · Mostrador da carga relativa no cilindro.
- `fluxo` · Espigas, grãos e sabugos em movimento.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. As espigas caem da moega, o cilindro gira e o côncavo separa os grãos que caem por baixo. Os sabugos saem pela calha lateral. Em `falha: "cilindro_bloqueado"`, o cilindro e a alimentação ficam parados.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como os grãos se soltam da espiga? Observe os batedores junto à grade.
- Por que o sabugo sai por outro lado? Compare as duas calhas.
- O que acontece quando o cilindro bloqueia? Mostre a parada simultânea da alimentação.

## Cuidados

O côncavo tem abertura real entre as barras. Grãos e sabugos foram ampliados para acompanhar as duas saídas.

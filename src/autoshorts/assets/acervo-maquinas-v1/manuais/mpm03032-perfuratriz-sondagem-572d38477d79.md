# M032 · Perfuratriz de sondagem em corte

Modelo procedural em corte para **Do Fundo da Terra**.

## Partes

- `base` · Berço das camadas e sapatas niveladas do cabeçote.
- `camadas` · Pacote de rochas em faixas, aberto no plano da sondagem.
- `mastro` · Coluna com guias, carrinho e travessa de apoio.
- `acionamento` · Unidade de rotação que desloca a coluna de perfuração.
- `haste` · Coluna oca com luvas de união e duas marcas de rotação.
- `barrilete` · Tubo portatestemunho, com a frente aberta no corte.
- `broca` · Coroa anular de corte, com segmentos diamantados na borda.
- `testemunho` · Núcleo cilíndrico das camadas que sobe dentro do tubo.
- `guincho` · Tambor, cabo e roldana de recolhimento.
- `indicador` · Mostrador da profundidade percorrida pela broca.
- `cavacos` · Pequenos fragmentos que saem da borda de corte.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A broca desce girando, corta em anel e o núcleo sobe pelo barrilete. Em `falha: "travamento"`, o avanço e o giro da broca param. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a broca é oca? Mostre a coroa cortando ao redor do testemunho.
- Como o geólogo reconhece as camadas? Compare as faixas de rocha com o cilindro retirado.
- Como saber até onde a broca chegou? Acompanhe o ponteiro e a posição da coroa.

## Cuidados

Use a câmera frontal para mostrar o núcleo dentro do barrilete. A profundidade é ilustrativa.

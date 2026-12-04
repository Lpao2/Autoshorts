# M053 · Aquecedor a gás de passagem em corte

Modelo procedural em corte para **Casa em Corte**.

## Partes

- `base` · Base do painel e pés de sustentação.
- `carcaca` · Gabinete com a frente aberta e o contorno amarelo do corte.
- `entrada_fria` · Conexão e registro do ramal de água fria.
- `sensor` · Diafragma e haste que respondem à passagem de água.
- `valvula` · Corpo e obturador que liberam combustível ao queimador na demonstração.
- `queimador` · Coletor inferior com fileira de bicos.
- `serpentina` · Tubo que passa pelas aletas do trocador de calor.
- `exaustao` · Coifa e duto que encaminham os gases quentes para cima.
- `saida_quente` · Ramal de água aquecida após a serpentina.
- `indicador` · Ponteiro da temperatura na saída.
- `fluxo` · Bolinhas da água fria e quente e pequenas chamas animadas.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A passagem de água move o sensor e habilita a chama na demonstração. O tubo recebe calor através das aletas. Em `falha: "vazao_baixa"`, há pouca circulação e a chama permanece apagada. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a chama acende quando a água começa a correr? Enquadre o sensor e o queimador.
- Onde a água esquenta? Acompanhe o percurso azul e a passagem pela serpentina.
- O que acontece com pouca vazão? Compare o queimador e o termômetro nos dois estados.

## Cuidados

A sequência mostra o princípio de funcionamento, com indicadores relativos.

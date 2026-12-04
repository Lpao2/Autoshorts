# M057 · Trabuco de contrapeso em maquete histórica

Modelo procedural em corte para **Cronosfera**.

## Partes

- `base` · Estrado verde-petróleo da maquete.
- `estrutura` · Cavalete de madeira com travessas, chapas e aro amarelo.
- `eixo` · Mancais e pivô da viga.
- `braco` · Viga de madeira que gira no pivô.
- `contrapeso` · Caixa suspensa que baixa quando a viga sobe.
- `funda` · Bolsa cenográfica que inclina no extremo do braço.
- `peca_cenica` · Objeto macio da demonstração que passa da bolsa para o coletor.
- `coletor` · Bandeja acolchoada da maquete.
- `indicador` · Ponteiro da inclinação da viga.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O contrapeso desce, a viga sobe e a bolsa deposita a peça cenográfica na bandeja. Em `falha: "demonstracao_pausada"`, a maquete mantém uma pose de exposição. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que uma extremidade sobe quando a outra baixa? Veja a relação entre o peso e o braço.
- Onde o braço se apoia? Enquadre o eixo entre os mancais e as escoras do cavalete.
- Como a maquete encena o movimento? Observe a bolsa passando a peça diretamente à bandeja.

## Cuidados

Maquete cinemática de museu. A peça cenográfica percorre uma animação de depósito no coletor.

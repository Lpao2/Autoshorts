# M034 · Bomba de petróleo em corte

Modelo procedural em corte para **Do Fundo da Terra**.

## Partes

- `base` · Berço que apoia as camadas e a fundação da unidade.
- `camadas` · Rocha cortada atrás do revestimento do poço.
- `redutor` · Motor aletado e redutor que acionam o eixo em baixa rotação.
- `contrapeso` · Manivela com massas de equilíbrio e pino da biela.
- `biela` · Ligação articulada da manivela ao braço traseiro do balancim.
- `balancim` · Viga sobre o cavalete e cabeça curva que move a haste.
- `haste` · Haste polida, união e coluna de hastes dentro do poço.
- `tubulacao` · Cabeça do poço, linha de produção e revestimento em corte.
- `bomba` · Cilindro de fundo, êmbolo móvel e válvula de admissão.
- `indicador` · Ponteiro do curso da haste.
- `oleo` · Bolinhas que sobem na coluna de produção e saem pela lateral.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A manivela gira com os contrapesos, a biela oscila a viga e a haste aciona o êmbolo. Em `falha: "correia_rompida"`, o acionamento perde a transmissão e o bombeio para. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o cavalo de pau puxa a haste? Siga manivela, biela e balancim.
- Onde está a bomba? Mostre a haste atravessando o revestimento até o êmbolo no fundo.
- Por onde sai o petróleo? Acompanhe as bolinhas subindo pela tubulação e saindo pela cabeça do poço.

## Cuidados

Mantenha o corte geológico voltado para a câmera. O poço foi encurtado para mostrar superfície e fundo no mesmo quadro.

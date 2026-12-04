# M030 · Secador de grãos com elevador de canecas

Modelo procedural em corte para **Colheita 3D**.

## Partes

- `base` · Chassi da central de secagem.
- `moega` · Funil no chão onde o grão úmido é despejado.
- `elevador` · Elevador de canecas com frente de vidro, correia, polias e a bica até a torre.
- `torre` · Torre de secagem com frente de vidro, venezianas e telhado.
- `calhas` · Calhas em V invertido por onde o ar quente atravessa a massa de grãos.
- `fornalha` · Fornalha com chama, chaminé e duto até a torre.
- `ventilador` · Rotor que empurra o ar quente para a torre.
- `descarga` · Rolos dosadores, rosca transportadora e o monte de grão seco.
- `graos` · Grãos nas canecas, na bica, descendo pela torre (verdes de úmidos em cima, dourados de secos embaixo) e saindo.
- `ar` · Ar quente (laranja) atravessando as calhas e vapor saindo pela esquerda.
- `indicador` · Umidade do grão na saída e termômetro do ar.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. As canecas sobem cheias e descem vazias; o grão desce devagar pela torre enquanto o ar quente atravessa as calhas, e muda de cor ao secar. Com `falha: 'ar_frio'` a chama apaga, o ar fica azul, o vapor some e o grão sai úmido (umidade alta no ponteiro). A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que o grão precisa secar antes de guardar? Mostre a cor mudando da parte de cima para a de baixo.
- Como o grão sobe até o topo? Acompanhe uma caneca do pé ao alto do elevador.
- O que acontece se a fornalha apaga? Compare o ponteiro de umidade com ar quente e com ar frio.

## Cuidados

Ar e grãos têm trajetórias ilustrativas. A troca de cor do grão marca a secagem.

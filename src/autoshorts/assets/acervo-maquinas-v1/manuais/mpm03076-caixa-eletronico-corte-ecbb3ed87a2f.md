# M076 · Caixa eletrônico em corte

Terminal de saque com a metade direita aberta. A pilha, o separador e o caminho até a boca ficam no mesmo plano de leitura. Modelo para **Grana Clara**.

## Partes

- `base` · Sapatas e estrutura inferior do gabinete.
- `console` · Painel de operação com tela, teclas e fenda de cartão genéricas.
- `cassetes` · Três gavetas de suprimento, uma aberta no plano do corte.
- `empurrador` · Prensa com molas que repõe a pilha no plano de coleta.
- `separador` · Rolo coletor e rolo retardador que deixam passar uma folha por vez.
- `correias` · Transporte vertical com correias pareadas, polias e travessas móveis.
- `desvio` · Guias curvas e pequena comporta que alinham a folha com a saída.
- `boca` · Fenda frontal, bandeja e obturador que se abre na entrega.
- `cedula` · Folha cenográfica que acompanha o percurso até a bandeja.
- `indicador` · Luzes que mudam entre coleta, transporte e entrega.

## Movimentos e controles

O empurrador ergue a pilha, os rolos destacam uma folha e as correias a levam até a comporta. O obturador abre na entrega. Com `falha: 'folha_retida'`, a folha para antes da boca e a luz de alerta acende. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o caixa tira uma nota por vez? Mostre a pilha e o par coletor-retardador.
- Por onde o dinheiro passa depois de sair do cassete? Acompanhe a subida e a curva da guia.
- O que ocorre se a folha ficar presa? Pare o transporte, mostre a boca fechada e acenda o alerta.

## Cuidados

Use +Z para seguir o caminho inteiro. A folha tem apenas formas abstratas e serve como representação cenográfica. Use closes para mostrar o contato entre os rolos.

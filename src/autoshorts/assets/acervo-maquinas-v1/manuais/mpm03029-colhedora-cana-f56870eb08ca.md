# M029 · Colhedora de cana em corte

Modelo procedural em corte para **Colheita 3D**.

## Partes

- `base` · Chassi e o talhão de cana na frente da máquina.
- `esteira` · Esteira de trás (a da frente foi cortada) com garras andando.
- `despontador` · Tambor com facas que corta a ponta (o palmito) da cana.
- `divisores` · Dois cones com espiral que levantam a cana tombada.
- `corte_base` · Dois discos com facas rente ao chão que cortam o colmo.
- `rolos` · Pares de rolos que puxam a cana deitada até o picador.
- `picador` · Dois tambores com facas que cortam a cana em toletes.
- `extrator` · Coifa com ventilador que sopra a palha para fora.
- `elevador` · Esteira inclinada de taliscas que leva os toletes para o transbordo.
- `cabine` · Cabine do operador.
- `cana` · Colmos em pé com nós e ponta de folhas, colmos deitados nos rolos e toletes no elevador.
- `indicador` · Impureza vegetal da carga e luz do picador.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. A cana em pé chega, perde a ponta no despontador, é cortada rente ao chão, tomba, passa pelos rolos e vira toletes no picador; a palha sai pela coifa e os toletes sobem pelo elevador. Com `falha: 'extrator_parado'` o ventilador para, a palha sobe junto com a cana e o ponteiro de impureza vai ao vermelho. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a colhedora corta a cana? Acompanhe um colmo do corte de base até os toletes.
- Por que a cana chega limpa na usina? Compare o extrator ligado e parado.
- Para que servem os cones com espiral? Mostre os divisores levantando a cana tombada.

## Cuidados

A lateral da frente foi cortada. Os colmos são simplificados (nós e ponta de folhas).

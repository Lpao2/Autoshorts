# M078 · Detector de cédulas por UV e sensor magnético

Validador em corte com via inclinada para a câmera. Dois papéis abstratos alternam entre a bandeja de aceitação e a de rejeição. Modelo para **Grana Clara**.

## Partes

- `base` · Berço com tampa traseira e bordas amarelas da abertura.
- `entrada` · Mesa estriada que alinha o papel antes da leitura.
- `roletes` · Pares de tração com anéis e polias à vista.
- `modulo_uv` · Emissor, refletor e anteparo da estação ultravioleta.
- `sensor_magnetico` · Cabeça leitora com núcleo e chicote até o controlador.
- `notas` · Folhas cenográficas com padrões geométricos distintos.
- `separador` · Comporta oscilante com biela de acionamento.
- `saida_aceita` · Canal superior que recebe a folha aceita.
- `saida_rejeitada` · Bandeja inferior que recebe a folha rejeitada.
- `indicador` · Módulo de luzes para leitura, aceitação e rejeição.
- `fluxo` · Representação da área iluminada e dos pulsos de leitura, fora dos alvos de câmera.

## Movimentos e controles

Cada ciclo alimenta uma folha. Os rolos puxam o papel, a estação UV revela o padrão ilustrativo, o sensor magnético sinaliza a leitura e a comporta gira. `falha: 'luz_uv_apagada'` desativa a verificação UV e encaminha as duas amostras à rejeição. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que a luz UV revela? Compare a aparência das duas folhas no campo violeta.
- Por que há um segundo sensor? Mostre a cabeça magnética e o pulso no chicote.
- Para onde vai a folha rejeitada? Acompanhe a mudança de posição da comporta e as duas bandejas.

## Cuidados

Os padrões são fictícios e os dois sensores foram ampliados. A rejeição representa um resultado didático de triagem.

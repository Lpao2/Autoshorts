# M014 · Nacele eólica em corte

Modelo procedural em corte para **Energia em Giro**.

## Partes

- `base` · Base didática da torre e rolamento de orientação.
- `nacele` · Carcaça parcial com nervuras e aro de corte.
- `rotor` · Cubo e três pás no eixo lento.
- `multiplicadora` · Par de engrenagens e eixos com relação de velocidade.
- `freio` · Disco ventilado e pinça no eixo rápido.
- `gerador` · Rotor e bobinas expostas do gerador.
- `anemometro` · Copos sensíveis ao vento e vento indicado por partículas.
- `indicador` · Luz elétrica e ponteiro de giro.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'freio_acionado'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Qual eixo gira mais rápido? Compare as marcas na multiplicadora.
- Como o freio segura o rotor? Mostre a pinça aproximando do disco.
- Como a nacele mede o vento e produz energia? Mostre o anemômetro e a luz do gerador.

## Cuidados

A torre é abreviada. As rotações e o vento são ilustrativos.

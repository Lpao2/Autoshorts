# Ponte rolante

`MPM03107PonteRolanteV1` · Fábrica em Movimento

Uma ponte de duas vigas corre sobre trilhos elevados, com trolley em cima e carga pendurada no moitão.

## Partes

- `base` — Placa de exposição e sapatas do pórtico.
- `colunas` — Pilares e contraventamentos laterais.
- `trilhos` — Dois caminhos paralelos por onde a ponte avança.
- `ponte` — Viga dupla com rodas nas cabeceiras.
- `carro` — Carrinho que percorre transversalmente as duas vigas.
- `talha` — Motor, tambor e transmissão abertos de frente.
- `gancho` — Moitão pendurado em dois ramais e gancho de içamento.
- `carga` — Caixa com cintas e pontos de suspensão.
- `indicador` — Ponteiro auxiliar que acompanha o curso da elevação.

## Movimentos e controles

A ponte corre em profundidade, o carro atravessa a viga e a talha recolhe os cabos. O ponteiro acompanha o içamento.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "fim_de_curso"` — O carro desacelera até o batente e a talha mantém a carga elevada.

## Usos em vídeo

1. Como a carga vai a qualquer ponto da área? Mostre separadamente ponte, carro e talha.
2. Por que o gancho tem dois ramais? Aproxime tambor e moitão.
3. Onde o movimento para? Demonstre a chegada ao fim de curso.

## Cuidados

A carga é ilustrativa. Use o conjunto para mostrar as três direções de movimento.

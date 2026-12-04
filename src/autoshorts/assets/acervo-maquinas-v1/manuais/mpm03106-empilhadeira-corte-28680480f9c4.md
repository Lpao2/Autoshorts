# Empilhadeira em corte

`MPM03106EmpilhadeiraCorteV1` · Fábrica em Movimento

A empilhadeira mostra a cabine, o contrapeso e o mastro aberto com dois garfos que sobem com um palete.

## Partes

- `base` — Berço e placa de exposição.
- `chassi` — Carroceria com rodas, estribo e compartimento aberto.
- `contrapeso` — Bloco traseiro moldado com nervuras e pontos de fixação.
- `cabine` — Assento, volante e proteção do operador.
- `mastro` — Perfis verticais e guias do porta-garfos.
- `cilindro` — Corpo em corte e haste do elevador hidráulico.
- `correntes` — Elos e rodas superiores que tracionam o carro.
- `garfos` — Duas lâminas em L fixas ao carro móvel.
- `palete` — Estrado de madeira com volumes de carga.
- `indicador` — Leitura de esforço hidráulico durante a elevação.
- `oleo` — Pulsos de fluido hidráulico no ramal dianteiro.

## Movimentos e controles

A haste estende, as rodas e elos da corrente avançam e o carro, os garfos e a carga sobem. O ponteiro acompanha o esforço hidráulico.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "valvula_travada"` — O comando varia no mostrador auxiliar, mas o garfo e o palete permanecem embaixo.

## Usos em vídeo

1. O que puxa os garfos? Acompanhe o cilindro, as correntes e o carro do mastro.
2. Por que a empilhadeira é pesada atrás? Enquadre o contrapeso e o palete na mesma vista.
3. Onde a carga apoia? Mostre as duas lâminas sob o estrado durante a subida.

## Cuidados

O movimento serve para explicar o mecanismo. Carga, alcance e pressão são ilustrativos.

# M061 · Comandos de voo por cabos em corte

Modelo procedural em corte para **Voo por Dentro**.

## Partes

- `base` · Berço de apoio da fuselagem.
- `fuselagem` · Meia casca com cavernas e longarina de corte amarela.
- `cabine` · Banco e contorno do para-brisa.
- `manche` · Comando articulado de arfagem.
- `pedais` · Comando do leme com superfícies estriadas.
- `polias` · Roldanas guiando os cabos na fuselagem.
- `cabos` · Trechos de transmissão por cabo.
- `deriva` · Parte fixa da cauda vertical com nervuras.
- `leme` · Superfície vertical articulada.
- `profundor` · Superfícies articuladas do estabilizador horizontal.
- `indicador` · Ponteiro de deflexão do profundor.
- `fluxo` · Marcas de deslocamento no cabo do profundor.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. O manche muda o ângulo do profundor e os pedais mudam o ângulo do leme. As polias e as marcas de curso mostram o deslocamento ao longo da fuselagem. Em `falha: "cabo_afrouxado"`, o profundor permanece neutro enquanto o manche se move.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o manche mexe uma peça na cauda? Siga os cabos desde a cabine.
- O que os pedais comandam? Observe o leme girar sobre a deriva.
- Qual a diferença entre as duas superfícies? Compare os eixos do profundor e do leme.

## Cuidados

O recorte encurta a fuselagem. As marcas no cabo indicam curso relativo e o mostrador indica a deflexão do profundor.

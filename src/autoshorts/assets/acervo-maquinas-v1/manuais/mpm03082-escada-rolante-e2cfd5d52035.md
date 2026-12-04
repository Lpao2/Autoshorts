# M082 · Escada rolante em corte com retorno dos degraus

Escada rolante com a lateral aberta sob a balaustrada de vidro. Os degraus se nivelam nos patamares e viram sobre as rodas de retorno. Modelo para **Cidade por Dentro**.

## Partes

- `base` · Treliça, sapatas e aro amarelo da lateral aberta.
- `trilhos` · Guias de subida e de retorno que impõem a trajetória.
- `degraus` · Degraus estriados com eixo e roletes de apoio.
- `corrente_degraus` · Elos em movimento no nível de cada eixo de degrau.
- `patamares` · Pisos estriados e placas-pente nos desembarques.
- `corrimao` · Correias com marcadores móveis e suportes envidraçados.
- `motor` · Motor aletado, acionamento e roda superior de tração.
- `retorno` · Roda inferior onde cada degrau vira para voltar ao patamar.
- `indicador` · Mostrador de velocidade relativa e sinal de parada.

## Movimentos e controles

O acionamento puxa os elos, os degraus sobem, se nivelam e viram para o retorno. Os marcadores mostram que o corrimão acompanha o deslocamento. `falha: 'parada_seguranca'` imobiliza degraus, rodas e corrimão e acende o sinal. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Para onde vai o degrau depois do pente? Acompanhe a virada e o retorno invertido.
- Por que o degrau fica horizontal na subida? Mostre os roletes guiados e a geometria das pistas.
- Como o corrimão acompanha o passageiro? Compare os marcadores do corrimão e da corrente.

## Cuidados

Enquadre a lateral +Z para seguir o retorno. A escala do indicador é relativa e a escada tem um percurso encurtado.

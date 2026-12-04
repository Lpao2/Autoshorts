# M081 · Elevador de prédio com máquina de tração em corte

Elevador de três níveis com a face frontal do poço aberta, cabine envidraçada e máquina de tração sobre as guias. Modelo para **Cidade por Dentro**.

## Partes

- `base` · Poço, amortecedores inferiores e estrutura que marca o corte.
- `andares` · Patamares com soleiras e portas de pavimento ao fundo.
- `cabine` · Cabine envidraçada, piso e teto com estrutura exposta.
- `portas_cabine` · Folhas da porta que correm lateralmente na parada.
- `guias` · Trilhos verticais e suportes aparafusados.
- `contrapeso` · Pilhas de placas que equilibram parcialmente a cabine.
- `cabos` · Cabos de tração sobre polias até o contrapeso e a cabine.
- `motor` · Motor aletado, eixo e polia de tração em movimento.
- `freio_seguranca` · Cunhas do paraquedas e alavanca no quadro da cabine.
- `limitador` · Polia independente e cabo que comandam a proteção contra sobrevelocidade.
- `indicador` · Mostrador relativo de posição e sinal de acionamento do freio.

## Movimentos e controles

O motor gira, a cabine e o contrapeso se deslocam em sentidos opostos e as portas se abrem após o nivelamento. `falha: 'sobrevelocidade'` mostra um deslocamento abreviado, a ação do limitador e o encaixe das cunhas nas guias. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que há um peso do outro lado? Compare a direção do contrapeso com a da cabine.
- Como a cabine para no andar? Veja a altura indicada, o nivelamento e a abertura das portas.
- O que segura a cabine na falha ilustrada? Mostre o limitador, a alavanca e as duas cunhas.

## Cuidados

O poço foi comprimido a três níveis. A demonstração de sobrevelocidade representa o acionamento mecânico com distâncias relativas.

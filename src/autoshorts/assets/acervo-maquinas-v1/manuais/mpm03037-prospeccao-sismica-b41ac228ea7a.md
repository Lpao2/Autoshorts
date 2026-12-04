# M037 · Prospecção sísmica em corte

Modelo procedural em corte para **Do Fundo da Terra**.

## Partes

- `base` · Berço da seção geológica e contorno do corte.
- `camadas` · Estratos com interfaces onde parte da energia sísmica é refletida.
- `chassi` · Carroceria do caminhão vibrador com pneus, eixos e degraus.
- `cabine` · Cabine do caminhão com vidros, faróis e retrovisores.
- `vibrador` · Unidade traseira com conjunto hidráulico e massa oscilante.
- `placa` · Placa que encosta no solo e transmite a vibração.
- `geofones` · Sensores com estacas e cabos distribuídos sobre a superfície.
- `sismograma` · Monitor com traços dos primeiros retornos e das reflexões.
- `indicador` · Mostrador da intensidade da fonte.
- `fluxo` · Frentes de onda descendo e sinais refletidos voltando aos geofones.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A placa baixa e vibra, a onda percorre o corte e os três traços aparecem com atrasos distintos. Em `falha: "geofone_desligado"`, o último canal fica sem sinal e seu sensor apaga. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como as ondas revelam o subsolo? Mostre o caminho até uma interface e o eco retornando à superfície.
- Para que serve a placa do caminhão? Enquadre a descida e a vibração junto ao terreno.
- Por que os traços chegam em tempos diferentes? Compare os três sensores com as três linhas do mostrador.

## Cuidados

O corte comprime a profundidade e os tempos de propagação para fins didáticos.

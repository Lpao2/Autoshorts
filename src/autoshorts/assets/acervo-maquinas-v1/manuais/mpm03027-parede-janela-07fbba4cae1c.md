# M027 · Parede e janela em corte

Modelo procedural em corte para **Casa em Corte**.

## Partes

- `base` · Piso e apoios das duas amostras.
- `parede_simples` · Alvenaria sem isolamento, exposta no corte.
- `parede_isolada` · Corte com montantes e manta isolante.
- `vidro_simples` · Caixilho com uma lâmina de vidro.
- `vidro_duplo` · Caixilho com duas lâminas e espaçador.
- `calor_simples` · Setas de calor no trecho com vidro simples e parede sem manta.
- `calor_isolada` · Setas de calor no trecho com vidro duplo e parede isolada.
- `termometros` · Dois termômetros de resposta comparável.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Selecione `falha: 'isolamento_umido'` para ver o funcionamento degradado. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por onde o calor passa mais rápido? Compare setas e termômetros sob o mesmo ciclo.
- Como reconhecer um vidro duplo em corte? Aproxime as duas lâminas e o espaçador.
- Onde o isolante fica? Veja a manta entre os montantes.

## Cuidados

Os termômetros usam escala relativa. O desenho compara tendências de transferência, sem simular temperatura real.

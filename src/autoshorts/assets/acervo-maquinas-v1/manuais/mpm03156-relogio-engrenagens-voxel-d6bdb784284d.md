# Relógio de engrenagens voxel

`MPM03156RelogioEngrenagensVoxelV1` · Tropa Pixel

Relógio mecânico de peso com caixa frontal aberta. O peso fornece energia, o trem transmite o movimento e o escape, regulado pelo pêndulo, libera o giro em passos.

## Partes

- `base` — Estrado verde-petróleo com acabamento metálico na borda.
- `caixa` — Moldura de madeira com ferragens amarelas na borda da abertura.
- `mostrador` — Disco creme com doze marcas e sem algarismos.
- `ponteiros` — Ponteiro curto laranja para horas e ponteiro longo azul para minutos.
- `tambor` — Carretel que libera o cordão do peso e transmite a rotação à primeira roda.
- `trem` — Engrenagem intermediária que gira em sentido oposto ao tambor.
- `escape` — Roda azul com duas palhetas que se alternam no avanço de um dente.
- `pendulo` — Vareta com disco de latão que balança sob o mostrador.
- `peso` — Massa suspensa que desce à medida que o tambor solta o cordão.
- `indicador` — Cursor que acompanha a altura do peso e sinaliza bloqueio em vermelho.

## Movimentos e controles

A cada meia oscilação do pêndulo, o escape permite um pequeno avanço. Tambor e trem dão passos em sentidos opostos, o peso desce e o ponteiro de minutos avança doze vezes o ângulo do ponteiro de horas.

`ligado` inicia ou para a demonstração. `comando` ajusta o ritmo de 0 a 1. `duracao` aceita 90 a 3600 s e tem padrão de 120 s. Em `falha: "escape_travado"`, o conjunto fica parado e o cursor fica vermelho.

## Usos em vídeo

1. De onde vem a energia do relógio? Acompanhe o peso descendo e o tambor liberando o cordão a cada passo.
2. Como o relógio evita que o peso caia de uma vez? Compare as palhetas do escape com o balanço do pêndulo.
3. Por que um ponteiro anda mais devagar? Compare os dois arcos percorridos a partir do mesmo pulso.

## Cuidados de uso

Enquadre por +Z para ver o mostrador, o trem e o peso juntos. A cadência foi acelerada para leitura em vídeo. O curso do peso reinicia periodicamente para repetir a demonstração. O perfil dos dentes e a ligação entre a âncora e o pêndulo são esquemáticos.

# M040 · Extrusora de alimentos em corte

Modelo procedural em corte para **Prato Limpo**.

## Partes

- `base` · Estrado com berços e pés nivelados.
- `moega` · Funil de massa com a borda frontal cortada.
- `acionamento` · Motor, redutor e luva de acoplamento da rosca.
- `camisa` · Canhão com a metade frontal removida.
- `rosca` · Eixo helicoidal que transporta e comprime a massa.
- `aquecimento` · Bandas térmicas em torno da metade traseira da camisa.
- `matriz` · Disco com orifícios por onde a massa sai sob pressão.
- `faca` · Lâminas giratórias que porcionam a massa à saída da matriz.
- `coletor` · Calha que recebe as porções cortadas e expandidas.
- `indicador` · Mostrador da carga da rosca.
- `fluxo` · Massa na moega, no canal helicoidal e em porções na saída.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. A rosca empurra a massa até os furos da matriz. As lâminas cortam a massa, que expande na saída. Em `falha: "matriz_obstruida"`, a rosca desacelera, a carga sobe e a descarga cessa. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a rosca carrega a massa? Enquadre a hélice e siga as porções dentro da camisa.
- Por que o alimento expande na saída? Compare o fio extrudado com as porções após o corte.
- Para que serve a faca? Observe a frequência dos cortes e as porções caindo na calha.

## Cuidados

A expansão e a escala de carga são ilustrativas. Use a vista de frente para acompanhar a rosca inteira.

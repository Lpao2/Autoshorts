# M035 · Célula de flotação em corte

Modelo procedural em corte para **Do Fundo da Terra**.

## Partes

- `base` · Estrado com pés, flanges e travessas.
- `tanque` · Cuba com a parede frontal retirada e a borda do corte em amarelo.
- `alimentacao` · Canal que traz a polpa para dentro da cuba.
- `acionamento` · Motor vertical, redutor e acoplamento.
- `rotor` · Eixo com pás para agitar a polpa e dispersar ar.
- `estator` · Anel estacionário de aletas ao redor do rotor.
- `raspador` · Eixo com pás que encaminham a espuma para a borda.
- `concentrado` · Calha que recolhe a espuma carregada de minério.
- `rejeito` · Bocal e válvula para retirar a polpa residual.
- `indicador` · Ponteiro da intensidade da aeração.
- `agua` · Polpa mantida translúcida para ler as pás no interior.
- `bolhas` · Bolhas com grãos aderidos e espuma que chega à calha.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O rotor agita a polpa, as bolhas levam os grãos aderidos à espuma e as pás empurram a espuma para a calha. Em `falha: "ar_interrompido"`, a agitação continua e a espuma desaparece. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como separar minério com bolhas? Acompanhe os grãos aderidos subindo até a espuma.
- Qual é o papel do rotor? Mostre as pás girando dentro do estator.
- Onde sai cada fração? Compare a calha de espuma com a válvula baixa de rejeito.

## Cuidados

As cores e as bolhas ilustram o princípio. Preserve a vista frontal e a diferença entre as duas saídas.

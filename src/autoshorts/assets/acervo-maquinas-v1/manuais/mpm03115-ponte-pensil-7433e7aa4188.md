# Ponte pênsil

`MPM03115PontePensilV1` · Estrutura Viva

A ponte tem dois pórticos de suspensão, cabos curvos e um veículo que atravessa um tabuleiro aparente.

## Partes

- `base` — Berço da maquete e apoios junto às margens.
- `ancoragens` — Blocos que recebem os cabos principais nas extremidades.
- `torres` — Pórticos que elevam os cabos acima do tabuleiro.
- `cabos_principais` — Cabos contínuos entre as ancoragens, com um vão principal e dois laterais.
- `pendurais` — Tirantes verticais entre os cabos e o tabuleiro.
- `tabuleiro` — Piso estrutural, travessas e longarinas laterais.
- `veiculo` — Carga móvel que percorre o vão.
- `indicador` — Mostrador de deslocamento no centro do tabuleiro.

## Movimentos e controles

O veículo cruza o vão, o tabuleiro flete, cabos e pendurais acompanham o deslocamento. O mostrador acusa a flecha.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "vento_lateral"` — O tabuleiro oscila lateralmente e os pendurais acompanham o movimento.

## Usos em vídeo

1. Onde termina a força que vem do tabuleiro? Siga pendurais, cabos, torres e ancoragens.
2. O que muda quando a carga passa no meio? Aproxime as travessas e observe a flexão.
3. Como uma oscilação aparece no conjunto? Ative o vento lateral e veja os movimentos relativos.

## Cuidados

As deformações estão ampliadas para leitura. O modelo representa a topologia de uma ponte pênsil.

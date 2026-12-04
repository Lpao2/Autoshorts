# Portão eletrônico deslizante

`MPM03110PortaoEletronicoDeslizanteV1` · Casa em Corte

O portão de barras desliza à vista sobre o trilho, com transmissão e sensores no lado dianteiro.

## Partes

- `base` — Base de exposição e trilho inferior.
- `postes` — Duas colunas com batente, guias e fixações.
- `portao` — Folha metálica e seu par de roldanas.
- `motor` — Automatizador aberto com estator e acoplamento.
- `pinhao` — Engrenagem que aciona a cremalheira.
- `cremalheira` — Barra dentada presa ao lado inferior da folha.
- `sensores` — Par de fotocélulas que vigia a passagem.
- `fins_curso` — Acionadores próximos às extremidades da folha.
- `indicador` — Luz de atividade e leitura auxiliar do curso.
- `fluxo` — Pulsos do feixe da barreira e da alimentação.

## Movimentos e controles

O pinhão gira, a folha e a cremalheira deslizam e as roldanas acompanham. O indicador muda com o curso, e a fotocélula muda de estado com o obstáculo.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "barreira_interrompida"` — O sensor sinaliza o obstáculo e interrompe o fechamento. O portão recua no ciclo de demonstração.

## Usos em vídeo

1. Por que o motor usa uma barra dentada? Aproxime o pinhão e siga a cremalheira.
2. Como o portão sabe onde parar? Observe os acionadores passando pelo sensor de fim de curso.
3. O que acontece com um obstáculo? Ative a interrupção da barreira e mostre o recuo.

## Cuidados

O curso está condensado para o enquadramento. A demonstração ilustra a lógica sem reproduzir um automatizador comercial.

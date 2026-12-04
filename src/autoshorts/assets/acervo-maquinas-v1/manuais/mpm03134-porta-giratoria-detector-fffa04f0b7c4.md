# Porta giratória com detector

`MPM03134PortaGiratoriaDetectorV1` · Grana Clara

Porta giratória com folhas translúcidas, bobinas na moldura e uma trava exposta junto ao eixo superior. Um corpo metálico genérico serve de amostra.

## Partes

- `base` — Soleira e fundação da porta.
- `portal` — Montantes, cabeceira e aros do corte.
- `folhas` — Três painéis translúcidos no rotor.
- `eixo` — Coluna giratória e mancais.
- `bobinas` — Dois conjuntos de espiras na moldura.
- `trava` — Disco e pino de intertravamento.
- `amostra` — Corpo metálico genérico no acesso.
- `indicador` — Luzes de passagem e de retenção.
- `fluxo` — Pulsos que demarcam o campo.

## Movimentos e controles

As folhas giram em torno do eixo. A amostra avança, o campo pulsa entre as bobinas e a lingueta sobe ou desce com a detecção. O semáforo indica a retenção.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "metal_detectado"` — A amostra metálica aparece no portal, o pino entra no disco e a porta fica parada.

## Usos em vídeo

1. Como a folha gira? Veja o eixo comum às três divisórias.
2. Onde fica a região sensível? Observe o espaço entre as duas bobinas.
3. O que acontece com metal? Acompanhe o pino entrando no disco e o sinal mudando.

## Cuidados

A demonstração representa detecção e intertravamento de forma qualitativa. Os pulsos indicam a região monitorada.

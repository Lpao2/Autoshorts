# Caminhão compactador de lixo

`MPM03141CaminhaoCompactadorLixoV1` · Cidade por Dentro

Caminhão coletor de carga traseira. A caçamba tem a lateral removida para revelar a moega, a placa varredora e a região em que os resíduos se acumulam.

## Partes

- `base` — Berço do caminhão em demonstração.
- `rodas` — Pneus e cubos do chassi.
- `cabine` — Cabine com para-brisa e degrau.
- `cacamba` — Carroceria seccionada que recebe o material.
- `moega` — Bandeja curva na traseira do caminhão.
- `varredora` — Placa basculante que puxa material da moega.
- `prensa` — Placa que comprime a carga.
- `hidraulico` — Cilindros e hastes do mecanismo traseiro.
- `residuos` — Carga abstrata na moega e na caçamba.
- `indicador` — Mostrador de carga e curso.
- `oleo` — Pulsos no circuito hidráulico.

## Movimentos e controles

A placa varre os resíduos do fundo da moega, sobe pelas guias e a prensa os empurra para dentro. O bloco compactado engrossa a cada passagem demonstrada.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "prensa_bloqueada"` — A placa e a prensa ficam imóveis. O indicador registra a interrupção.

## Usos em vídeo

1. Como o lixo entra na caçamba? Acompanhe a placa varredora na moega.
2. Quando ocorre a compactação? Observe o avanço da prensa e a redução do volume aparente.
3. Onde fica a carga? Compare a área aberta da caçamba antes e depois do ciclo.

## Cuidados

Os resíduos são formas abstratas. O ciclo é demonstrado com os pneus parados.

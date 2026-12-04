# Liofilizador

`MPM03148LiofilizadorV1` · Prato Limpo

Liofilizador em corte com prateleiras, bomba de vácuo e condensador frio. O trajeto separa o gelo na amostra do gelo retido no condensador.

## Partes

- `base` — Berço do equipamento.
- `camara` — Recipiente de vácuo em corte e aro da porta.
- `prateleiras` — Suportes térmicos e bandejas da amostra.
- `amostra` — Porções congeladas que perdem gelo.
- `condensador` — Câmara fria e serpentina de coleta.
- `deposito` — Gelo que se acumula na serpentina.
- `bomba` — Bomba de vácuo e visor do rotor.
- `indicador` — Mostrador de vácuo qualitativo.
- `vapor` — Pulsos entre a amostra e o condensador.

## Movimentos e controles

Sob vácuo, pedras de gelo diminuem, pulsos de vapor seguem ao condensador e cresce o depósito frio. O manômetro e a bomba acompanham o ciclo.

Use `ligado` para iniciar e parar. `comando` (0–1) regula o ritmo. `duracao` aceita de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "perda_vacuo"` — A bomba para, a amostra fica estável e cessa o trânsito de vapor.

## Usos em vídeo

1. O gelo precisa virar água líquida? Observe os cristais encolhendo enquanto o vapor sai.
2. Onde o vapor volta a virar gelo? Aproxime a serpentina do condensador.
3. Para que serve a bomba? Compare a rotação com a leitura qualitativa de vácuo.

## Cuidados

A animação acelera a sublimação e representa qualitativamente o vapor. O condensador frio deposita esse vapor como gelo.

# M041 · Forno túnel de pães em corte

Modelo procedural em corte para **Prato Limpo**.

## Partes

- `base` · Chassi, pés e apoio da linha.
- `alimentacao` · Mesa na entrada e cilindro guia dos pães crus.
- `esteira` · Tapete em malha com taliscas móveis e tambores de retorno.
- `zona_expansao` · Primeiro trecho da câmara, onde o pão cresce.
- `zona_coccao` · Trecho central com aquecimento superior e circulação de ar.
- `zona_douramento` · Trecho final onde a superfície ganha cor.
- `exaustao` · Tubos e chaminé que removem ar úmido do túnel.
- `acionamento` · Motor e transmissão da esteira.
- `descarga` · Mesa de roletes que recebe os pães assados.
- `termometros` · Um ponteiro para cada zona de aquecimento.
- `paes` · Pães que avançam, crescem e mudam de cor ao longo do túnel.
- `fluxo` · Bolinhas quentes que mostram a circulação de ar em cada zona.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O pão avança sobre a esteira, expande e ganha cor. Em `falha: "aquecimento_final_fraco"`, o último termômetro cai e os pães saem mais claros. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Onde o pão cresce? Siga o volume do pão desde a entrada.
- Por que o forno tem zonas? Compare os três termômetros e a cor da massa.
- Por onde o calor circula? Observe os fluxos de ar acima da esteira.

## Cuidados

O modelo ilustra as zonas com cores e temperaturas relativas.

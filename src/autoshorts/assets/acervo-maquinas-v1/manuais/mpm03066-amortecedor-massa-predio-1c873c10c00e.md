# M066 · Amortecedor de massa no prédio em corte

Modelo procedural em corte para **Estrutura Viva**.

## Partes

- `base` · Berço de apoio da maquete.
- `fundacao` · Radier com placas de ancoragem.
- `lajes` · Pavimentos com vigas e a face frontal marcada em amarelo.
- `pilares` · Montantes entre lajes que acompanham a deformação.
- `contraventos` · Diagonais de rigidez atrás da fachada.
- `fachada` · Painéis recuados de vidro e caixilhos.
- `casa` · Pavimento técnico em corte no coroamento.
- `suspensao` · Mancal que prende o pêndulo à cobertura.
- `hastes` · Tirantes que penduram a massa.
- `massa` · Bloco metálico suspenso que oscila com defasagem.
- `amortecedores` · Conjuntos telescópicos que dissipam a oscilação relativa.
- `indicador` · Mostrador do balanço relativo do edifício.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. As lajes balançam, a massa suspensa oscila com defasagem e as hastes dos amortecedores mudam de extensão. A amplitude do prédio diminui durante o ciclo. Em `falha: "massa_bloqueada"`, o pêndulo fica preso aos pilares do topo e a oscilação dura mais.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que os andares de cima se movem mais? Compare lajes próximas da base e da cobertura.
- Como uma massa ajuda o prédio a balançar menos? Observe a defasagem no pavimento técnico.
- Qual a função dos cilindros? Observe as hastes entrando e saindo quando a massa oscila.

## Cuidados

A amplitude foi ampliada e a resposta de vibração é ilustrativa.

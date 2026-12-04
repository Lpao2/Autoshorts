# Bomba centrífuga

Modelo didático procedural para **Canos e Fluxos**.

## Partes

- `base` · Placa de apoio com parafusos.
- `motor` · Corpo aletado que aciona a bomba.
- `acoplamento` · Une o motor ao eixo do rotor.
- `voluta` · Caracol que conduz a água à descarga.
- `rotor` · Pás que aceleram a água para a periferia.
- `entrada` · Sucção que leva água ao olho do rotor.
- `saida` · Descarga com flange.
- `manometro` · Mostra a pressão relativa.
- `agua` · Partículas que percorrem a sucção, o rotor, a voluta e a descarga.
- `selo` · Anéis e mola no eixo atrás do rotor.
- `bolhas` · Vapor visível no olho do rotor durante a cavitação.

## Movimentos e controles

Aumente `rpm` para aumentar circulação e pressão ilustrativas. `cavitacao` reduz o fluxo, faz o ponteiro oscilar e produz bolhas no olho do rotor.

A criação aceita `escala`, `posicao` e `rotacaoY`. `atualizar(t, controles)` recebe tempo em segundos, com `ligado` ativo e `falha: "nenhuma"` por padrão.

## Usos em vídeo

- Por onde a água entra? Mostre a sucção, o centro do rotor e a voluta.
- Para que serve o selo mecânico? Use o ponto `selo` para aproximar os anéis do eixo.
- Como reconhecer cavitação? Ative `cavitacao` e mostre as bolhas e a pressão oscilante.

O selo fica atrás do rotor. A vista frontal favorece o fluxo e a vista oblíqua revela melhor o eixo.

[Prévia em vídeo](../../../reports/acervo-3d/mpm03005-bomba-centrifuga/MPM03005BombaCentrifugaV1-giro.mp4)

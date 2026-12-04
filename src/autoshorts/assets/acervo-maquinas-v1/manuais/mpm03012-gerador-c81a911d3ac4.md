# Gerador elétrico

Modelo didático procedural para **Energia em Giro**.

## Partes

- `base` · Berço e mancais do eixo.
- `carcaca` · Meia casca com aletas e aros amarelos.
- `estator` · Estrutura fixa que acomoda as bobinas.
- `bobinas` · Conjunto de condutores do estator.
- `rotor` · Tambor preso ao eixo.
- `imas` · Polos alternados que giram com o rotor.
- `eixo` · Leva a rotação da turbina à máquina.
- `turbina` · Roda de pás do lado da entrada mecânica.
- `cabos` · Ligação do gerador com a carga de demonstração.
- `lampada` · Indicador do nível relativo de saída.
- `corrente` · Partículas amarelas do circuito.
- `excitatriz` · Conjunto auxiliar de polos no mesmo eixo.

## Movimentos e controles

`rpm` controla a rotação e `carga` muda o brilho. `curto_bobina` aquece uma bobina e apaga a lâmpada após 1 s.

A criação aceita `escala`, `posicao` e `rotacaoY`. `atualizar(t, controles)` recebe tempo em segundos, com `ligado` ativo e `falha: "nenhuma"` por padrão.

## Usos em vídeo

- Como a rotação acende a lâmpada? Mostre a turbina, os polos e os cabos.
- Onde fica a excitatriz? Enquadre o conjunto auxiliar na ponta do eixo.
- O que a falha na bobina faz? Ative `curto_bobina` para mostrar o aquecimento local e a lâmpada apagada.

A excitatriz e as cores dos polos são didáticas. A animação não fornece potência, corrente ou condições de ajuste reais.

[Prévia em vídeo](../../../reports/acervo-3d/mpm03012-gerador/MPM03012GeradorV1-giro.mp4)

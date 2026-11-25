# Ambiente e apoio comuns — v1

O produtor instala `assets/scene-environment.js` como extensão oficial de
`canal/pecas/`. Não modifica `motor/` nem reescreve a biblioteca de pacotes.

Nas novas autorias, `espacoSeguro.groundRequired` e `environmentRequired` são
obrigatórios. Autorias atuais retomadas também usam a camada quando combinam
`espacoSeguro.required`, `ambienteAutoShorts.scenario: custom` e transições
`continuous-v1`. O SHA da extensão integra a evidência de revisão visual.

O runtime prepara o ambiente antes da primeira animação, inclusive quando uma
prévia começa no meio da timeline. Mede o piso físico e os participantes de
`CENA.objetosNarrativos` / `CENA.atoresNarrativos`; amplia o chão para cobrir o
enquadramento inferior e acrescenta fundo discreto conforme o contexto. Não muda
a câmera nem amplia objetos de demonstração. O piso é geometria real, com material
clonado do cenário e topo 3 mm abaixo do piso original, evitando z-fighting.

Personagem sem apoio recebe uma superfície física medida. Apoios existentes em
plataformas são preservados quando válidos. Colisões e apoios são requisitos
distintos: pés flutuantes ou fora do chão falham antes do draw. Um ator já
registrado em `K.lugar` é ajustado por um novo Group pai, sem trocar sua pose local.
Os contratos de colisão da autoria continuam obrigatórios.

## Uso explícito opcional

O caminho automático dispensa alteração individual de `cena.js`. Para ambientes
com pisos ambíguos ou direção artística própria, definir durante `CENA.montar`:

```js
const room = K.ambienteSeguroV1.create({
  scene: K.scene,
  source: ambiente.g,
  floor: ambiente.piso.g, // conferir a API real do pacote; não presumir esse nome
  actors: { protagonista: ator },
  subjects: [mecanismo.g],
  existingSupports: [],
  mode: 'workshop',
  padding: 2,
  grid: true,
  colors: { wall: 0x41555c, trim: 0x203d46 },
});
CENA.environmentLayout = room;
// Declarar CENA.espaco normalmente; o render mescla room.supports e room.pairs.
```

Unidade: metro. `padding`: 0,5–30 m; margem adicional proporcional aos participantes.
`colors`: floor, grid, wall, trim, accent, shelf, bin. Posição, escala e orientação
dos participantes continuam sob responsabilidade da autoria e das regras espaciais.
O ambiente segue as medidas físicas deles, sem coordenadas específicas por canal.

Modos disponíveis:

| Modo | Complemento |
|---|---|
| `workshop` | Piso, parede, estrutura e estante discreta |
| `interior` | Piso, parede e estrutura, sem estante |
| `outdoor` | Terreno contínuo, sem paredes, estante ou juntas industriais |
| `studio` | Apenas continuidade do piso, preservando o fundo do pacote |

`ambienteAutoShorts.compositionMode` escolhe o modo automático. Sem escolha,
namespaces agrícolas usam outdoor, oficinas industriais conhecidas usam workshop,
e os demais usam studio. Usar escolha explícita quando o nome não representar o
ambiente. Não adicionar decoração de oficina em todos os canais.

`room.surface` representa o apoio físico; `frame(camera)` atualiza a cobertura de
forma determinística; `bind(CENA)` mescla contratos idempotentemente; `stats` expõe
apoio e cobertura; `dispose()` libera os recursos criados pelo complemento.
Não incluir `room.group` no alvo do enquadramento: a ação deve continuar em destaque.

## Retomadas e limites

Quando a revisão está desatualizada, o produtor preserva autoria e narração e
arquiva MP4/capa/pacote antigos antes de repetir revisão, render e QA locais.
Entregas com recibo e versões rejeitadas por humanos não entram nessa atualização.
Não há nova chamada de modelo para invalidar checkpoints ou compor o piso.
Reparos de autoria continuam seguindo a política e o limite já existentes.

A inferência suporta pisos horizontais retangulares BoxGeometry/PlaneGeometry,
com espessura até 40 cm. Pisos ausentes, inclinados, múltiplos níveis ambíguos ou
terreno irregular exigem apoio explícito real; não há superfície fictícia para
passar na validação. A medição automática procura chão próximo dos pés (até 50 cm).
Reposicionamento vertical é limitado a 2 m. Personagens voando ou saltando exigem
`CENA.espaco.airborne` com objeto, start, end e justificativa, limitada à timeline;
não usar essa exceção para esconder erro de posicionamento.

Esta camada não cria uma decoração artística rica para qualquer tema. O gerador
continua orientado a selecionar 1–3 objetos secundários coerentes do pacote.
Validada visualmente em moagem, plantio e injetora; os 200 pacotes não foram todos
inspecionados visualmente. Novos tipos de piso devem ganhar casos de regressão.

## Validação

`tests/test_scene_environment.py` cobre criação automática, contato, plataforma
elevada, ausência de piso, câmera/legenda, seek aleatório, exceção aérea limitada,
modos, hashes e retomada sem regenerar fala. As três demonstrações usam cópias
byte a byte das cenas originais, sem inserir chamadas específicas ao helper.

Prévia isolada: `videos/ambiente-geral-moagem-v1/testes/posicionamento.mp4`.
Nenhuma demonstração é importada, agendada ou contabilizada como aprovação humana
de um episódio completo.

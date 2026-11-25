# Padrão H na produção 3D — v5

Aprovado pelo usuário em 11/11/2026. Padrão das NOVAS autorias 3D em todos os
canais/perfis que usam o criador principal, mantendo as identidades visuais,
a voz PT-BR v0.5, câmeras contínuas, iluminação, CTA de canal e horários atuais.
O timer continua pausado; esta integração não gera nem publica um vídeo.

## Forma editorial

Objetivo familiar → necessidade verdadeira → nome e função da peça em linguagem
simples → encaixe na fala → funcionamento parcial → próxima necessidade → resultado.
Um preview do produto é permitido; não começa com a máquina principal pronta.
Sistemas naturais usam camadas causais explicitamente didáticas, respeitando sua
natureza. Não inventar uma falha técnica para dramatizar nem copiar o salgadinho
para assuntos incompatíveis.

Cada vídeo inclui personalidade com propósito: trocadilho/ironia breve, adequado
ao público; ou consequência real da peça ausente, rewind sinalizado e instalação
da solução. Pode combinar os dois. Mostrar falha por ausência de peça exige o
segundo tipo; uma piada não substitui o rewind prometido. Evitar bordões repetidos,
humor em toda frase e duplo sentido forçado. A graça continua dependendo da autoria
e da avaliação humana: o código confere que o trecho declarado foi de fato narrado,
não se a piada é engraçada ou se a narrativa terá retenção.

## Execução e contrato

`assembly_policy.py` descreve e valida `script_json.montagemGuiada`, mantendo o
schema externo existente. Exige objetivo/recompensa, 1..12 componentes relevantes,
necessidade, nome/função falados na frase, palavra/ocorrência exatas, duração,
offset local e dependências, além do acontecimento narrativo.

A extensão oficial `canal/pecas/autoshorts-assembly-director-v1.js` captura a pose
final dos objetos reais registrados em `CENA.objetosNarrativos`. No render controla
presença e encaixe por tempo absoluto, inclusive retomada e seeks. Não permite
objetos duplicados nem componentes ancestrais uns dos outros. Criar grupos
independentes para peças montadas, incluindo seus suportes, antes de montar.

```js
// Ao final de CENA.montar, depois de criar e registrar as peças nas poses finais:
CENA.montagemGuidada = K.montagemGuiadaV1.mount();
const envelope = CENA.montagemGuidada.bounds('motor'); // fixo: pose final+chegada
// Na cena, movimentos mecânicos ficam nos filhos/rotações, sem disputar posição:
rotor.rotation.x = CENA.montagemGuidada.elapsed('motor', t) * velocidade;
```

Registrar cada ID também em `K.nomear`; declarar apoios finais em `CENA.espaco`.
Não esconder o guia para passar o QA: o ator continua fisicamente presente.
Enquadrar o gesto ou deixá-lo inteiramente fora do close, sem slivers na borda.
Não usar bounds das mãos a cada quadro como alvo variável da câmera.

O QA confere antes/meio/depois de cada instalação, visibilidade e permanência,
dependências e encaixe antes da operação. A revisão espacial preserva colisões e
apoios finais. Só dispensa o apoio de componentes declarados durante sua chegada
ou enquanto ainda ocultos. O objeto volta a exigir apoio após terminar o encaixe.
A conferência de `mostra` respeita o momento de apresentação, incluindo amostras
finais para uma peça que entra perto do fim da fala. Não valida objeto inexistente.

Contraste aponta `missing_component`, `trial_plan` e um `rewind_event_id` real do
contrato já existente. O tempo medido exige instalar a solução após acabar a volta;
o autor continua responsável por animar a consequência física e consumir os
relógios do rewind corretamente. A voz e as legendas seguem adiante normalmente.

## Compatibilidade e verificação

A direção nova é `editorial-guided-assembly-v5`. Novas chamadas de autoria têm
contrato obrigatório, usando a mesma chamada já existente: nenhuma chamada por
peça ou validador pago novo. Scripts antigos continuam legíveis e suas cenas não
recebem montagem automática. O ciclo recorrente retém rascunhos antigos sem o
novo contrato como `legacy_editorial_format`, sem reautoria paga silenciosa.
Publicações/entregas existentes permanecem imutáveis; arquivos já agendados não
foram regenerados. As evidências visuais incluem o hash do runtime novo.

Foram aprovados 123 testes selecionados, mais teste de browser real no kit e
revisão densa integrada: 45 quadros, zero falhas, seek determinístico, montagem e
apoios corretos. O teste isolado inclui peças ausentes, trânsito sem apoio,
instalação, operação e persistência. Não é um novo episódio narrado completo.
A H aprovada manteve hashes de cena, voz e MP4.

Limite: esses testes atestam contratos e execução, não qualidade editorial ou
correção de toda máquina possível. O primeiro episódio autorado de verdade com
v5 ainda será produzido e revisado quando o usuário retomar a produção.

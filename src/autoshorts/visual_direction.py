"""Compact camera/light controls for newly authored scenes."""

from pathlib import Path

ASSET = Path(__file__).with_name("assets") / "visual-direction.js"
NAME = "autoshorts-visual-direction-v1.js"


def install(machine):
    from autoshorts.rewind_policy import install as install_rewind

    install_rewind(machine)
    from autoshorts.assembly_policy import install as install_assembly

    install_assembly(machine)
    annotations = ASSET.with_name("annotation-readability.js")
    annotation_target = machine / "canal/pecas/autoshorts-annotation-readability-v1.js"
    annotation_target.parent.mkdir(parents=True, exist_ok=True)
    if (
        not annotation_target.exists()
        or annotation_target.read_bytes() != annotations.read_bytes()
    ):
        temporary = annotation_target.with_suffix(".part")
        temporary.write_bytes(annotations.read_bytes())
        temporary.replace(annotation_target)
    guard = ASSET.with_name("physical-dimensions.js")
    guard_target = machine / "canal/pecas/autoshorts-physical-dimensions-v1.js"
    guard_target.parent.mkdir(parents=True, exist_ok=True)
    if not guard_target.exists() or guard_target.read_bytes() != guard.read_bytes():
        temporary = guard_target.with_suffix(".part")
        temporary.write_bytes(guard.read_bytes())
        temporary.replace(guard_target)
    target = machine / "canal/pecas" / NAME
    target.parent.mkdir(parents=True, exist_ok=True)
    content = ASSET.read_bytes()
    if not target.is_file() or target.read_bytes() != content:
        temporary = target.with_suffix(".part")
        temporary.write_bytes(content)
        temporary.replace(target)
    return target


GUIDANCE = """
FLECHAS: futuras cenas usam annotations='readable-v2': haste 3D espessa e cabeça
maior, mantendo origem/direção/extremidade e proporção do vetor de força.
Cabeça-alvo de48px e haste de16px em1920px de altura, com proporção máxima
para manter a forma de flecha; vetores ópticos preservam alturas e inversões.
Se a altura em si não fica legível, planejar close estável que mostre a relação,
sem ampliar arbitrariamente a imagem óptica nem acrescentar bounce de câmera. Não usar
linewidth como solução: linhas WebGL frequentemente permanecem com 1px. Destacar
poucas forças por vez, com cor contrastante e rótulo curto fora da peça.
Todas as flechas explicativas novas usam THREE.ArrowHelper ou K.seta; não montar
apenas ConeGeometry/Line soltos e perder o padrão de legibilidade.
Movimento: um marcador percorre a haste no sentido da ação por tempo absoluto,
sem oscilar o vetor inteiro nem sugerir variação da intensidade da força.
Setas de imagem óptica: userData.annotationKind='optical-image' (sem marcador).
Para sinal deliberadamente estático: userData.mpArrowMotion=false.
Cenas contínuas também recebem esse padrão quando a flag estiver ausente;
annotations=false/'legacy' desativa explicitamente. K.seta usa o mesmo desenho.
VISIBILIDADE REAL: frustum/bounding box não provam que o objeto aparece.
Respeitar frente e abertura do cenário do pacote; não posicionar câmera atrás de
paredes. Incluir arquitetura nos obstáculos. Não aumentar luz para esconder
oclusão: o QA mede pixels do sujeito com/sem obstáculos e iluminação do sujeito.
CONTRATOS DOS PACOTES: usar referências públicas de peças já documentadas
(por exemplo regulador.colar) antes de tentar identificá-las por posição/geometria.
Não presumir que um componente ilustrativo tenha a topologia de uma máquina real;
validar a interface e declarar os limites sem inventar peças substitutas.
CONTRATOS DO KIT: K.seta retorna controlador em/esconder, sem campo g.
Se uma seta precisar ser um objeto 3D registrado em mostra/objetoMovel, construir
THREE.ArrowHelper, adicionar à cena e usar position/setDirection/setLength.
Não presumir que todo controlador do kit exponha uma malha pública.
DIMENSÕES: separar o tamanho físico da peça do multiplicador de animação.
Gravar dimensões na geometria ou multiplicar a escala-base salva; nunca substituir
escala de centímetros por setScalar próximo de 1 em geometria unitária.
Conferir partículas, gotas, lâmpadas e peças pequenas durante o ciclo completo.
Primitivas unitárias pequenas do kit têm proteção contra troca de centímetros
por escala unitária. Preserve a escala-base em toda animação. Não esconda o erro
com visible=false nem libere crescimento de LEDs/gotas para contornar a revisão.
Expansão física intencional exige mesh.userData.mpAllowScaleGrowth={maxFactor:N,
reason:'causa física narrada e específica, pelo menos 20 caracteres'}; só usar
quando a expansão é o fenômeno explicado, com limites e dimensões plausíveis.
CÂMERA E LUZ v1 — controles locais disponíveis nas novas cenas:
Produção define direcaoVisual.cameraMotion='steady': remove só a respiração
procedural do renderer redondo, mantendo materiais e luzes desse estilo.
COMPOSIÇÃO VERTICAL: fitCamera integra a aproximação e inclinação superior
na pose planejada, usando o envelope fixo passado pelo plano. O FOV resultante
entra na interpolação contínua; não refazer zoom/altura por quadro a partir de
mãos, partículas ou objetos que mudam de visibilidade. Isso causava tremida.
K.enquadrar/K.filmar recebem compensação de espaço superior no planejamento nativo.
Controles: direcaoVisual.framingZoom=1.10 e portraitBias={pitchDegrees:2.5,
liftRatio:.015}. Zeros desabilitam a compensação vertical. Não chamar portraitBias
manualmente por quadro: o produtor já compõe as poses; não duplicar o ajuste.
CÂMERA EXPLICATIVA: escolher pelo que precisa ficar compreensível, não pelo ator.
Em cada grupo de tomada declarar no scene_plan: relação que precisa aparecer,
ângulo escolhido e por que revela a causa. Mostrar entrada de movimento -> caminho
-> saída/resultado. Não ficar o vídeo todo em frontal ou conjunto ornamental.
Use vista elevada/por cima quando a relação é trajetória no plano, disposição ou
giro de alavanca (prensa: acompanhar arco da barra e avanço do fuso). Para descida,
contato/pressão, perfil ou três quartos pode revelar mais; zenital puro pode
sobrepor peças. Escolher uma principal e uma complementar quando necessárias.
Há K.direcaoVisualV1.explainPose(camera,[bounds],{view:'overhead'|'oblique'|'front'|
'profile',rect:[...],fov:...}); aceita direction explícita para eixos locais girados.
Planejar uma vez e usar essas poses no trajeto contínuo, com tempo de observar.
Não adicionar vista superior por cota nem fazer orbitas que escondam o mecanismo.
MONTAGEM — PADRÃO CONTÍNUO OBRIGATÓRIO NAS NOVAS AUTORIAS:
O roteiro recebe transitions='continuous-v1'. A camada local interpola a câmera
entre os enquadramentos em torno da passagem de frase (1,2s quando há espaço),
usando tempo absoluto e poses calculadas sem desenhar quadros extras. Não depende
do quadro anterior, não adiciona bounce e não usa crossfade de imagens.
No mesmo ambiente/mecanismo, mudança de estado NÃO é motivo para corte: abrir
uma tampa, trocar a amostra, iniciar o giro, revelar uma camada ou voltar ao conjunto
pedem aproximação, deslocamento ou afastamento suaves. Animar também a mudança
física durante esse movimento, sem teletransportar/ocultar peças por trocar a frase.
Nova informação e novo identificador de plano, por si sós, não justificam um corte.
Estas regras prevalecem sobre referências antigas que pedem câmera/corte diferente
em cada frase. Planejar perguntas visuais e grupos de tomadas, com personagem
continuando no mundo; deixá-lo sair pelo campo de visão durante uma aproximação.

SINCRONIA FÍSICA E CÂMERA v4:
Para o evento principal, ancorar o início da transformação na palavra causal
literal da fala. Usar a timeline/K.quando com verificação de limites; se não
houver tempo confiável, usar uma posição relativa documentada no bloco.
Evitar mod(tc/periodo) global para a consequência que deveria ocorrer em um
instante narrativo. Repetir ciclos apenas quando a máquina realmente opera em
regime contínuo e a câmera os exibe como tal.

Preparar poses com bounds fixos dos extremos antes/depois. No gancho priorizar
um close que torne o efeito visível, sem amputar a peça ou ocupar a área da
legenda; mostrar o conjunto/ator em outra tomada, se necessário. Conferir
que os pontos de início, mudança e fim do fenômeno permanecem no quadro.

Replay explicativo: somente se justificado na ficha e sincronizado com fala.
Reiniciar o estado VISUAL em tempo absoluto, com sinalização de replay; a voz
e a timeline seguem avançando. Se usar câmera diferente, mostrar a mesma
peça e a mesma causa física. Nada de time-stretch de áudio, teletransporte
sem indicação, estado dependente do quadro anterior ou rewind decorativo.

Não terminar um vídeo com três explicações seguidas sobre objetos parados,
quando uma nova demonstração física segura poderia revelar a comparação.
Não forçar movimento se um hold estático for a explicação mais clara.

CORTES ESTRATÉGICOS são exceções. Registrar CENA.cameraEditing.cuts com:
{time:inicioDaFrase,kind:'strategic',category:'tempo_local',
 reason:'A explicação salta explicitamente para outro tempo ou local.'}.
Categorias: tempo_local (elipse real), revelacao_oculta (interior inacessível por
movimento livre), comparacao_incompativel (comparação que perderia orientação num
voo), trajeto_obstruido (sólidos impedem uma trajetória segura).
Dar motivo específico de pelo menos 20 caracteres;
"mostrar outra peça", "nova informação", "aproximar" e "resultado" são motivos
para transição, não para corte. Em geral 0..2 cortes bastam num Short de 45..80s.
Cortes sem essa classificação viram transição automaticamente e são registrados.
Uma classificação não prova intenção editorial: manter causa concreta no roteiro.
Nunca atravessar uma parede/peça para manter um plano-sequência; mudar rota ou usar
um corte estratégico justificado. CENA.cameraObstacles pode declarar os sólidos
reais da rota; a auditoria também usa os obstáculos dos pares espaciais declarados.

Expor no montar CENA.cameraEditing={version:1,plans:{idDaFrase:{
 shot:'nome-da-tomada',intent:'aproximar',reason:'O detalhe revela a causa física.'}},
 cuts:[]}. Intent: aproximar, continuar, manter ou corte. A camada mantém um mapa
efetivo das tomadas/cortes, distinto do pedido original, para a revisão medida.
Use K.filmar/fitCamera para o enquadramento de cada estado; a camada faz a conexão
entre eles. Não inserir uma segunda interpolação conflitante no mesmo trecho.
Uma pausa de observação/comparação sem objetoMovel precisa hold:true, intent manter
ou continuar e razão concreta; objetos de mostra precisam estar visíveis no render.
Se uma peça já se move na cena, declarar seu ID real em objetoMovel (a lista
mostra não declara movimento). O auditor mede transforms de verdade; não inventar
movimento nem marcar uma peça estática para contornar a revisão.
hold:true pode ficar na própria frase do roteiro.json ou em cameraEditing.plans;
a camada preserva essa declaração no mapa efetivo, junto com a intenção e razão.
Não animar uma peça sem motivo só para passar na revisão. A continuidade não libera
objetos ausentes, enquadramento ruim, colisões, erro técnico nem atuação obrigatória
imóvel. Os endpoints e a rota precisam preservar o que a narração está explicando.
Interface para planejar endpoints uma vez no montar e interpolar por tempo absoluto:
const aberto=K.direcaoVisualV1.planPose(K.camera,[boundsConjunto],opConjunto);
const detalhe=K.direcaoVisualV1.planPose(K.camera,[boundsDetalhe],opDetalhe);
// Na cena: p=(tc-inicioDoMovimento)/duracao; transição em torno da palavra causal.
K.direcaoVisualV1.transition(K.camera,aberto,detalhe,p);
A API limita p a [0,1], move posição/FOV e interpola orientação com início/fim suaves,
sem bounce e sem estado do quadro anterior. Reusar o mesmo endpoint entre tomadas
contínuas, dar tempo de observar o resultado; cortes deliberados podem trocar pose.
Planejar trajetória livre e auditar intermediários: interpolação sozinha não evita
obstáculos, não garante visibilidade nem escolhe a montagem pelo roteiro.
PRESENÇA FÍSICA: direcaoVisual.actorContinuity='physical' mantém visíveis as raízes
registradas em CENA.atoresNarrativos. Não esconder o ator ao iniciar um close:
a câmera é que o deixa fora do quadro, com corpo/pose/posição contínuos. Manter a
atuação/observação nos planos técnicos; não reiniciar a pose por troca de frase.
Nos perfis humanos v1, atuar(...,{alvo}) já orienta o olhar. olharPara() logo depois
reinicia a pose e apaga o gesto: não encadear os dois sem verificar o contrato.
Uma saída por corte precisa ser explícita: CENA.actorContinuity={version:1,actors:{
 protagonista:{mode:'cuts',initialVisible:true,changes:[{at:tempoDoCorte,visible:false}]}}}.
O evento deve coincidir com um corte estratégico válido (kind/category/reason)
em CENA.cameraEditing.cuts, com razão concreta. O padrão é persistent.
Ocultação física por objeto/câmera não
exige visible=false; usar oclusão real. Saída em movimento deve usar trajetória.
Compor posições primeiro. Cada plano tem um assunto e uma informação a revelar;
não usar órbita aleatória nem manter ator em todos os closes só por variedade.
// No montar, capturar envelope fixo do plano (incluindo extremos planejados):
const planoBounds=K.direcaoVisualV1.frameBounds([objetoPrincipal.g,ator.g],
 {padding:[.12,.08,.12]});
// Por quadro, usar o mesmo envelope, sem refazer Box3 a partir dos braços em movimento:
K.direcaoVisualV1.fitCamera(K.camera,[planoBounds],{
 direction:[.15,.22,1],rect:[.06,.27,.94,.83],fov:38
});
Chamar depois de aplicar poses/animação e depois de K.filmar caso este seja usado.
subjects aceita Object3D, controladores .g ou THREE.Box3; incluir apenas o assunto
e contexto necessários, não o cenário inteiro. O retângulo é normalizado
[left,top,right,bottom]; reservar rótulos acima e manter detalhe narrado fora da
faixa de legenda y=1137..1343. Close técnico pode omitir o ator deliberadamente.
Padding é margem, não prova de cobertura: incluir extremos de gestos/trajetórias
no envelope e revisar enquadramento. Não usar a malha deformando a cada quadro como
régua de zoom. Evitar senoides em posição/ângulo da câmera e não usar lerp com o
quadro anterior (prejudica seek/determinismo). Se houver movimento, planejar uma
trajetória monotônica suave em função do progresso absoluto da frase.
Direção é do alvo para a câmera em coordenadas mundiais; selecionar lado que mostre
a face funcional da peça. Pequeno movimento pode depender do tempo absoluto, sem
acúmulo. Fit geométrico não garante ausência de oclusão: escolher lado livre e revisar.
K.filmar ainda pode ser usado isoladamente quando resolve o plano; evitar dupla
aplicação conflitante. Não alterar escala das peças para obter close.

Na oficina MPOficinaV1 a API expõe oficina.luzes={key,fill,rim}. O atualizar aplica
automaticamente o lightingPreset do roteiro (depth nas novas produções). Só sobrescrever
se houver uma razão de legibilidade; soft é alternativa.
Em outros rigs a API é explícita.
Em cada quadro, DEPOIS de oficina.atualizar(tc):
K.direcaoVisualV1.applyLights({...oficina.luzes,ambient:K.hemi,renderer:K.renderer},'depth');
Presets: depth (principal lateral, menos preenchimento, mais separação), soft
(preenchimento mais aberto para clareza), original (comparação). Prefira depth
para demonstração técnica; se esconder detalhes escuros, usar soft. Preservar a
identidade do canal e legibilidade. Não impor essa oficina a todos os ambientes.
Outros ambientes só usam applyLights se fornecerem rig real compatível; não criar
um segundo cenário ou adivinhar luzes. Não chamar K.ceu depois do look. Presets
ajustam as três luzes existentes sem criar outras nem aumentar mapas de sombra;
exposição fixa 1, ACES. Só a principal deve projetar sombra neste rig.
Evitar adicionar bloom/névoa antes de verificar necessidade, APIs e custo.
"""

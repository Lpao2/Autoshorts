"""Bounded acting interfaces from existing rig capabilities."""

from pathlib import Path

ASSET = Path(__file__).with_name("assets") / "actor-direction.js"
NAME = "autoshorts-actor-direction-v1.js"


def install(machine):
    target = machine / "canal/pecas" / NAME
    target.parent.mkdir(parents=True, exist_ok=True)
    content = ASSET.read_bytes()
    if not target.is_file() or target.read_bytes() != content:
        temporary = target.with_suffix(".part")
        temporary.write_bytes(content)
        temporary.replace(target)
    return target


GUIDANCE = """
ATUAÇÃO POR INTENÇÃO — usar gestos existentes do perfil, sem novos rigs:
Personagem não é só cenário. Planejar beats por causa narrativa: curiosidade na
pergunta, apontar ao apresentar uma peça, explicar uma relação e reagir à descoberta.
Alternar gesto e pausa; não acenar sem motivo nem gesticular em loop o vídeo inteiro.
Referência visual aprovada: polias-atuacao-v1-teste. Preferir gestos legíveis com
intensidade de .72 a .82; reservar até .85 para descoberta/ênfase, variando a intenção
e a duração. Manter pausas e amplitude compatível com o perfil e o espaço disponível.
Não forçar gestos em closes onde o personagem está fora do quadro.
API disponível K.atuacaoV1.create({actor:controlador,beats:[{
 id:'indicar_peca',start:instanteDaPalavra,duration:1.8,action:'apontar',
 intensity:.65,target:pecaReal.g,targetMode:'direction'}],
 idle:{action:'repouso',intensity:0}}). O ator deve ter .g, .atuar, .capacidades;
conferir ações do perfil selecionado. Pode usar idle observar com alvo real e
intensidade moderada quando fizer sentido, sem ficar preso nisso todo o vídeo.
Em animais, usar exclusivamente nomes e limites do próprio perfil (farejar,
acompanhar_objeto, andar etc.). Não usar gestos humanos em outro rig. A revisão
também mede juntas reais dos rigs não humanos, sem contar objetos do mecanismo.
Criar track uma vez no montar; track.apply(tc) após reset/pose base, antes da câmera.
Para apontar, posicione o ator AO LADO do mecanismo e orientado para ele, não
olhando de costas para o alvo só para encarar a câmera. Um alvo atrás do corpo
continua atrás após reduzir a distância. O modo auto-directional corrige uma
orientação de apresentação estática na montagem, se todos os alvos couberem à
frente; registra a correção e a reaplica por tempo absoluto.
Novas cenas usam actorFacing presentation-v2. OBRIGATÓRIO passar a create
presentationTarget:[x,y,z], âncora FIXA da câmera de apresentação principal,
planejada antes do track. O helper orienta a frente +Z do rig para essa âncora,
antes de medir envelopes. Não usar alvo do mecanismo como presentationTarget.
A posição/escala não mudam; câmera não é seguida por frame. Abertura deve mostrar
rosto de frente/três quartos por pelo menos1s antes de apontar. Ao concluir,
voltar ao público; não manter idle de costas. Personagem ao lado da máquina,
sem ocultar a peça, com envelope incluindo orientações intermediárias.
Nos closes, enquadrar o mecanismo sem fragmentos acidentais de cabeça/mãos na
borda. Resolver pela posição lateral inicial e rota da câmera, sem esconder ator.
A política v2 mantém o giro motivado: pose base de frente ou três quartos
PARA A CÂMERA principal, guia ao lado do mecanismo. Ao indicar uma peça pode girar
para ela, mas retorna suavemente à pose base ao terminar o gesto (0.8s de entrada
/saída). Não deixar idle observar orientando o corpo de costas ao público todo o
vídeo. Reservar espaço/tempo para o giro e incluir orientações intermediárias no
envelope físico de braços/corpo e câmera. Não colocar guia entre câmera e objeto
se isso exige tapar o rosto ou o mecanismo. Não usar rotação do corpo como efeito
permanente de um único gesto; não mirar continuamente a câmera a cada frame.
Use facing:'preserve' só quando a cena já controlar explicitamente o corpo.
Rig deve estar ereto, com pai sem rotação. Ajustes preservam posição e escala;
revisar envelope, apoios e colisões após orientar. Não tentar consertar alcance
esticando o braço. Se alvos exigirem orientações incompatíveis, compor outra pose.
Ele recebe tempo absoluto, rejeita sobreposição e só usa ações documentadas.
Beats precisam ficar dentro de 0.35..12s e intensity até .85. Sincronizar start com
K.quando/palavra dentro da frase; ajustar a duração se duas intenções ficarem próximas.
K.blocos retorna inicio/ate, sem dur: calcular dur=ate-inicio quando usar fallback.
Não chamar olharPara depois de atuar nos perfis v1: isso apaga o gesto.
Apontar é uma indicação DIRECIONAL: targetMode direction usa a linha ombro->alvo,
sem alegar que a mão alcança/toca uma peça distante. Não usar direction para pegar,
apertar ou manipular. Contato real segue os contratos de alcance/adaptadores.
Apontar com target, sem targetMode, assume direção (não contato) e registra o ajuste;
targetMode:'actual' explícito preserva as restrições reais do perfil.
targetMode:'direction' é exclusivo de action:'apontar'. Em curiosidade, observar,
descoberta, explicar e localizar_defeito, usar target sem targetMode (alvo de olhar).
A compatibilidade
normaliza direction nesses cinco gestos e registra adjustments; ações de contato
continuam rejeitando direction. Exemplo válido: {id:'entendeu',start:8,duration:2,
action:'descoberta',intensity:.8,target:pecaReal.g}.
Preservar posição, escala, trajetória e pontos de apoio. Auditar colisões nos
extremos do gesto e incluir o envelope dos braços nos limites fixos de câmera.
Expor CENA.atoresNarrativos com os controladores e manter a atuação física durante
aproximações. A auditoria das frases com personagemObrigatorio verifica variação
real de articulações além de presença. Pausas deliberadas cabem nos outros planos.
"""

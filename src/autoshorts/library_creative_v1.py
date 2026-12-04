"""Versioned native editorial policy; existing writer checkpoints keep original instructions."""
from pathlib import Path
import hashlib,json
import re
ROOT=Path(__file__).with_name('assets')/'creative-direction-v1'
GUIDE_VERSION=1
MARKER='creative-directive-v1.json'

def presenter_hook_version(out):
    path=Path(out)/MARKER if out is not None else None
    if not path or not path.is_file():
        return 0
    return {3: 1, 4: 2, 5: 3, 6: 4, 7: 5}.get(json.loads(path.read_text()).get('hook_version'), 0)

def digest(d):
    return hashlib.sha256(json.dumps(d,sort_keys=True,ensure_ascii=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()

def opening_choices(descriptor):
    p=ROOT/'admission.json'
    if not p.is_file(): return ('ator',)
    row=json.loads(p.read_text()).get('channels',{}).get(descriptor.get('slug'))
    if row and row.get('descriptor_sha256')==digest(descriptor):
        return ('ator',)+tuple(k for k in ('detalhe','conjunto') if k in row.get('openings',[]))
    return ('ator',)

GUIDE=(
    ' DIREÇÃO EDITORIAL V1 (prevalece sobre instruções antigas do editorial sobre formato). '
    'O objetivo é ensinar uma curiosidade específica, não narrar um catálogo ou a implementação do software. '
    'Abra com uma pergunta concreta, uma contradição, uma consequência surpreendente ou um fenômeno visível. '
    'As primeiras 6 a 12 palavras precisam comunicar o problema sem saudação, apresentação do canal ou suspense vazio. '
    'Em 5 a 10 segundos entregue a primeira informação útil, sem prometer uma transformação que o modelo não faz. '
    'Progressão flexível: problema observável, princípio, demonstração passo a passo da causa e efeito, aplicação e resposta clara; só depois CTA curta. '
    'Cada cena deve acrescentar uma ideia ou evidência nova. Retome o gancho no final, não repita com outras palavras. '
    'Não mude de assunto nem introduza um objeto apenas para cumprir variedade. Use o mesmo alvo quando a explicação exigir. '
    'Prefira alvo específico que corresponda ao objeto citado, não o cenário inteiro; se o detalhe não consta dos alvos, não invente subpeças nem prometa macro. '
    'Escolha conjunto para contexto espacial, detalhe para mecanismo ou elemento observado e ator para apresentação humana. '
    'Alterne planos por função narrativa, não por obrigação. Utilize movimentos e efeitos opcionais já admitidos quando ajudam a entender, nunca como decoração. '
    'Etiquetas curtas devem orientar o olhar, não duplicar integralmente a legenda. '
    'Fala natural PT-BR, frases simples, conectivos causais e vocabulário específico explicado no contexto. '
    'Caveats científicos necessários devem ser breves e humanos; não narre nomes de APIs, objetos JS, parâmetros internos, QA ou trajetória pré-programada como se fosse o tema. '
    'Não apresente dimensões da maquete como especificações físicas reais; não invente medições, dados, movimentos, estados ou capacidades. '
    'Mantenha os limites de duração, palavras, campos e identidade do contrato existente; não acrescente enchimento. '
)
REVIEW=(
    ' Avalie também se a abertura desperta curiosidade específica e entrega informação cedo; '
    'corrija desvio de assunto, repetição, câmera sem relação com a fala e exageros visuais. '
    'Preserve a precisão, as limitações didáticas relevantes, a progressão causal e os IDs. '
    'Use somente capacidades e alvos explicitamente disponibilizados; não force efeitos nem refaça frases corretas apenas por estilo.'
)
HOOK_GUIDE=(
    ' GANCHO V2: abra com uma pergunta específica sobre algo familiar que este vídeo consegue mostrar. '
    'Desperte curiosidade sobre a causa antes de explicar o mecanismo; deixe claro nos primeiros segundos '
    'o que o espectador vai descobrir. Evite começar apenas descrevendo o funcionamento ou apresentando o assunto. '
    'Exemplo fraco: "Um botão trava a ponta e depois a recolhe." '
    'Exemplo preferível: "Por que um clique faz a ponta da caneta ficar para fora, mas o próximo faz ela voltar?" '
    'O exemplo ilustra o princípio; adapte ao tema, sem copiar a caneta em outros episódios. '
    'Não use suspense vazio, exageros, perguntas genéricas ou promessas que a animação não consegue cumprir. '
)
HOOK_REVIEW=(
    ' GANCHO V2: confira se a abertura desperta uma dúvida concreta ou apenas resume a explicação. '
    'Se apenas resumir, reformule o gancho preservando a correspondência com a primeira cena, '
    'os alvos admitidos e o orçamento total de palavras. Não invente movimentos para sustentar o gancho. '
)

WRITING_V2 = (
    ' DIREÇÃO DO ROTEIRO: antes de escrever, formule uma pergunta do cotidiano, '
    'a resposta causal em uma frase e a mudança visível que prova essa resposta. '
    'Escolha palavras que alguém de fora do assunto reconhece. Logo depois do gancho, '
    'diga o que olhar e onde está. Em cada passo, mostre o que muda e explique a consequência. '
    'Se comparar dois estados, conserve a referência visual que permite ver a diferença. '
    'Mostre a função de uma peça antes de apresentar o nome técnico. '
    'Use frases que soariam naturais numa conversa em português brasileiro. '
    'Use uma comparação breve do cotidiano quando ela esclarecer a ligação entre causa e efeito. '
    'Use uma única analogia quando suficiente. Retire paráfrases e ressalvas que não alteram a resposta. '
    'Entre 40% e 60% da fala, depois de uma descoberta, faça um convite curto ao like '
    'com um trocadilho ligado ao assunto e prossiga com a explicação no mesmo plano. '
    'Uma observação bem-humorada cabe quando fizer sentido para o público. '
    'Feche com a resposta prometida e um convite curto para seguir o canal. '
)
REVIEW_V2 = (
    ' REVISÃO DIDÁTICA: leia como alguém que nunca viu esse mecanismo. '
    'Encontre uma resposta simples à pergunta inicial e a cena que sustenta cada causa. '
    'Cheque se a primeira tomada da máquina diz onde olhar. '
    'Reescreva os saltos entre causa e efeito. Corte as cenas que ensinam o mesmo passo '
    'e reorganize a ordem se ficar mais fácil acompanhar a peça. '
    'Preserve os IDs das cenas que restarem, a abertura, o encerramento e as etapas '
    'obrigatórias da demonstração. Atualize alvos, eventos e referências às cenas editadas. '
    'Mantenha o convite breve ao like após uma descoberta e a resposta direta no fim. '
    'Use o espaço necessário dentro dos limites e devolva somente o plano JSON completo.'
)

WRITING_V3 = (
    ' ROTEIRO EM ORDEM DE DESCOBERTA: comece por uma ação do cotidiano e pelo efeito '
    'que a pessoa percebe. Use essa observação e a pergunta numa fala curta, em tom de conversa. '
    'A pergunta da capa se sustenta sozinha. Na fala do gancho, acrescente a situação concreta '
    'que despertou a dúvida. Exemplo de ritmo: “Quando você fecha a torneira, o que segura '
    'a água lá dentro?” Crie uma pergunta própria do tema. Guarde os termos técnicos para '
    'quando a pessoa já tiver visto as peças. '
    'Na primeira tomada da máquina, diga onde olhar e entregue a primeira evidência. '
    'Em cada cena seguinte, mostre uma mudança, diga por que ela importa e dê o nome '
    'técnico da peça depois que sua função já ficou clara. Conecte cada consequência à cena seguinte. '
    'Na montagem, apresente a dificuldade que cada etapa resolve e dê tempo para observar a mudança. '
    'Se houver dois estados demonstrados, explique a diferença mantendo uma referência visual '
    'comum. Use uma comparação curta do cotidiano no ponto em que ela ajuda a entender a causa. '
    'Trate a comparação como exemplo verbal e use só ações que o modelo consegue demonstrar. '
    'Use frases curtas em português brasileiro e reserve o tempo extra para descobertas ou '
    'comparações úteis. Depois de uma descoberta perto da metade, faça um convite breve ao like '
    'com um trocadilho do tema e volte à explicação. '
    'Responda à pergunta inicial em uma frase e feche com um convite curto a seguir. '
    'Preencha o campo version com o número 1.'
)
REVIEW_V3 = (
    ' REVISÃO DIDÁTICA: leia como alguém que chegou sem saber o nome das peças. '
    'Comece pela fala de abertura. Reescreva a pergunta se ela usar jargão, repetir o título '
    'ou deixar de mencionar algo que a pessoa faz ou percebe nesse objeto no dia a dia. '
    'Guarde o nome das peças internas para as cenas em que elas aparecem. '
    'Verifique se a primeira cena da máquina entrega uma evidência e se cada passo '
    'explica uma mudança que aparece na imagem. '
    'Antecipe a função sempre que um termo técnico vier cedo demais. Preserve as cenas que dão '
    'tempo de entender o antes e o depois. Se faltar uma referência familiar para a causa, '
    'acrescente uma analogia breve e explicite o que as situações têm em comum. '
    'Quando uma cena recapitular o que já foi demonstrado, use esse tempo para uma '
    'consequência prática sustentada pela prova ou para explicar uma diferença que ainda '
    'confunde o espectador. Mantenha a resposta final curta e direta, '
    'o convite breve ao like no meio e os IDs, alvos, eventos e ordem das etapas obrigatórias. '
    'Confira a duração pretendida e o limite de palavras do episódio. Retorne o plano JSON completo.'
)

PACING_WRITING = (
    ' DURAÇÃO PELA PROVA. Na pauta curta, mostre uma causa e seu efeito. '
    'Na longa, cada cena da máquina precisa acrescentar uma mudança, uma comparação útil '
    'ou uma consequência nova que a imagem sustenta. Se a decisão do diretor listar '
    'pacing_evidence, use as três observações nessa ordem. Mostre cada nova evidência '
    'quando a fala precisa dela. Uma analogia concreta vale se esclarecer por que o efeito acontece. '
    'Use cenas extras só quando ensinam algo diferente. Termine com uma resposta direta. '
    'Depois de mostrar a primeira descoberta, perto da metade, encaixe um único convite '
    'com a palavra like e um trocadilho do tema, em até 12 palavras. Faça dele uma frase curta '
    'dentro de um plano da máquina e continue a explicação nesse mesmo plano. '
    'Use as palavras dos eventos para ações e relações físicas visíveis. O like não é um evento.'
)
PACING_REVIEW = (
    ' Na revisão, diga a mesma causa uma vez. Condense as passagens com a mesma informação '
    'e preserve os instantes que deixam ver uma mudança. Em pacing_evidence, confira a ordem '
    'das três observações e se são novas, viáveis e pertinentes à pergunta. '
    'Confira o like depois da primeira prova e antes da próxima frase técnica no mesmo plano. '
    'Reserve o último plano para a resposta e o convite a seguir.'
)

ASSEMBLY_INTRO_WRITING = (
    ' Na primeira etapa, diga em uma frase curta que vamos montar o mecanismo por partes. '
    'Uma entrada possível é “Vamos montar o freio por partes.” Passe direto à primeira ação e ao que ela muda. '
)
ASSEMBLY_INTRO_REVIEW = (
    ' Na primeira etapa, confira se a fala anuncia a montagem e já conduz à primeira ação. '
)
_ASSEMBLY_QUESTION_WRITING = (
    'Abra cada etapa de montagem com uma pergunta causal de até 14 palavras, seguida pela resposta na mesma cena. '
)
_ASSEMBLY_QUESTION_REVIEW = (
    'Em cada etapa de montagem, faça a pergunta na primeira frase e responda em seguida no mesmo plano. '
)

DISCOVERY_WRITING = (
    ' RESPOSTA EM IMAGEM. Depois da pergunta, a segunda cena tem action resultado e abre na peça '
    'mostrando a mudança que responde à pergunta, conforme opening_result. Diga em 5 a 18 palavras '
    'o que a pessoa já pode ver, com o evento no verbo exato da ação nas primeiras oito palavras. '
    'Use uma das cue_words se forem fornecidas. Guarde nomes e explicações para o miolo. '
    'A partir da terceira cena, mostre como chegamos a esse efeito; na montagem, volte às peças iniciais '
    'e mantenha a ordem das etapas verificadas. '
    + _ASSEMBLY_QUESTION_WRITING
    + 'Use de 30 a 52 palavras por etapa de montagem, '
    'com uma comparação familiar onde ajudar a entender a causa. Depois da última etapa, use no máximo '
    'uma cena extra para uma descoberta diferente e evite repetir o que acabou de ser mostrado. '
    'Nos demais vídeos, se houver duas cenas explicativas, abra duas delas com perguntas concretas. '
    'Cada explicação tem um ponto de atenção: alinhe o evento ao verbo da mudança e use o alvo que '
    'permite enxergá-la de perto. A duração vem das descobertas; corte o catálogo de peças e as repetições.'
)
DISCOVERY_REVIEW = (
    ' Preserve a segunda cena com action resultado, seu enquadramento, o único evento cedo e a fala '
    'curta sobre o efeito. Verifique se ela entrega uma resposta visual antes de explicar as etapas. '
    'Depois dela, confira a ordem e corte repetições. '
    + _ASSEMBLY_QUESTION_REVIEW
    + 'Use no máximo uma cena de descoberta entre '
    'a última etapa e a conclusão. Faça o destaque cair na palavra da ação.'
)

CONVERSATION_WRITING = (
    ' LINGUAGEM DE CONVERSA. Escreva para alguém que está vendo esse mecanismo pela primeira vez. '
    'Diga o que olhar e use uma ideia por frase. Quando duas peças estiverem em cena, nomeie '
    'qual delas se move e o que ela muda. Explique pela função antes de apresentar o nome técnico. '
    'Na causa mais difícil, use uma comparação curta do cotidiano. Diga o que as duas situações '
    'têm em comum e volte à peça na frase seguinte. A comparação é falada e usa a imagem disponível. '
    'Uma observação bem-humorada sobre a situação cabe depois que a ação ficou clara. '
    'No pedido de like, use um trocadilho se sair natural para o assunto e o público.'
)
CONVERSATION_REVIEW = (
    ' Leia a fala como uma conversa. Troque expressões como “no teste simples real” e '
    '“sem trégua aqui” por uma observação concreta da cena, ou corte a expressão. '
    'Cada resposta precisa deixar claro o que agiu, o que mudou e por quê. '
    'Confira se a comparação esclarece aquela causa específica. '
    'Mantenha a graça curta quando ela encaixar depois da explicação.'
)


def discovery_writing(*, assembly_intro=False):
    if not assembly_intro:
        return DISCOVERY_WRITING
    return DISCOVERY_WRITING.replace(
        _ASSEMBLY_QUESTION_WRITING,
        ASSEMBLY_INTRO_WRITING.strip() + ' Nas etapas seguintes, faça uma pergunta causal de até 14 palavras '
        'e responda na mesma cena. ',
    )


def check_discovery_questions(shots, demonstration, *, assembly_intro=False):
    explanatory = shots[2:-1]
    steps = (demonstration or {}).get("steps")
    if steps:
        explanatory = explanatory[:len(steps)]
    else:
        explanatory = [shot for shot in explanatory if shot["camera"] in MECHANISM_CAMERAS]
    leading_questions = 0
    for index, shot in enumerate(explanatory):
        if steps and not 30 <= len(shot["text"].split()) <= 52:
            raise ValueError(f"Enxugue {shot['id']} para 30 a 52 palavras com uma mudança e sua consequência.")
        if steps and assembly_intro and index == 0:
            continue
        question, punctuation, answer = shot["text"].partition("?")
        if punctuation and 3 <= len(question.split()) <= 14 and len(answer.split()) >= 4:
            leading_questions += 1
    required = len(explanatory) - int(assembly_intro) if steps else min(2, len(explanatory))
    if leading_questions < required:
        raise ValueError("Abra as etapas com perguntas causais curtas e responda logo na mesma cena.")

LIKE = re.compile(r'\blike\b', re.IGNORECASE)
MECHANISM_CAMERAS = ('detalhe', 'conjunto')


def retime_like(shots, demonstration, proof, repairs):
    """Move a standalone invitation when it would interrupt the first evidence."""
    from .library_demonstration import AFTER

    sentences = [re.split(r'(?<=[.!?])\s+', shot['text'].strip()) for shot in shots]
    invites = [(i, j) for i, lines in enumerate(sentences) for j, line in enumerate(lines) if LIKE.search(line)]
    if len(invites) != 1:
        return False
    source, index = invites[0]
    invite = sentences[source][index]
    if len(invite.split()) > 12 or len(sentences[source]) < 2 or any(
        re.search(r'\b' + re.escape(event['word']) + r'\b', invite, re.I)
        for event in shots[source]['events']
    ):
        return False

    visual = [i for i in range(1, len(shots) - 1)
              if shots[i]['camera'] in MECHANISM_CAMERAS and shots[i]['events']]
    if not visual:
        return False
    spec = demonstration or {}
    if len(spec.get('states', ())) == 2 and not spec.get('steps'):
        first = next((i for i in visual if shots[i]['action'] == AFTER), visual[0])
    elif spec.get('steps') or spec.get('beats') or not proof:
        first = visual[0]
    else:
        first = next((i for i in visual if (shots[i]['target'], shots[i]['camera']) ==
                      (proof['target'], proof['camera'])), visual[0])

    sentences[source].pop(index)
    total = sum(len(shot['text'].split()) for shot in shots)
    half_invite = len(invite.split()) / 2
    offset = 0
    slots = []
    for i, (shot, lines) in enumerate(zip(shots, sentences)):
        event = (re.compile(r'\b' + re.escape(shot['events'][0]['word']) + r'\b', re.I)
                 if i in visual and i >= first else None)
        proof_seen = False
        for j, line in enumerate(lines, start=1):
            offset += len(line.split())
            proof_seen = proof_seen or (event is not None and event.search(line) is not None)
            if proof_seen and j < len(lines) and offset <= .72 * total:
                position = (offset + half_invite) / total
                if (i, j) == (source, index) and .40 <= position <= .60:
                    return False
                slots.append((abs(position - .50), i, j))
    if not slots:
        return False
    _, dest, position = min(slots)
    if (source, index) == (dest, position):
        return False
    sentences[dest].insert(position, invite)
    changed = {i: ' '.join(sentences[i]) for i in (source, dest)}
    for i, speech in changed.items():
        if not 40 <= len(speech) <= 500 or any(
            len(re.findall(r'\b' + re.escape(event['word']) + r'\b', speech, re.I)) != 1
            for event in shots[i]['events']
        ):
            return False
    for i, speech in changed.items():
        shots[i]['text'] = speech
    repairs.append(f"reposition_like:{shots[source]['id']}->{shots[dest]['id']}")
    return True


def editorial_format(out):
    marker = Path(out) / MARKER if out is not None else None
    if marker is None or not marker.is_file():
        return None
    return json.loads(marker.read_text()).get("episode_format")


def writing_version(out):
    marker = Path(out) / MARKER if out is not None else None
    return json.loads(marker.read_text()).get('writing_version', 0) if marker and marker.is_file() else 0


def policy(slug,out,descriptor,*,demonstration=None):
    out=Path(out);marker=out/MARKER
    if marker.exists():
        row=json.loads(marker.read_text())
        if row.get('version')!=1 or row.get('channel')!=slug or row.get('descriptor_sha256')!=digest(descriptor):
            raise ValueError('Creative checkpoint identity changed')
        if row.get('openings')!=list(opening_choices(descriptor)):
            raise ValueError('Pinned creative opening admission changed')
        return row
    # No rewording on a started or cached prior request, even after disabling the policy.
    completed_plan = any((out / name).is_file() for name in ("plan-written.json", "plan-reviewed.json"))
    if completed_plan or any(out.glob('writer-*.json')) or any(out.glob('review-*.json')) or any(out.glob('format-repair-*.json')):
        return None
    if not (ROOT/'enabled.json').is_file():return None
    direction = out / "asset-direction.json"
    decision = json.loads(direction.read_text()) if direction.is_file() else {}
    spec = demonstration or {}
    many_changes = max(len(spec.get('steps', ())), len(spec.get('beats', ())),
                       len(decision.get('pacing_evidence', ()))) >= 3
    if many_changes:
        form = 'extended'
    elif not spec and decision.get('episode_format') == 'standard':
        form = 'medium'
    else:
        form = 'brief'
    from .library_runtime_policy import settings

    if settings().get("long_form_v1") is True:
        form = 'long'
    from .library_build_loop_v1 import switched_on as build_loop_on

    # The build loop opens on its first failure, framed by the chain skeleton; a result-first opening would ask the
    # same second scene for the director's proof target, and no script satisfies both. The build loop wins.
    result_first = slug in settings().get("result_first_channels", ()) and not build_loop_on()
    row={'version':1,'hook_version':7 if result_first else 6,'writing_version':5 if result_first else 4,'channel':slug,
         'descriptor_sha256':digest(descriptor),'openings':list(opening_choices(descriptor)),
         'episode_format':form}
    if result_first:
        row["language_version"] = 1
    with marker.open('x',encoding='utf-8') as f:json.dump(row,f,ensure_ascii=False)
    return row

def instructions(system,policy,*,opening=None,assembly_intro=False):
    if not policy:
        if opening:
            system=system.replace('Primeira camera ator;', 'Primeira camera: '+opening+';', 1)
        return system,''
    # Replace contradictory instructions rather than appending a conflicting prompt.
    a='Primeira camera ator; última cta com convite a seguir o canal e events vazio. '
    b='Use planos abertos e detalhes variados, ao menos três targets distintos quando disponíveis. '
    if system.count(a)!=1 or system.count(b)!=1: raise ValueError('Editorial anchors changed')
    openings=(opening,) if opening else policy['openings']
    system=system.replace(a,'Primeira camera: '+', '.join(openings)+'; última cta com convite a seguir o canal e events vazio. ',1).replace(b,'Use planos e alvos relevantes à explicação, sem mínimo artificial de alvos. ',1)
    hook = policy.get('hook_version',1) in (2,3,4,5,6,7)
    if policy.get("writing_version") in (4, 5):
        writing = WRITING_V3 + PACING_WRITING
        review = REVIEW_V3 + PACING_REVIEW
        if policy["writing_version"] == 5:
            discovery_review = DISCOVERY_REVIEW
            if assembly_intro:
                discovery_review = discovery_review.replace(
                    _ASSEMBLY_QUESTION_REVIEW,
                    ASSEMBLY_INTRO_REVIEW.strip() + ' Nas etapas seguintes, mantenha uma pergunta curta '
                    'com resposta no mesmo plano. ',
                )
            review += discovery_review
            if policy.get("language_version") == 1:
                writing = writing.replace(
                    "com um trocadilho do tema e volte à explicação.", "e volte à explicação.",
                ).replace(
                    "com a palavra like e um trocadilho do tema, em até 12 palavras.",
                    "com a palavra like, em até 12 palavras.",
                )
                writing += CONVERSATION_WRITING
                review += CONVERSATION_REVIEW
        return system + writing, review
    if policy.get("writing_version") == 3:
        return system + WRITING_V3, REVIEW_V3
    if policy.get("episode_format"):
        return system + WRITING_V2 + (HOOK_GUIDE if hook else ""), REVIEW_V2 + (HOOK_REVIEW if hook else "")
    return system+GUIDE+(HOOK_GUIDE if hook else ''),REVIEW+(HOOK_REVIEW if hook else '')

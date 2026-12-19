"""Build loop v1: the "você monta errando" format for library episodes.

After the hook, the episode is a chain of cycles: a "Mas…" shot where a part is missing
and the mechanism fails on screen, then an "Então você coloca…" shot where the Máquina
rewinds and the part enters, ending in "Esse é o <nome>". The writer declares the cycles
in a plan-level list, like the other optional plan features:

    "buildLoop": [
      {"shot_id": "cena_04", "falha": {"tipo": "vaza", "alvo": "copo", "origem": "vedacao"}},
      {"shot_id": "cena_05", "entra": {"alvo": "vedacao", "tipo": "encaixa", "nome": "vedação"}}
    ]

Failures use the model's own failure states when it declares them (passed to the writer
as falhas_nativas) and generic visuals otherwise. The compiled native adapter also gets
a looping clock, so the model keeps running past its own demo length.
"""
import difflib
import json
import os
import re
from pathlib import Path

from .library_archive import write_json

VERSION = 1
MARKER = "build-loop-v1.json"
# Episodes opted in to the second set of rules: no early call to action (scrub_calls) and
# failures retargeted away from parts that are not installed yet.
RULES_MARKER = "build-loop-rules-v2.json"
FIELD = "buildLoop"
ASSETS = Path(__file__).with_name("assets")
BUNDLES = ASSETS / "expanded-models-v1" / "bundles"
FAILURES = ("vaza", "espirra", "treme", "tomba", "quebra", "apaga", "esquenta", "congela", "pisca")
ENTRANCES = ("encaixa", "cai", "desliza", "sobe", "cresce", "surge", "gira")
TUNING = {
    "tailMargin": 8, "loopStart": 20, "failDelay": 0.5, "titleHold": 1.7,
    # The hook shows the finished machine; the first machine shot opens on it whole, then the
    # missing parts fly off and leave blue outlines ("ghosts") where they go, so nothing vanishes
    # unexplained and what stays never floats in the air.
    "burst": {"hold": 0.45, "flight": 0.55, "stagger": 0.08, "title": "DESMONTOU!"},
    "ghost": {"color": 0x2aa8ff, "fill": 0.14, "edge": 1.0, "angle": 35, "fadeOut": 0.35, "glow": 0.6},
    # The ⏸ after each rewind: one beat, or the viewer thinks the video froze.
    "pauseHold": 1.2, "rewind": 0.8,
    # Long shots cut to a new framing at sentence breaks (at least "min" seconds apart, never in
    # the last "tail" seconds); the hook is a full-screen hero shot of the finished machine.
    "cuts": {
        "min": 2.4, "tail": 1.4, "settle": 2.6, "order": ["wide", "close", "orig"],
        "views": {
            "hero": {"direction": [0.42, 0.3, 1], "rect": [0.03, 0.2, 0.97, 0.67], "fov": 40, "orbit": 0.35},
            "wide": {"direction": [0.62, 0.45, 1], "rect": [0.03, 0.11, 0.97, 0.65], "fov": 42},
            "close": {"direction": [0.38, 0.18, 1], "rect": [0.12, 0.17, 0.88, 0.55], "fov": 34},
        },
    },
    "meter": {"label": "MONTAGEM", "failed": "FALHOU ✗", "done": "FUNCIONANDO ✓"},
}
# A bigger stage: the hook cranes down from the whole set onto the machine, the closing shot tours the
# installed parts in order, and the light follows the story (red on a failure, a warm flash on the fix).
STAGING = {
    "opening": {"seconds": 2.2, "direction": [0.3, 1.0, 1], "rect": [0.3, 0.36, 0.7, 0.52], "fov": 42,
                "maxDistance": 400},
    "tour": {"delay": 0.4, "seconds": 7, "share": 0.7, "min": 3, "settle": 0.2, "direction": [0.42, 0.3, 1],
             "lean": 0.35, "context": 0.03, "rect": [0.1, 0.18, 0.9, 0.58], "fov": 38},
    "mood": {"failDelay": 0.6, "ramp": 0.9, "fail": 0.75, "fixDelay": 0.45, "fixHold": 1.3, "fix": 0.8,
             "close": 0.45},
}
ADAPTER = "update(t){model.atualizar(t);}"
CLOCK = ("update(t){const c=window.AutoShortsModelClockV1;"
         "model.atualizar(c?c.time(t):t,c?c.controls():undefined);}")
BASE = re.compile(r"carcaca|carcaça|base|corpo|gabinete|chassi|estrutura", re.I)
LIQUID = re.compile(r"liquido|líquido|agua|água|fluido|oleo|óleo|suco|leite", re.I)

WRITING = (
    " FORMATO VOCÊ MONTA (prevalece sobre a estrutura anterior): conte como se o espectador "
    "estivesse construindo a máquina e errando. Gancho em segunda pessoa com três partes, nesta ordem: "
    "uma pergunta que liga o tema ao dia a dia de quem assiste (\"Você já quis saber como o leite que você toma "
    "todo dia é feito?\"); a máquina apresentada pelo nome (\"Uma das etapas passa por esta máquina: a "
    "desnatadeira.\"); e, numa frase, para que ela serve e por que não se faz do jeito antigo (à mão, "
    "esperando horas). Um número surpreendente, se houver (segundos em vez de horas), vem depois disso. Nunca comece a montagem sem o espectador saber que máquina é e para que serve. Depois, de 4 a 6 ciclos (3 se só houver três peças com função real), cada um em duas cenas seguidas: "
    "(1) \"Mas…\": falta uma peça e algo dá errado na tela; (2) \"Então você coloca…\": a peça "
    "entra, a fala diz o que ela faz no funcionamento da máquina, com uma comparação curta do dia a dia "
    "(como a aba de um boné, como uma garrafa térmica) e, se ajudar, um número real do manual, arredondado, e "
    "termina em "
    "\"Esse é o <nome>\" ou \"Essa é a <nome>\". Cada problema nasce do conserto anterior ou de uma situação nova de uso (chuva, inverno, carga "
    "maior, mais gente), não só da ordem de montagem. Cada cena tem de 25 a 45 palavras: o tamanho do vídeo vem "
    "de mais ciclos, nunca de repetir a mesma ideia com outras palavras; nada de frases de enchimento como "
    "\"você espera e nada muda\", \"parece flutuar\" ou palavras soltas como \"mesmo\" e \"ali\" no fim. Invente uma consequência "
    "engraçada própria do tema que volte a cada falha e aconteça com quem usa a máquina (uma pessoa, um "
    "bicho, a comida), de um jeito que se sente: molha, esfria, queima, suja, faz barulho. Escreva como quem "
    "conta uma história, com "
    "frases que correm e ligam causa e consequência (\"o motor gira, mas a fruta continua lá, "
    "olhando pra você\"), nunca frases telegráficas de três palavras em sequência. Câmera: na cena "
    "de falha, mostre a peça que falha; na cena de conserto, mostre a peça que entra, ou um conjunto "
    "admitido que a contenha; nunca use como câmera uma peça que ainda não entrou, fora da própria "
    "cena de falha dela. Declare os ciclos em buildLoop: na cena de "
    "falha, {\"shot_id\", \"falha\": {\"tipo\", \"alvo\", \"origem\"?, \"nativa\"?, \"grito\"?}}; tipo é um de "
    + ", ".join(FAILURES) + "; alvo é a peça visível que sofre a falha e precisa aparecer na câmera "
    "da cena; origem é a peça ausente de onde o líquido escapa (vaza, espirra); nativa é uma das "
    "falhas_nativas do modelo quando ela descreve exatamente o problema; grito é a exclamação de uma ou duas "
    "palavras que aparece na tela durante a falha (PINGA!, CONGELOU!, ROUBA O CALOR). Na cena de conserto, "
    "{\"shot_id\", \"entra\": {\"alvo\", \"tipo\", \"nome\"}}; alvo é a peça que entra, tipo é um de "
    + ", ".join(ENTRANCES) + " e nome é como a fala chama a peça. A peça que entra não pode ser "
    "alvo de câmera nem aparecer na fala como já presente antes do conserto. Se roteiro_base existir, "
    "use exatamente esses ids, câmeras e alvos, nessa ordem, escreva a fala de cada cena a partir do papel "
    "dela e copie roteiro_base.buildLoop para buildLoop. A piada volta a cada falha, sempre concreta e "
    "com outras palavras; nunca repita uma frase inteira. Sem metáforas abstratas como vazio, destino ou alma. Feche com tudo "
    "funcionando junto, um \"é por isso que…\" ligado ao dia a dia e uma pergunta para os comentários. "
    "Cada falha é o problema real que aquela peça resolve na máquina de verdade, e o conserto diz para que ela "
    "serve; nunca invente um problema só para a peça entrar. Se a carcaça, a caixa ou a tampa entrar no fecho, "
    "diga numa frase para que ela serve (proteger as peças, segurar, dar acabamento), sem transformá-la em problema. "
    "Essa cena final explica em palavras simples o mecanismo que responde ao título (o que muda de uma peça "
    "para a outra e por quê), não só que as peças funcionam juntas. Nunca escreva \"o manual diz\", "
    "\"o manual usa\" ou \"o manual lista\": diga o fato como fato, ou deixe de fora. "
    "Nunca peça like, inscrição, para seguir o canal ou para comentar antes das duas últimas cenas. "
    "Na fala, chame cada peça pelo nome em português, nunca pelo id técnico (compressor0, mancalEntrada). "
    "Para a voz respirar, frases de até 15 palavras, uma ideia por frase; a cena virada termina com uma "
    "pergunta curta que o fecho responde logo na primeira frase (a voz faz uma pausa maior depois de pergunta). "
    "A cena final liga de volta ao gancho numa frase curta e convida a seguir, sem frases genéricas; ao "
    "convidar, diga sempre a palavra canal antes do nome (\"Siga o canal Prato Limpo\", nunca \"Siga o Prato "
    "Limpo\"), porque a voz junta o artigo ao nome. "
    "Se roteiro_base.titulo existir, ele é o title: a mesma pergunta do dia a dia que abre o gancho, sem "
    "precisar do nome da máquina; a cover resume essa pergunta. A piada acontece sempre com a mesma vítima "
    "(roteiro_base.vitima), cada vez pior, e faz sentido com o que a máquina entrega. "
    "Se roteiro_base.aplicacao existir, é o uso real da máquina, algo que o espectador consegue imaginar: o "
    "gancho diz onde ela trabalha de verdade antes das peças, e o fecho termina nesse uso, com a escala "
    "(é isso que move o ônibus). "
    "O vídeo existe para ensinar uma coisa curiosa (roteiro_base.angulo): o gancho promete essa revelação "
    "sem entregá-la, cada ciclo monta o que é preciso para entendê-la, a cena virada traz uma descoberta nova "
    "e o fecho entrega a revelação com clareza. Números só do manual; sem número no manual, use uma comparação. "
    "title e cover falam do efeito que o público reconhece ou de um número surpreendente, sem jargão que "
    "confunda (o revolver do microscópio parece arma; prefira \"Como o microscópio aumenta 400 vezes?\"). "
    "PALAVRAS DIFÍCEIS: construcao.palavras_que_a_voz_erra lista palavras que a voz do narrador já pronunciou errado; troque cada uma por uma palavra comum de mesmo sentido; se for o nome de uma peça, mantenha o nome, mas diga-o numa frase curta só dele (Essa é a palheta.), sem outra palavra difícil perto. Escreva números e unidades por extenso (dois metros, não 2 m), no máximo um número por frase. "
)
REVIEW = (
    " VOCÊ MONTA: confira se cada conserto resolve exatamente a falha da cena anterior, se nenhuma frase "
    "se repete igual, se a piada é concreta e varia, e se cada falha acontece numa peça que a câmera da cena mostra, se o "
    "conserto vem na cena seguinte e termina com o nome da peça, e se buildLoop aponta as cenas certas. "
    "Confira também se a falha acontece com quem usa a máquina de um jeito que se sente, se cada problema nasce "
    "do conserto anterior ou de uma situação nova, e se cada conserto traz uma comparação curta do dia a dia. "
    "Confira se cada falha é o problema real que a peça resolve na máquina de verdade e se o conserto diz para "
    "que ela serve; reescreva qualquer problema inventado só para a peça entrar e qualquer drama em torno da "
    "carcaça, da caixa ou da tampa. "
    "Confira se nenhum problema é só a ausência da peça (sem motor, nada gira), se a piada acontece sempre com "
    "a mesma vítima e faz sentido com o que a máquina entrega, e se o title é a pergunta do dia a dia do gancho. "
    "Confira palavra por palavra se cada termo existe em português e é o certo no contexto (golada, não "
    "goleada) e se nenhuma frase passa de 15 palavras. "
    "Tire qualquer pedido de like, inscrição, para seguir o canal ou para comentar que apareça antes "
    "das duas últimas cenas. Corte frases de enchimento e repetições; confira se cada conserto diz o que a peça "
    "faz, sem \"o manual diz\", se o final explica o mecanismo que responde ao título, se o gancho liga o tema "
    "ao dia a dia, diz o nome da máquina e para que ela serve antes da primeira falha, se o fecho volta a esse uso "
    "(roteiro_base.aplicacao: uma coisa concreta que a máquina move ou alimenta, nunca só uma lista vaga) "
    "e se title e cover não usam jargão que confunda. "
    "Por fim, leia como um espectador exigente que rola o feed e dê nota de 0 a 10 a: o gancho prende nos "
    "dois primeiros segundos; o espectador aprende algo curioso que não sabia; o fecho entrega a revelação "
    "prometida no gancho; dá vontade de mandar o vídeo para alguém. Se alguma nota ficar abaixo de 8, "
    "reescreva as cenas responsáveis antes de responder, sem mudar ids, câmeras nem buildLoop. "
    "Confira se alguma fala usa uma palavra de construcao.palavras_que_a_voz_erra ou um número com algarismo "
    "ou unidade abreviada e reescreva essas frases como manda a regra das palavras difíceis."
)


SHELL = re.compile(r"carcaca|carcaça|tampa|cobertura|gabinete|corpo|caixa|involucro|invólucro|capo|capô", re.I)
SKELETON = "build-chain-skeleton.json"
ILLUSTRATIONS = "ilustracoes"
# The 2D drawings and their Portuguese names: the planner names the object in words and the code picks the
# drawing whose names the story itself uses; see icon_for.
ICON_ART = json.loads((ASSETS / "library-illustration-art-v1.json").read_text())
ICONS = tuple(ICON_ART["icons"])
STAINS = ("gordura", "agua", "sujeira", "fumaca", "queimado", "fogo", "gelo") + tuple(ICON_ART["stains"])


def _plain_words(text):
    import unicodedata

    text = unicodedata.normalize("NFD", str(text or "").lower())
    text = "".join(c if c.isalnum() else " " for c in text if not unicodedata.combining(c))
    return [_singular(w) for w in text.replace("_", " ").split()]


def _bare(word):
    """A word as the narration timeline matches it: lowercase, no accents, letters and digits only."""
    import unicodedata

    text = unicodedata.normalize("NFD", str(word or "").lower())
    return "".join(c for c in text if c.isalnum() and not unicodedata.combining(c))


def _singular(word):
    if len(word) > 3 and word.endswith(("oes", "aes")):
        return word[:-3] + "ao"
    if len(word) > 4 and word.endswith("is"):
        return word[:-2] + "l"
    if len(word) > 3 and word.endswith("s"):
        return word[:-1]
    return word


LABELS = sorted({(tuple(_plain_words(name)), icon) for icon, names in ICON_ART["labels"].items() for name in names
                 if len("".join(_plain_words(name))) >= 3}, key=lambda item: (-len(item[0]), item[1]))


def _said(text):
    """The drawing for the first object a text names (the longest name wins at the same place)."""
    words, best = _plain_words(text), None
    for label, icon in LABELS:
        n = len(label)
        for start in range(len(words) - n + 1):
            if tuple(words[start:start + n]) == label:
                if best is None or start < best[0]:
                    best = (start, icon)
                break
    return best[1] if best else None


def icon_for(choice, story=None):
    """The drawing for what the planner chose, or for what the story says when there is a story text.

    The story is the truth: its first named object is the drawing ("o pão do seu café" is the bread, not the
    cup the word café would also fit), and a story that names nothing drawable gets no card. Without a story
    text, the planner's choice, by key or by name."""
    if str(story or "").strip():
        return _said(story)
    return choice if choice in ICONS else _said(choice)

EXAMPLE = (
    "EXEMPLO DE QUALIDADE (liquidificador; não copie peças, frases nem piada, só o nível): "
    "gancho: \"Você já quis saber como a vitamina do seu café da manhã fica lisinha? Ela passa por esta "
    "máquina: o liquidificador, que transforma fruta inteira em bebida em poucos segundos. Sem ele, você faz um "
    "copo cheio de fruta inteira e um braço muito cansado.\" | falha: \"Então você coloca um motor "
    "embaixo do copo e liga. O motor gira, gira, gira, mas a fruta continua lá no fundo, inteirinha, olhando pra "
    "você.\" | conserto: \"Então você prende lâminas afiadas no fundo do copo, ligadas ao eixo do motor. Agora cada "
    "volta do motor vira um corte. Essas são as lâminas.\" | falha: \"Mas o eixo precisa atravessar o fundo do copo "
    "pra chegar nas lâminas. E por esse furo o suco escorre direto pra base, e a sua vitamina vai decorar a bancada "
    "inteira.\" | conserto: \"Então você coloca um anel de borracha bem apertado em volta do eixo. O eixo continua "
    "girando, mas o líquido não passa. Essa é a vedação.\" | falha: \"Mas agora tudo gira tão rápido que a vitamina "
    "sobe pelas paredes e pula pra fora do copo. E lá vai a sua vitamina decorar a bancada de novo.\" | fecho: "
    "\"É por isso que o liquidificador puxa tudo pra baixo.\" Note: cada conserto resolve exatamente a falha "
    "anterior, a piada é concreta e muda de forma a cada volta, e a peça só aparece depois do problema que ela resolve."
)

CHAIN_SYSTEM = (
    "Você planeja um vídeo no formato VOCÊ MONTA: o espectador constrói a máquina e erra. Responda só JSON: "
    "{\"maquina\": \"nome comum da máquina, como o público a chama\", \"proposito\": \"numa frase, para que "
    "ela serve, por que é usada e onde aparece na vida de quem assiste (o leite que você toma passa por ela)\", "
    "\"gancho\": \"abertura em segunda pessoa: uma pergunta que liga o tema ao dia a dia, a máquina apresentada "
    "pelo nome e para que ela serve (Você já quis saber como o leite que você toma todo dia é feito? Uma das "
    "etapas passa por esta máquina: a desnatadeira, que separa o creme do leite.)\", "
    "\"pergunta\": \"a pergunta do dia a dia que abre o gancho, curta, que vira o título do vídeo, sem precisar "
    "do nome da máquina (Pra onde vai a gordura do leite desnatado?)\", "
    "\"jeito_antigo\": \"como se fazia isso sem a máquina, à mão ou esperando (deixar o leite descansar horas e "
    "tirar a nata com a colher), e o que a máquina ganha, com um número real se houver (segundos em vez de "
    "horas)\", \"vitima\": \"o objeto que sofre todas as falhas, sempre o mesmo: algo que quem usa ESTA "
    "máquina tem nas mãos ou por perto quando ela falha (numa porta de banco, a sua bolsa; num liquidificador, a sua "
    "camisa); quando a máquina move ou alimenta outra coisa (uma célula, bateria, motor, turbina ou gerador), "
    "a vitima é essa coisa, a mesma de aplicacao (o ônibus que engasga e para no ponto), nunca um objeto sem "
    "relação com a máquina\", "
    "\"aplicacao\": {\"onde\": \"a coisa concreta do dia a dia que esta máquina move, alimenta ou produz, que o "
    "espectador consegue imaginar, com a escala se houver (umas quatrocentas dessas células, empilhadas, movem um "
    "ônibus; uma dessas resfria a sua geladeira)\", \"icone\": \"essa coisa em até três palavras (ônibus)\"}, "
    "\"angulos\": [de 3 a 5 fatos curiosos e verdadeiros sobre essa máquina, cada um {\"fato\": \"o que "
    "surpreende e muda como a pessoa enxerga algo do dia a dia\", \"fonte\": \"manual ou física conhecida\"}], "
    "\"angulo\": \"o fato escolhido entre os angulos pelo teste: alguém mandaria este vídeo para um amigo por "
    "causa dele? É a revelação que o final entrega\", \"virada\": \"descoberta perto do fim, ligada ao angulo, "
    "que muda como a pessoa vê a máquina (um erro comum, uma consequência do dia a dia, um detalhe escondido)\", "
    "\"vitima_icone\": \"o desenho da vitima, o objeto em até três palavras\", \"mancha\": \"o que a falha deixa na vitima, um de "
    "manchas\", \"antes\": {\"icone\": \"o jeito antigo, o objeto em até três palavras\", \"texto\": \"até 10 letras (HORAS)\"}, "
    "\"agora\": {\"icone\": \"o jeito da máquina, o objeto em até três palavras\", \"texto\": \"até 10 letras (SEGUNDOS)\"}, "
    "\"produtos\": [até 2 {\"icone\", \"texto\"}: o que sai da máquina e chega à vida de quem assiste], "
    "\"piada\": \"consequência concreta e engraçada que a falha causa na vitima, de um jeito que se sente "
    "(molha, esfria, queima, suja, faz barulho), que volta a cada falha cada vez pior e faz sentido com o que a "
    "máquina entrega (se ela tira a gordura, a falha deixa gordura onde não devia)\", "
    "\"ciclos\": [{\"problema\": \"o que dá errado sem a peça, numa frase concreta\", \"peca\": \"id da peça que "
    "resolve\", \"nome\": \"como a fala chama a peça\", \"falha\": {\"tipo\", \"alvo\", \"origem\"?, \"nativa\"?}, "
    "\"grito\": \"exclamação de uma ou duas palavras que aparece na tela durante a falha (PINGA!, CONGELOU!)\", "
    "\"conserto\": \"para que a peça serve no funcionamento real e como resolve exatamente esse problema\", \"comparacao\": \"comparação curta com algo "
    "do dia a dia que explica o conserto (como a aba de um boné)\", \"comparacao_icone\": \"o objeto da "
    "comparação, o objeto em até três palavras, ou omita se nenhum servir\", \"fato\": \"um número, medida ou "
    "detalhe concreto dessa peça, do manual\"}], \"fecho\": \"frase é por isso que… que volta ao uso do "
    "dia a dia e "
    "responde à pergunta do tema\"}. De 4 a 6 ciclos (3 se só houver três peças com função real), cada um resolvendo um problema físico real que o espectador "
    "entende, todos ligados à pergunta do tema; o primeiro ciclo é o problema do jeito antigo, que a máquina existe para resolver (esperar horas, fazer à "
    "mão, não dar conta da quantidade), e cada problema seguinte nasce do conserto anterior ou de uma "
    "situação nova de uso (chuva, inverno, carga maior, mais gente), não só da ordem de montagem. Cada peca é um id de "
    "targets, usado uma vez só. falha.tipo é um de tipos_de_falha; falha.alvo é uma peça que já está montada e "
    "visível naquele momento (nunca a peça ausente nem uma que só entra depois); origem é a peça ausente de onde o "
    "líquido ou a sujeira escapa; nativa é uma das falhas_nativas só quando descreve exatamente o problema. Se "
    "PROPÓSITO REAL: cada ciclo responde por que essa peça existe na máquina de verdade. O problema é o que de "
    "fato aconteceria sem ela numa máquina real (o motivo pelo qual ela foi inventada), e o conserto diz para que "
    "ela serve. Teste cada ciclo: se você tirasse essa peça da máquina real, esse problema aconteceria? Se não, ou "
    "se o problema foi inventado só para a peça entrar (fica feio, cai do nada, some), não faça ciclo dessa peça. "
    "Nenhum problema é só a ausência da peça (sem motor, nada gira; sem canal, nada sai): diga o que dá "
    "errado para quem usa. Prefira 4 ciclos verdadeiros a 6 com um inventado. Carcaça, caixa, tampa ou gabinete externo não ganha ciclo "
    "de falha: o motor a encaixa no fecho, fechando a máquina pronta. Só faça ciclo dela quando tiver uma função "
    "própria no mecanismo (segurar pressão, vedar, isolar calor). Não use metáforas abstratas (vazio, destino, "
    "alma); fale de comida, choque, sujeira, barulho, calor, coisas que se veem. "
    "O VÍDEO ENSINA O ANGULO: não é uma lista de peças. Os ciclos montam o que o espectador precisa para "
    "entender a revelação, e cada conserto acrescenta uma peça desse raciocínio. Números só do manual; nunca "
    "invente um número. "
    "DESENHOS: em vitima_icone, antes.icone, agora.icone, produtos[].icone e comparacao_icone escreva o objeto "
    "concreto em uma a três palavras, como a fala o chama (pão, xícara de café, caixa de leite); o vídeo escolhe o "
    "desenho por esse nome e não mostra o cartão se não houver desenho certo. A vitima é um objeto que se vê "
    "(o pão, a camisa), não uma pessoa. manchas são " + ", ".join(STAINS) + ". "
    "PALAVRAS DIFÍCEIS: construcao.palavras_que_a_voz_erra lista palavras que a voz do narrador já pronunciou errado; troque cada uma por uma palavra comum de mesmo sentido; se for o nome de uma peça, mantenha o nome, mas diga-o numa frase curta só dele (Essa é a palheta.), sem outra palavra difícil perto. Escreva números e unidades por extenso (dois metros, não 2 m), no máximo um número por frase. "
)


# Model ids are written without accents; said aloud or shown on screen they need them (CARCACA -> CARCAÇA).
ACCENTED = {
    "carcaca": "carcaça", "capo": "capô", "involucro": "invólucro", "valvula": "válvula", "valvulas": "válvulas",
    "helice": "hélice", "helices": "hélices", "pistao": "pistão", "pistoes": "pistões", "embolo": "êmbolo",
    "camara": "câmara", "termometro": "termômetro", "manometro": "manômetro", "botao": "botão",
    "cartao": "cartão", "oleo": "óleo", "agua": "água", "ima": "ímã", "cambio": "câmbio", "agulhao": "agulhão",
    "eletrodo": "eletrodo", "anodo": "ânodo", "catodo": "cátodo", "tubulacao": "tubulação",
    "conexao": "conexão", "ignicao": "ignição", "camera": "câmera", "lampada": "lâmpada", "bau": "baú",
    "funil": "funil", "pa": "pá", "pas": "pás", "fusivel": "fusível", "nucleo": "núcleo", "cilindro": "cilindro",
    "turbina": "turbina", "radiador": "radiador", "pneumatico": "pneumático", "hidraulico": "hidráulico",
    "eletrico": "elétrico", "eletrica": "elétrica", "termica": "térmica", "termico": "térmico",
    "magnetico": "magnético", "mecanico": "mecânico", "ceramica": "cerâmica", "plastico": "plástico",
    "metalico": "metálico", "vidro": "vidro", "pressao": "pressão", "rotacao": "rotação",
    "transmissao": "transmissão", "exaustao": "exaustão", "combustao": "combustão", "cabeca": "cabeça",
    "pecas": "peças", "peca": "peça", "agulha": "agulha", "bobina": "bobina", "mola": "mola",
}


def accented(words):
    return " ".join(ACCENTED.get(w, w) for w in words.split(" "))


def spoken(part_id):
    """How a model id is said aloud: mancalEntrada -> mancal entrada, compressor0 -> compressor, carcaca -> carcaça."""
    words = re.sub(r"([a-zà-ú])([A-Z])", r"\1 \2", str(part_id)).replace("_", " ").replace("-", " ")
    words = re.sub(r"\d+", " ", words)
    words = [w for w in words.split() if not (len(w) == 1 and w.isupper())]
    return accented(" ".join(words).lower()) or str(part_id)


def speak_numbers(plan, repairs):
    """Digits the free model left in the speech, said in words; a part id without its accent gets it back."""
    from .library_spoken_numbers_v1 import por_extenso

    bare = re.compile(r"\b(" + "|".join(k for k, v in ACCENTED.items() if k != v) + r")\b")
    changed = []
    for shot in plan.get("shots", []):
        if not isinstance(shot, dict) or not isinstance(shot.get("text"), str):
            continue
        text = bare.sub(lambda m: ACCENTED[m.group(1)], por_extenso(shot["text"]))
        if text != shot["text"]:
            shot["text"] = text
            changed.append(str(shot.get("id")))
        for event in shot.get("events", []) if isinstance(shot.get("events"), list) else []:
            if isinstance(event, dict) and isinstance(event.get("word"), str):
                # The same number agrees with the noun that follows it in the speech (duas mil rotações).
                word = event["word"]
                options = [por_extenso(word), por_extenso(word + " peças").rsplit(" peças", 1)[0]]
                said = next((o for o in options if o.lower() in text.lower()), options[0])
                event["word"] = bare.sub(lambda m: ACCENTED[m.group(1)], said)
    if changed:
        repairs.append("speak_numbers:" + ",".join(changed))


def technical_ids(descriptor):
    """Target ids that are not plain words and must never reach the narration."""
    return sorted((t["id"] for t in descriptor.get("targets", []) if not re.fullmatch(r"[a-zà-ú]+", str(t["id"]))),
                  key=len, reverse=True)


NUMBERS = ("um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez")


def speak_ids(text, ids, names=None):
    names = dict(names or {})
    # Numbered siblings stay distinct, in their own order: compressor0, compressor1 -> compressor um, compressor dois.
    groups = {}
    for part_id in ids:
        groups.setdefault(spoken(part_id), []).append(part_id)
    for base, members in groups.items():
        if 1 < len(members) <= len(NUMBERS):
            ranked = sorted(members, key=lambda m: [int(n) for n in re.findall(r"\d+", m)] or [0])
            for rank, part_id in enumerate(ranked):
                names.setdefault(part_id, base + " " + NUMBERS[rank])
    for part_id in ids:
        text = re.sub(r"\b" + re.escape(part_id) + r"\b", names.get(part_id) or spoken(part_id), text)
    return text


def chain_messages(context):
    from .library_didactic_clarity import for_model

    keep = ("editorial_asset_decision", "targets", "camera_target_capabilities", "construcao", "source_manual",
            "supported_animation")
    # Scene sizes go as size words: the model quoted a box height as "1,469 m de curso".
    context = for_model(context)
    return [{"role": "system", "content": CHAIN_SYSTEM + EXAMPLE},
            {"role": "user", "content": json.dumps({k: context[k] for k in keep if k in context}, ensure_ascii=False)}]


def parse_chain(content, descriptor, capabilities):
    """Return a coherent chain or None; the writer then works without it."""
    from .library_operations import normalize
    try:
        chain, _ = normalize(content)
    except Exception:
        return None
    if not isinstance(chain, dict) or not isinstance(chain.get("ciclos"), list):
        return None
    targets = {t["id"] for t in descriptor["targets"]}
    native = set(native_failures(descriptor))
    # A native machine (no library model) has no per-camera lists: every part gets a close shot, and the
    # whole-machine shots frame its first part (the base or body the native manual lists first).
    admitted = ({k: set(v) for k, v in capabilities.items()} if capabilities else
                {"conjunto": {descriptor["targets"][0]["id"]}, "detalhe": set(targets)})
    cycles, used = [], set()
    for c in chain["ciclos"]:
        if not isinstance(c, dict) or not isinstance(c.get("falha"), dict):
            continue
        part, f = c.get("peca"), dict(c["falha"])
        f["tipo"] = SYNONYMS.get(str(f.get("tipo", "")).lower(), str(f.get("tipo", "")).lower())
        if part not in targets or part in used or f["tipo"] not in FAILURES or f.get("alvo") not in targets:
            continue
        if f.get("nativa") not in native:
            f.pop("nativa", None)
        if f.get("origem") not in targets:
            f.pop("origem", None)
        grito = _grito(f.get("grito") or c.get("grito"))
        f = {k: f[k] for k in ("tipo", "alvo", "origem", "nativa") if k in f}
        if grito:
            f["grito"] = grito
        used.add(part)
        cycles.append({"problema": str(c.get("problema", ""))[:300], "peca": part,
                       "nome": str(c.get("nome") or part)[:24], "falha": f,
                       "conserto": str(c.get("conserto", ""))[:300], "fato": str(c.get("fato") or "")[:160],
                       "comparacao": str(c.get("comparacao") or "")[:140],
                       "comparacao_icone": icon_for(c.get("comparacao_icone"), c.get("comparacao"))})
    # A failing part must already be installed: not this cycle's part nor a later one.
    later = set()
    for c in reversed(cycles):
        later.add(c["peca"])
        if c["falha"]["alvo"] in later:
            c["falha"]["alvo"] = None
    cycles = [c for c in cycles if c["falha"]["alvo"]]
    if not 3 <= len(cycles) <= 6:
        return None
    # The planner writes about parts by id; the writer copies it, and the voice would read "compressor0".
    ids = technical_ids(descriptor)
    names = {c["peca"]: c["nome"] for c in cycles if c["nome"] != c["peca"]}
    for c in cycles:
        if c["nome"] == c["peca"]:
            c["nome"] = spoken(c["peca"])[:24]
        for key in ("problema", "conserto", "fato"):
            c[key] = speak_ids(c[key], ids, names)
    plain = {k: speak_ids(str(chain.get(k) or ""), ids, names)
             for k in ("gancho", "piada", "fecho", "maquina", "proposito", "pergunta", "jeito_antigo", "vitima",
                       "angulo", "virada")}
    use = chain.get("aplicacao")
    use = use.get("onde") if isinstance(use, dict) else use
    plain["aplicacao"] = speak_ids(" ".join(str(use or "").split()), ids, names) if isinstance(use, str) else ""
    return {"gancho": plain["gancho"][:300], "piada": plain["piada"][:200], "ciclos": cycles[:6],
            "maquina": plain["maquina"][:60], "proposito": plain["proposito"][:240],
            "pergunta": plain["pergunta"][:90], "jeito_antigo": plain["jeito_antigo"][:240],
            "vitima": plain["vitima"][:80], "angulo": plain["angulo"][:240], "virada": plain["virada"][:240],
            "fecho": plain["fecho"][:300], "aplicacao": plain["aplicacao"][:200],
            "admitted": {k: sorted(v) for k, v in admitted.items()},
            ILLUSTRATIONS: _illustrations(chain)}


def _card(value):
    """A card with the drawing the planner named or, failing that, the one its own label names."""
    if not isinstance(value, dict):
        return None
    raw = " ".join(str(value.get("texto") or "").split())
    # A label that names an object wins over a different drawing ("pão" under a plate); a state ("HORAS") does not.
    icon = _said(raw) or icon_for(value.get("icone"))
    if not icon:
        return None
    text = raw.upper()
    return {"icone": icon, "texto": text if len(text) <= 10 else ""}


def _illustrations(chain):
    """The 2D cards the planner picked from the fixed drawings; anything outside the lists is left out."""
    value = {}
    victim = icon_for(chain.get("vitima_icone"), chain.get("vitima") or chain.get("vitima_icone"))
    if victim:
        value["vitima"] = {"icone": victim, "texto": "",
                           "mancha": chain.get("mancha") if chain.get("mancha") in STAINS else "sujeira"}
    before, now = _card(chain.get("antes")), _card(chain.get("agora"))
    if before and now:
        value["antes"], value["agora"] = before, now
    use = chain.get("aplicacao") if isinstance(chain.get("aplicacao"), dict) else {}
    used_in = icon_for(use.get("icone"), use.get("onde") or use.get("icone")) if use else None
    if used_in:
        value["aplicacao"] = {"icone": used_in, "texto": ""}
    listed = chain.get("produtos") if isinstance(chain.get("produtos"), list) else []
    products = [p for p in map(_card, listed) if p][:2]
    if products:
        value["produtos"] = products
    return value


def _camera_for(part, admitted, sizes, largest, fallback):
    """Frame a part directly when it is admitted and big enough, else a whole that contains it."""
    small = sizes.get(part, 0) < 0.18 * largest
    if part in admitted.get("detalhe", ()) and not small:
        return {"camera": "detalhe", "target": part}
    if part in admitted.get("conjunto", ()):
        return {"camera": "conjunto", "target": part}
    return fallback


def skeleton(chain, context):
    """Shot ids, cameras and buildLoop derived from the chain; the writer fills the speech."""
    admitted = chain["admitted"]
    sizes = {t["id"]: max(t.get("size") or [0]) for t in context.get("targets", [])}
    largest = max(sizes.values() or [1])
    whole_ids = list(admitted.get("conjunto", ()))
    shells = [i for i in whole_ids if SHELL.search(i)]
    entering = {c["peca"] for c in chain["ciclos"]}
    # A casing with no cycle of its own closes the finished machine in the ending, with no invented failure.
    lid = (shells[0] if shells and not set(shells) & entering and any(i not in shells for i in whole_ids)
           else None)
    main = next((i for i in whole_ids if i not in entering and i != lid), whole_ids[0] if whole_ids else None)
    closing = context.get("closing_view") or {}
    close = ({"camera": closing["camera"], "target": closing["target"]}
             if closing.get("target") in admitted.get(closing.get("camera"), ()) else
             {"camera": "conjunto", "target": shells[0] if shells else main})
    if lid:
        close = {"camera": "conjunto", "target": lid}
    fallback = {"camera": "conjunto", "target": main}
    host = shells[0] if shells else main
    hook = chain.get("gancho")
    purpose = chain.get("proposito")
    intro = ("gancho: ligue ao dia a dia, apresente a máquina pelo nome"
             + (f" ({chain['maquina']})" if chain.get("maquina") else "")
             + " e diga para que ela serve" + (f" ({purpose})" if purpose else "")
             + (f" e por que não se faz do jeito antigo ({chain['jeito_antigo']})" if chain.get("jeito_antigo") else "")
             + (f"; mostre onde ela trabalha de verdade ({chain['aplicacao']})" if chain.get("aplicacao") else "")
             + ", antes de qualquer falha")
    if chain.get("angulo"):
        intro += f"; prometa a revelação do final sem entregá-la ({chain['angulo']})"
    victim = chain.get("vitima")
    shots = [{"id": "gancho", "camera": "ator", "target": host, "papel": intro + (": " + hook if hook else "")}]
    if len(chain["ciclos"]) == 3:
        shots.append({"id": "cena_resposta", **fallback, "papel": "resposta curta à pergunta"})
    loop = []
    for n, c in enumerate(chain["ciclos"], 1):
        falha = dict(c["falha"])
        if lid and falha["alvo"] == lid:
            falha["alvo"] = main
        if lid and falha.get("origem") == lid:
            falha.pop("origem")
        fail = _camera_for(falha["alvo"], admitted, sizes, largest, fallback)
        fix = _camera_for(c["peca"], admitted, sizes, largest, fallback)
        a, b = f"falha_{n}", f"conserto_{n}"
        hurt = f" Consequência em {victim}, mais forte que a anterior." if victim else ""
        shots.append({"id": a, **fail, "papel": "falha: " + c["problema"] + hurt})
        fact = f" Fato: {c['fato']}" if c.get("fato") else ""
        fact += f" Comparação: {c['comparacao']}" if c.get("comparacao") else ""
        shots.append({"id": b, **fix, "papel": f"conserto: {c['conserto']}{fact} Termine com 'Esse é o/Essa é a {c['nome']}'."})
        loop.append({"shot_id": a, "falha": falha})
        loop.append({"shot_id": b, "entra": {"alvo": c["peca"], "tipo": "encaixa", "nome": c["nome"]}})
    if chain.get("virada"):
        shots.append({"id": "virada", **fallback, "papel": "virada: abra com uma pergunta nova que o espectador "
                      "ainda não fez e responda nesta cena, terminando com uma pergunta curta que o fecho "
                      "responde: " + chain["virada"]})
    ending = "tudo funcionando junto; " + chain["fecho"]
    if chain.get("angulo"):
        ending = f"entregue com clareza a revelação prometida no gancho ({chain['angulo']}); " + ending
    if purpose:
        ending += f" Volte ao uso do dia a dia: {purpose}"
    if chain.get("aplicacao"):
        ending += f" Termine com a máquina pronta no uso real, uma coisa que se imagina: {chain['aplicacao']}"
    if lid:
        name = spoken(lid)[:24]
        loop.append({"shot_id": "fecho", "entra": {"alvo": lid, "tipo": "encaixa", "nome": name}})
        ending = (f"a peça {name} fecha a máquina pronta: diga numa frase para que ela serve (proteger as peças, "
                  "segurar, dar acabamento), sem inventar um problema para ela; depois, " + ending)
    shots.append({"id": "fecho", **close, "papel": ending})
    shots.append({"id": "cta", "camera": "cta", "target": host, "papel": "pergunta para os comentários e convite a seguir, com a palavra canal antes "
                  "do nome (Siga o canal ...)"})
    base = {"shots": shots, "buildLoop": loop, "piada": chain["piada"]}
    if chain.get("pergunta"):
        base["titulo"] = chain["pergunta"]
    if victim:
        base["vitima"] = victim
    if chain.get("aplicacao"):
        base["aplicacao"] = chain["aplicacao"]
    art = dict(chain.get(ILLUSTRATIONS) or {})
    compare = {f"conserto_{n}": {"icone": c["comparacao_icone"], "texto": ""}
               for n, c in enumerate(chain["ciclos"], 1) if c.get("comparacao_icone")}
    if compare:
        art["comparacoes"] = compare
    if art:
        base[ILLUSTRATIONS] = art
    return base


def save_skeleton(out, value):
    write_json(Path(out) / SKELETON, value)


def enforce_skeleton(plan, out, repairs):
    """If the writer kept the skeleton's shot ids, its cycles are authoritative.

    Extra shots the writer or the reviewer added (a closing return to a part) keep the skeleton for the
    others, as long as every skeleton shot is still there, in order."""
    path = Path(out) / SKELETON if out is not None else None
    if path is None or not path.is_file():
        return
    sk = json.loads(path.read_text())
    ids = [s.get("id") for s in plan.get("shots", [])]
    wanted = [s["id"] for s in sk["shots"]]
    if [i for i in ids if i in wanted] != wanted or len(set(ids)) != len(ids):
        repairs.append("build_skeleton_ids_changed")
        return
    extra = [str(i) for i in ids if i not in wanted]
    if extra:
        repairs.append("build_skeleton_extra_shots:" + ",".join(extra))
    frames = {s["id"]: s for s in sk["shots"]}
    for shot in plan["shots"]:
        frame = frames.get(shot.get("id"))
        if frame is None:
            continue
        if (shot.get("camera"), shot.get("target")) != (frame["camera"], frame["target"]):
            shot["camera"], shot["target"] = frame["camera"], frame["target"]
            repairs.append("build_skeleton_camera:" + shot["id"])
    plan[FIELD] = json.loads(json.dumps(sk["buildLoop"]))
    if sk.get(ILLUSTRATIONS):
        plan[ILLUSTRATIONS] = json.loads(json.dumps(sk[ILLUSTRATIONS]))


def xray_shots(plan, version=1):
    """Once the outer casing is in place the ending shows the whole product. X-ray v1 stops there (camera
    'fechado'); v2 marks those shots closed instead: nothing opens, but a covered target is still revealed."""
    cycles = plan.get(FIELD, [])
    order = {s["id"]: i for i, s in enumerate(plan["shots"])}
    shell = next((order[c["shot_id"]] for c in cycles if "entra" in c and SHELL.search(c["entra"]["alvo"])), None)
    last_machine = max((i for i, s in enumerate(plan["shots"]) if s["camera"] in ("detalhe", "conjunto")), default=None)
    start = shell if shell is not None else last_machine
    late = {i for i, s in enumerate(plan["shots"]) if start is not None and i >= start and s["camera"] in ("detalhe", "conjunto")}
    mark = {"camera": "fechado"} if version == 1 else {"closed": True}
    return [{**s, **mark} if i in late else s for i, s in enumerate(plan["shots"])]


def switched_on():
    if os.environ.get("AUTOSHORTS_BUILD_LOOP") == "1":
        return True
    from .library_runtime_policy import settings
    return settings().get("build_loop_v1") is True


def enabled(out):
    if out is None:
        return False
    marker = Path(out) / MARKER
    if not marker.exists():
        return False
    if json.loads(marker.read_text()) != {"version": VERSION}:
        raise ValueError("Invalid build loop checkpoint")
    return True


def prepare(out):
    """Opt in only before any writer checkpoint exists for this episode."""
    written = any(Path(out).glob("writer-*.json")) or (Path(out) / "plan-written.json").exists()
    if enabled(out):
        # The second rule set only touches the written script, so an episode that has not been
        # written yet can still take it.
        if not written and switched_on() and not (Path(out) / RULES_MARKER).exists():
            write_json(Path(out) / RULES_MARKER, {"version": 1})
        return True
    if not switched_on() or written:
        return False
    write_json(Path(out) / MARKER, {"version": VERSION})
    write_json(Path(out) / RULES_MARKER, {"version": 1})
    return True


def refused(error):
    """An OpenRouter refusal before any stream (429 from the free pool, or the quota).

    The chain planner is what keeps the free writer coherent, so a refusal sends the episode
    back to the queue like any other refused role, instead of writing without the plan."""
    from .library_rate_recovery import terminal_detail
    return terminal_detail(str(error)).startswith("autoshorts.ai_openrouter.RateLimited: ")


# Asking for a like halfway through breaks the story the viewer is following. Free writers do
# it anyway, so whole sentences that ask are taken out of every scene before the last two.
CALL = re.compile(
    r"\blike\b|\binscrev|\bativ\w* o sino|\b(sig[ae]|segue) (o canal|a gente)|"
    r"\bcompartilh\w* (esse|este) (v[ií]deo|epis[oó]dio)|\bcomente\b|\bcomenta a[ií]|"
    r"\bnos coment[aá]rios|^curtiu\b", re.I)


def scrub_ids(plan, descriptor, repairs):
    ids = technical_ids(descriptor)
    if not ids:
        return
    names = {c["entra"]["alvo"]: c["entra"]["nome"] for c in plan.get(FIELD, []) or []
             if isinstance(c, dict) and isinstance(c.get("entra"), dict) and c["entra"].get("nome")}
    for key in ("title", "cover"):
        if isinstance(plan.get(key), str):
            plan[key] = speak_ids(plan[key], ids, names)
    for shot in plan.get("shots", []) if isinstance(plan.get("shots"), list) else []:
        if not isinstance(shot, dict) or not isinstance(shot.get("text"), str):
            continue
        text = speak_ids(shot["text"], ids, names)
        if text == shot["text"]:
            continue
        shot["text"] = text
        if isinstance(shot.get("events"), list):
            shot["events"] = [e for e in shot["events"] if not isinstance(e, dict) or len(re.findall(
                r"\b" + re.escape(str(e.get("word", ""))) + r"\b", text, re.I)) == 1]
        repairs.append("speak_part_ids:" + str(shot.get("id")))


def scrub_calls(plan, repairs):
    shots = plan.get("shots") if isinstance(plan.get("shots"), list) else []
    for shot in shots[:-2]:
        text = shot.get("text") if isinstance(shot, dict) else None
        if not isinstance(text, str):
            continue
        sentences = re.split(r"(?<=[.!?…])\s+", text.strip())
        kept = [x for x in sentences if not CALL.search(x.strip())]
        if len(kept) == len(sentences) or len(" ".join(kept)) < 40:
            continue
        shot["text"] = " ".join(kept)
        # Highlights must still point at a word that is said exactly once.
        if isinstance(shot.get("events"), list):
            shot["events"] = [e for e in shot["events"] if not isinstance(e, dict) or len(re.findall(
                r"\b" + re.escape(str(e.get("word", ""))) + r"\b", shot["text"], re.I)) == 1]
        repairs.append("drop_early_call_to_action:" + str(shot.get("id")))


def _failures_on_installed_parts(kept, shots, order, descriptor, repairs):
    """A part still to come is only a ghost: it cannot shake, leak or heat up on screen.

    The failure moves to the shot's own subject or to the base, whichever is already in;
    with neither, the cycle loses its failure and the part simply enters."""
    base = _role(descriptor, BASE)
    for k in [k for k in kept if "falha" in k]:
        index = order[k["shot_id"]]
        later = {e["entra"]["alvo"] for e in kept if "entra" in e and order[e["shot_id"]] > index}
        if k["falha"]["alvo"] not in later:
            continue
        target = shots[index].get("target")
        for candidate in (target, base):
            if candidate and candidate not in later and candidate in {t["id"] for t in descriptor["targets"]}:
                k["falha"]["alvo"] = candidate
                k["falha"].pop("nativa", None)
                repairs.append("retarget_build_failure:" + k["shot_id"])
                break
        else:
            kept.remove(k)
            repairs.append("drop_build_cycle:ghost_failure:" + k["shot_id"])


def native_failures(descriptor):
    """Failure states the selected model declares in its own code, if any."""
    model = descriptor.get("expanded_model_id")
    catalog = BUNDLES.parent / "catalog.json"
    if not model or not catalog.is_file():
        return []
    data = json.loads(catalog.read_text())
    rows = data if model in data else next((v for v in data.values() if isinstance(v, dict) and model in v), {})
    digest = (rows.get(model) or {}).get("bundle_sha256")
    bundle = BUNDLES / f"{digest}.js"
    if not digest or not bundle.is_file():
        return []
    match = re.search(r"(?:const |let |var |,)falhas\s*=\s*(?:Object\.freeze\()?\[([^\]]*)\]",
                      bundle.read_text(encoding="utf-8", errors="ignore"))
    ids = re.findall(r"['\"]([a-z_]+)['\"]", match.group(1)) if match else []
    return [i for i in ids if i not in ("nenhuma", "normal")]


def base_plan(plan):
    if FIELD not in plan and ILLUSTRATIONS not in plan:
        return plan
    return {k: v for k, v in plan.items() if k not in (FIELD, ILLUSTRATIONS)}


SYNONYMS = {"vazamento": "vaza", "vazar": "vaza", "escorre": "vaza", "espirrar": "espirra", "respingo": "espirra",
            "tremer": "treme", "vibra": "treme", "tombar": "tomba", "cai": "tomba", "quebrar": "quebra",
            "apagar": "apaga", "desliga": "apaga", "esquentar": "esquenta", "superaquece": "esquenta",
            "congelar": "congela", "piscar": "pisca"}


def _grito(value):
    """The failure's on-screen exclamation (PINGA!, CONGELOU!, ROUBA O CALOR): up to three words, or nothing."""
    words = str(value or "").strip().upper().split()
    text = " ".join(words)
    return text if 1 <= len(words) <= 3 and len(text) <= 18 else None


FIXED_ACTIONS = ("default", "resultado", "demonstracao_a", "demonstracao_b")


def restore_cold_open(plan, descriptor, out, repairs):
    """A verified demonstration that opens the video owns the first shot's camera and target."""
    from .library_demonstration import read

    try:
        demo = read(out, descriptor)
    except Exception:  # a changed checkpoint is the validator's to report
        return
    shots = plan.get("shots") if isinstance(plan.get("shots"), list) else []
    if descriptor.get("expanded_model_id"):
        from .library_models_v1 import camera_targets

        try:
            admitted = camera_targets(descriptor, demo)
        except Exception:
            admitted = {}
        # A library model admits some parts only in a close or only in a wide shot: keep the part, swap the camera.
        other = {"detalhe": "conjunto", "conjunto": "detalhe"}
        for shot in shots:
            if not isinstance(shot, dict) or shot.get("camera") not in other:
                continue
            here, there = admitted.get(shot["camera"], ()), admitted.get(other[shot["camera"]], ())
            if shot.get("target") not in here and shot.get("target") in there:
                shot["camera"] = other[shot["camera"]]
                repairs.append(f"admitted_camera:{shot.get('id')}:{shot['camera']}")
    if not demo or not demo.get("cold_open") or not shots or not isinstance(shots[0], dict):
        return
    if (shots[0].get("camera"), shots[0].get("target")) != (demo["camera"], demo["target"]):
        shots[0]["camera"], shots[0]["target"] = demo["camera"], demo["target"]
        repairs.append("restore_cold_open:" + str(shots[0].get("id")))


def sanitize(plan, descriptor, repairs, out=None):
    """Keep only coherent cycles; a bad cycle never costs the whole episode."""
    if out is not None and (Path(out) / RULES_MARKER).exists():
        scrub_calls(plan, repairs)
        scrub_ids(plan, descriptor, repairs)
    if plan.pop(ILLUSTRATIONS, None) is not None:
        repairs.append("drop_written_illustrations")
    restore_cold_open(plan, descriptor, out, repairs)
    # Optional camera moves belong to the plan's expandedEffects list; written inside a shot they fail its contract.
    for shot in plan.get("shots", []):
        if isinstance(shot, dict) and shot.pop("direction", None) is not None:
            repairs.append("drop_shot_direction:" + str(shot.get("id")))
        # A misspelt fixed action ("demostracao_a") is the free model's typo, not a new capability.
        action = shot.get("action") if isinstance(shot, dict) else None
        if isinstance(action, str) and action not in FIXED_ACTIONS:
            close = difflib.get_close_matches(action, FIXED_ACTIONS, n=1, cutoff=0.88)
            if close:
                shot["action"] = close[0]
                repairs.append(f"fix_action_spelling:{shot.get('id')}:{action}")
    speak_numbers(plan, repairs)
    enforce_skeleton(plan, out, repairs)
    if out is not None and (Path(out) / "review-response.json").exists() and spoken_words(plan) > WORD_CAP:
        condense(plan, out, repairs)
    if out is not None and (Path(out) / "review-response.json").exists() and plan.get(ILLUSTRATIONS):
        illustrate(plan, out, repairs)
    if FIELD not in plan:
        return
    cycles = plan[FIELD] if isinstance(plan[FIELD], list) else []
    targets = {t["id"] for t in descriptor["targets"]}
    native = set(native_failures(descriptor))
    order = {s.get("id"): i for i, s in enumerate(plan.get("shots", []))}
    kept = []
    for item in cycles:
        if not isinstance(item, dict) or item.get("shot_id") not in order or any(k.get("shot_id") == item["shot_id"] for k in kept):
            repairs.append("drop_build_cycle:shot"); continue
        if isinstance(item.get("falha"), dict) and "entra" not in item:
            f = {k: v for k, v in item["falha"].items() if k in ("tipo", "alvo", "origem", "nativa", "forca")}
            if _grito(item["falha"].get("grito")):
                f["grito"] = _grito(item["falha"]["grito"])
            f["tipo"] = SYNONYMS.get(str(f.get("tipo", "")).lower(), str(f.get("tipo", "")).lower())
            if f.get("nativa") not in native:
                f.pop("nativa", None)
            if f.get("origem") not in targets:
                f.pop("origem", None)
            if not (isinstance(f.get("forca"), (int, float)) and 0 < f["forca"] <= 1):
                f.pop("forca", None)
            if f["tipo"] not in FAILURES or f.get("alvo") not in targets:
                repairs.append("drop_build_cycle:falha:" + item["shot_id"]); continue
            kept.append({"shot_id": item["shot_id"], "falha": f})
        elif isinstance(item.get("entra"), dict) and "falha" not in item:
            e = {k: v for k, v in item["entra"].items() if k in ("alvo", "tipo", "nome")}
            e["tipo"] = e.get("tipo") if e.get("tipo") in ENTRANCES else "encaixa"
            if not (isinstance(e.get("nome"), str) and 1 <= len(e["nome"]) <= 24):
                e.pop("nome", None)
            if e.get("alvo") not in targets:
                repairs.append("drop_build_cycle:entra:" + item["shot_id"]); continue
            kept.append({"shot_id": item["shot_id"], "entra": e})
        else:
            repairs.append("drop_build_cycle:shape:" + str(item.get("shot_id")))
    shots = plan.get("shots", [])
    changed = True
    while changed:  # each rule can expose the other; stop when both hold
        changed = False
        # A part framed by a regular shot before it enters would vanish on camera: drop its cycle.
        failing = {k["shot_id"] for k in kept if "falha" in k}
        for k in [k for k in kept if "entra" in k]:
            index = order[k["shot_id"]]
            if any(s.get("target") == k["entra"]["alvo"] and s.get("id") not in failing for s in shots[1:index]):
                kept.remove(k); repairs.append("drop_build_cycle:early_part:" + k["shot_id"]); changed = True
        # A failure must be fixed in the very next shot, or the rewind has nothing to restore.
        entering = {k["shot_id"] for k in kept if "entra" in k}
        for k in [k for k in kept if "falha" in k]:
            index = order[k["shot_id"]]
            following = shots[index + 1]["id"] if index + 1 < len(shots) else None
            if following not in entering:
                kept.remove(k); repairs.append("drop_build_cycle:unfixed:" + k["shot_id"]); changed = True
    kept.sort(key=lambda k: order[k["shot_id"]])
    if out is not None and (Path(out) / RULES_MARKER).exists():
        _failures_on_installed_parts(kept, shots, order, descriptor, repairs)
    if kept:
        plan[FIELD] = kept
    else:
        plan.pop(FIELD, None)
        repairs.append("drop_build_loop")


ILLUSTRATOR = "illustrator"
# Drawings for "before" and "now" that stand for time or effort without the speech naming them.
CONCEPTS = ("relogio", "cronometro", "ampulheta", "mao", "pessoa", "calendario")
ILLUSTRATOR_SYSTEM = (
    "Você é o ilustrador de um vídeo curto vertical. Embaixo da legenda aparecem pequenos cartões com desenhos "
    "que ajudam a entender a fala. Escolha os cartões SOMENTE entre os desenhos listados em desenhos_citados "
    "de cada cena: são coisas que a fala daquela cena cita. Um cartão só entra se deixar mais claro o que está "
    "sendo dito naquele momento; um cartão que não ajuda atrapalha, então, na dúvida, omita. Responda só JSON "
    "com os campos que tiverem desenho certo: \"vitima\": {\"icone\", \"mancha\"}, o objeto do dia a dia que "
    "sofre a cada falha, citado em pelo menos duas cenas falha_, e mancha é o que a falha deixa nele (uma das "
    "manchas); \"antes\" e \"agora\": {\"icone\", \"texto\" de até 10 letras}, o jeito antigo e o jeito da máquina, "
    "citados no gancho ou na primeira cena (" + ", ".join(CONCEPTS) + " também valem), os dois ou nenhum; "
    "\"comparacoes\": {\"id da cena conserto_N\": \"icone\"}, o objeto da comparação (como ...) daquela cena; "
    "\"produtos\": até 2 {\"icone\", \"texto\"}, o que a máquina entrega a quem assiste, citado no fecho ou na "
    "virada. Use os nomes exatamente como em desenhos_citados."
)


def named_in(text):
    """Every drawing a text names, in order of first mention."""
    words, first = _plain_words(text), {}
    for label, icon in LABELS:
        n = len(label)
        for start in range(len(words) - n + 1):
            if tuple(words[start:start + n]) == label:
                if icon not in first or start < first[icon]:
                    first[icon] = start
                break
    return sorted(first, key=lambda icon: (first[icon], icon))


COMPARING = ("como", "pense", "imagine", "feito", "igual", "parece", "lembra")


def _after_como(text):
    """The words of the comparison: after the last "como", "pense", "imagine", "feito", "igual", "parece", "lembra"."""
    words = str(text or "").split()
    starts = [i for i, w in enumerate(words) if _plain_words(w) and _plain_words(w)[0] in COMPARING]
    return " ".join(words[starts[-1] + 1:]) if starts else ""


def illustrator_messages(plan):
    scenes = [{"id": s.get("id"), "fala": s.get("text", ""), "desenhos_citados": named_in(s.get("text", ""))}
              for s in plan.get("shots", [])]
    return [{"role": "system", "content": ILLUSTRATOR_SYSTEM},
            {"role": "user", "content": json.dumps({"cenas": scenes, "manchas": list(STAINS)}, ensure_ascii=False)}]


def illustrated(plan, answer):
    """The illustrator's cards, keeping only drawings the speech of that very scene names."""
    cited = {s.get("id"): set(named_in(s.get("text", ""))) for s in plan.get("shots", [])}
    # A comparison card shows the object the comparison names, not the part explained before "como".
    compared = {s.get("id"): set(named_in(_after_como(s.get("text", "")))) for s in plan.get("shots", [])}
    ids = [s.get("id") for s in plan.get("shots", [])]
    pick = lambda value: value.get("icone") if isinstance(value, dict) else value
    label = lambda value: " ".join(str((value or {}).get("texto") or "").split()).upper() if isinstance(value, dict) else ""
    art = {}
    if not isinstance(answer, dict):
        return art
    victim = answer.get("vitima")
    failures = [i for i in ids if str(i).startswith("falha_")]
    if pick(victim) in ICONS and sum(pick(victim) in cited[i] for i in failures) >= 2:
        stain = victim.get("mancha") if isinstance(victim, dict) else None
        art["vitima"] = {"icone": pick(victim), "texto": "", "mancha": stain if stain in STAINS else "sujeira"}
    opening = set().union(*(cited[i] for i in ids[:2])) | set(CONCEPTS) if ids else set(CONCEPTS)
    before, now = answer.get("antes"), answer.get("agora")
    if pick(before) in opening and pick(now) in opening and pick(before) in ICONS and pick(now) in ICONS:
        art["antes"] = {"icone": pick(before), "texto": label(before) if len(label(before)) <= 10 else ""}
        art["agora"] = {"icone": pick(now), "texto": label(now) if len(label(now)) <= 10 else ""}
    compare = answer.get("comparacoes") if isinstance(answer.get("comparacoes"), dict) else {}
    kept = {shot: pick(value) for shot, value in compare.items()
            if str(shot).startswith("conserto_") and shot in compared and pick(value) in compared[shot]}
    if kept:
        art["comparacoes"] = {shot: {"icone": icon, "texto": ""} for shot, icon in kept.items()}
    ending = cited.get("fecho", set()) | cited.get("virada", set())
    listed = answer.get("produtos") if isinstance(answer.get("produtos"), list) else []
    products = []
    for value in listed:
        if pick(value) in ending and pick(value) in ICONS and pick(value) not in [p["icone"] for p in products]:
            products.append({"icone": pick(value), "texto": label(value) if len(label(value)) <= 10 else ""})
    if products:
        art["produtos"] = products[:2]
    return art


EDITOR = "condense"
WORD_CAP = 600  # the long format's ceiling (library_runtime_policy.LONG_LENGTH)
EDITOR_TARGET = 560  # aimed below the ceiling: the free model cuts less than it is asked to
EDITOR_PASSES = 3
EDITOR_SYSTEM = (
    "Você é o editor de um vídeo curto narrado. A fala passou do limite e o vídeo será recusado. Enxugue as "
    "cenas listadas até o total ficar abaixo do limite: tire repetições, adjetivos e frases que repetem "
    "o que a cena anterior já disse. Não mude o sentido, os nomes das peças, as comparações nem as perguntas. "
    "Em cada cena, as palavras de \"manter\" precisam continuar aparecendo exatamente uma vez e na mesma ordem. "
    "Cada cena tem um \"maximo\" de palavras: a fala nova não pode passar dele. Corte de verdade: tire frases "
    "inteiras que repetem a ideia, não só uma palavra aqui e ali. "
    "Cada fala continua uma frase completa com pelo menos 8 palavras. Responda só JSON no formato "
    "{\"id da cena\": \"fala nova\"}, com as cenas que você mudou."
)


def spoken_words(plan):
    return sum(len(str(s.get("text", "")).split()) for s in plan.get("shots", []) if isinstance(s, dict))


def editor_messages(plan):
    total = spoken_words(plan)
    ratio = EDITOR_TARGET / max(total, 1)
    scenes = [{"id": s.get("id"), "fala": s.get("text", ""), "palavras": len(str(s.get("text", "")).split()),
               "maximo": max(8, int(len(str(s.get("text", "")).split()) * ratio)),
               "manter": [e.get("word") for e in s.get("events", []) if isinstance(e, dict)]}
              for s in plan.get("shots", [])[1:-1]]
    return [{"role": "system", "content": EDITOR_SYSTEM},
            {"role": "user", "content": json.dumps({"total_de_palavras": total, "limite": WORD_CAP,
                                                    "cortar_cerca_de": max(total - EDITOR_TARGET, 1), "cenas": scenes},
                                                   ensure_ascii=False)}]


def _keeps_events(text, events):
    last = -1
    for event in events:
        hits = list(re.finditer(r"\b" + re.escape(str(event.get("word", ""))) + r"\b", text, re.I))
        if len(hits) != 1 or hits[0].start() <= last:
            return False
        last = hits[0].start()
    return True


def condensed(plan, answer):
    """The scenes the editor shortened, keeping only edits that stay valid; the hook and the CTA never change."""
    shots = plan.get("shots", [])
    middle = {s.get("id"): s for s in shots[1:-1] if isinstance(s, dict)}
    edits = {}
    if not isinstance(answer, dict):
        return edits
    for shot_id, text in answer.items():
        shot = middle.get(shot_id)
        if shot is None or not isinstance(text, str):
            continue
        text = " ".join(text.split())
        old = str(shot.get("text", ""))
        if (40 <= len(text) <= 500 and len(text.split()) < len(old.split())
                and _keeps_events(text, [e for e in shot.get("events", []) if isinstance(e, dict)])):
            edits[shot_id] = text
    return edits


def condense(plan, out, repairs):
    """Cut a too-long speech back under the long format's ceiling; on any failure leave the speech as it was."""
    from .library_operations import FREE_MODEL
    from .library_production import agent_checkpoint

    for n in range(1, EDITOR_PASSES + 1):
        if n > 1 and spoken_words(plan) <= WORD_CAP:
            return
        try:
            response = agent_checkpoint(out, EDITOR if n == 1 else f"{EDITOR}-{n}", editor_messages(plan), FREE_MODEL)
            text = response["content"].strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[1].rsplit("```", 1)[0]
            edits = condensed(plan, json.loads(text))
        except Exception:  # never cost the episode more than the length check already would
            repairs.append("condense_fallback")
            return
        for shot in plan.get("shots", []):
            if isinstance(shot, dict) and shot.get("id") in edits:
                shot["text"] = edits[shot["id"]]
        repairs.append(f"condense:{len(edits)}" if n == 1 else f"condense-{n}:{len(edits)}")


def illustrate(plan, out, repairs):
    """Let the illustrator pick the cards from the final speech; on any failure keep the planner's, checked."""
    from .library_operations import FREE_MODEL
    from .library_production import agent_checkpoint

    try:
        response = agent_checkpoint(out, ILLUSTRATOR, illustrator_messages(plan), FREE_MODEL)
        text = response["content"].strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[1].rsplit("```", 1)[0]
        art = illustrated(plan, json.loads(text))
    except Exception:  # the cards are a nicety: never cost the episode
        repairs.append("illustrator_fallback")
        return
    if art:
        plan[ILLUSTRATIONS] = art
    else:
        plan.pop(ILLUSTRATIONS, None)
    repairs.append("illustrator")


def validate_illustrations(plan):
    if ILLUSTRATIONS not in plan:
        return
    art, ids = plan[ILLUSTRATIONS], {s["id"] for s in plan["shots"]}

    def card(value, stain=False):
        keys = {"icone", "texto", "mancha"} if stain else {"icone", "texto"}
        if (not isinstance(value, dict) or set(value) - keys or value.get("icone") not in ICONS
                or not isinstance(value.get("texto", ""), str) or len(value.get("texto", "")) > 10
                or (stain and value.get("mancha") not in STAINS)):
            raise ValueError("Illustration card must use a known drawing")

    if not isinstance(art, dict) or set(art) - {"vitima", "antes", "agora", "produtos", "comparacoes", "aplicacao"}:
        raise ValueError("Illustrations have unknown fields")
    if "vitima" in art:
        card(art["vitima"], stain=True)
    for key in ("antes", "agora", "aplicacao"):
        if key in art:
            card(art[key])
    if not isinstance(art.get("produtos", []), list) or len(art.get("produtos", [])) > 2:
        raise ValueError("At most two products")
    for value in art.get("produtos", []):
        card(value)
    compare = art.get("comparacoes", {})
    if not isinstance(compare, dict) or set(compare) - ids:
        raise ValueError("Comparisons must name existing shots")
    for value in compare.values():
        card(value)


def validate(plan, descriptor):
    validate_illustrations(plan)
    if FIELD not in plan:
        return
    cycles = plan[FIELD]
    if not isinstance(cycles, list) or len(cycles) > 16:
        raise ValueError("buildLoop must be a list of shot entries")
    targets = {t["id"] for t in descriptor["targets"]}
    native = set(native_failures(descriptor))
    order = {s["id"]: i for i, s in enumerate(plan["shots"])}
    seen = set()
    for item in cycles:
        if not isinstance(item, dict) or item.get("shot_id") not in order or item["shot_id"] in seen:
            raise ValueError("buildLoop entry must name one existing shot")
        seen.add(item["shot_id"])
        keys = set(item) - {"shot_id"}
        if keys not in ({"falha"}, {"entra"}):
            raise ValueError("buildLoop entry needs exactly one of falha or entra")
        if "falha" in item:
            f = item["falha"]
            if not isinstance(f, dict) or f.get("tipo") not in FAILURES or f.get("alvo") not in targets:
                raise ValueError("buildLoop falha needs a known tipo and a visible alvo")
            if f.get("origem") is not None and f["origem"] not in targets:
                raise ValueError("buildLoop origem must be a model part")
            if f.get("nativa") is not None and f["nativa"] not in native:
                f.pop("nativa")
            if f.get("forca") is not None and not (isinstance(f["forca"], (int, float)) and 0 < f["forca"] <= 1):
                raise ValueError("buildLoop forca must be between 0 and 1")
            if f.get("grito") is not None and _grito(f["grito"]) != f["grito"]:
                f.pop("grito")
            if set(f) - {"tipo", "alvo", "origem", "nativa", "forca", "grito"}:
                raise ValueError("buildLoop falha has unknown fields")
        else:
            e = item["entra"]
            if not isinstance(e, dict) or e.get("alvo") not in targets or e.get("tipo", "encaixa") not in ENTRANCES:
                raise ValueError("buildLoop entra needs a model part and a known entrance")
            if e.get("nome") is not None and (not isinstance(e["nome"], str) or not 1 <= len(e["nome"]) <= 24):
                raise ValueError("buildLoop entra nome must be the spoken part name")
            if set(e) - {"alvo", "tipo", "nome"}:
                raise ValueError("buildLoop entra has unknown fields")
            index = order[item["shot_id"]]
            # Failure shots may frame the empty spot where the missing part belongs.
            failing = {i["shot_id"] for i in cycles if isinstance(i, dict) and "falha" in i}
            early = [s["id"] for s in plan["shots"][1:index]
                     if s.get("target") == e["alvo"] and s["id"] not in failing]
            if early:
                raise ValueError(f"Part {e['alvo']} is a camera target before it enters ({early[0]})")


def context(descriptor):
    value = {"falhas_nativas": native_failures(descriptor), "tipos_de_falha": list(FAILURES),
             "tipos_de_entrada": list(ENTRANCES)}
    hard = hard_words()
    if hard:
        value["palavras_que_a_voz_erra"] = hard
    return value


def hard_words():
    """Words the narrator really mispronounced in earlier episodes (see speech_hard_words)."""
    from .library_operations import MACHINE
    from .speech_hard_words import learn

    try:
        return learn(Path(MACHINE) / "videos")
    except Exception:  # a hint for the writer: never cost the episode
        return []


def _role(descriptor, pattern):
    ids = [t["id"] for t in descriptor["targets"]]
    return next((i for i in ids if pattern.search(i)), None)


def _base(descriptor):
    """The part the machine stands on. Without one named like a base, the largest target: the burst and the
    leak measure it, and a null base broke the scene (and the review) of every such episode."""
    named = _role(descriptor, BASE)
    if named:
        return named

    def extent(target):
        box = target.get("bounds") or {}
        lo, hi = box.get("min"), box.get("max")
        return max((b - a for a, b in zip(lo, hi)), default=0) if lo and hi else 0

    targets = [t for t in descriptor["targets"] if t.get("id")]
    return max(targets, key=extent)["id"] if targets else None


CLOSE_BACKDROP = {"intensidade": 1, "desfoque": 0.8}


def apply(scene, plan, descriptor, backdrop=None):
    """Attach the runtime and the looping model clock; returns the scene."""
    by_shot = {item["shot_id"]: item for item in plan.get(FIELD, [])}
    config = {
        "shots": [{"id": s["id"], "camera": s.get("camera"), "target": s.get("target"),
                   "entra": by_shot.get(s["id"], {}).get("entra"),
                   "falha": by_shot.get(s["id"], {}).get("falha")} for s in plan["shots"]],
        "base": _base(descriptor),
        "liquid": _role(descriptor, LIQUID),
        **TUNING,
    }
    from .library_operations import MACHINE
    from .library_sfx_m2 import scene_config
    sounds = scene_config(MACHINE)
    if sounds:
        config["sfx"] = sounds
    scene = scene.replace(ADAPTER, CLOCK)
    runtime = (ASSETS / "library-build-loop-v1.js").read_text().replace(
        "__LIBRARY_BUILD_LOOP__", json.dumps(config, ensure_ascii=True, separators=(",", ":")))
    scene = scene + "\n;\n" + runtime + "\n;\n" + (ASSETS / "library-captions-v1.js").read_text()
    if plan.get(ILLUSTRATIONS):
        art = plan[ILLUSTRATIONS]
        cards = [art.get("vitima"), art.get("antes"), art.get("agora"), art.get("aplicacao"), *art.get("produtos", []),
                 *art.get("comparacoes", {}).values()]
        used = sorted({c["icone"] for c in cards if c})
        stain = (art.get("vitima") or {}).get("mancha")
        pack = lambda value: json.dumps(value, ensure_ascii=True, separators=(",", ":"))
        if art.get("vitima"):
            # The victim card shows only while the speech talks about it: the failures and the ending that name it.
            named = [s["id"] for s in plan["shots"] if (str(s["id"]).startswith("falha_") or s["id"] == "fecho")
                     and art["vitima"]["icone"] in named_in(s.get("text", ""))]
            # ...and the card pops up when the voice says the word (its spoken forms, accents stripped).
            firsts = {label[0] for label, icon in LABELS if icon == art["vitima"]["icone"]}
            spoken_forms = sorted({_bare(w) for s in plan["shots"] if s["id"] in named
                                   for w in str(s.get("text", "")).split()
                                   if _plain_words(w) and _plain_words(w)[0] in firsts} - {""})
            art = {**art, "vitima": {**art["vitima"], "cenas": named, "palavras": spoken_forms}}
        if art.get("aplicacao"):
            # Where the machine works for real: in the hook and the ending, when the voice names it.
            named = [s["id"] for s in plan["shots"] if s["id"] in ("gancho", "fecho")
                     and art["aplicacao"]["icone"] in named_in(s.get("text", ""))]
            firsts = {label[0] for label, icon in LABELS if icon == art["aplicacao"]["icone"]}
            spoken_forms = sorted({_bare(w) for s in plan["shots"] if s["id"] in named
                                   for w in str(s.get("text", "")).split()
                                   if _plain_words(w) and _plain_words(w)[0] in firsts} - {""})
            art = {**art, "aplicacao": {**art["aplicacao"], "cenas": named, "palavras": spoken_forms}}
        scene += "\n;\n" + (ASSETS / "library-illustrations-v1.js").read_text().replace(
            "__LIBRARY_ILLUSTRATIONS__", pack(art)).replace(
            "__LIBRARY_ICON_ART__", pack({k: ICON_ART["icons"][k] for k in used})).replace(
            "__LIBRARY_STAIN_ART__", pack({stain: ICON_ART["stains"][stain]} if stain in ICON_ART["stains"] else {}))
    staging = {"parts": [item["entra"]["alvo"] for item in plan.get(FIELD, []) if item.get("entra")],
               "rewind": TUNING["rewind"], **STAGING}
    scene += "\n;\n" + (ASSETS / "library-staging-v1.js").read_text().replace(
        "__LIBRARY_STAGING__", json.dumps(staging, ensure_ascii=True, separators=(",", ":")))
    # Close shots: the scenery behind the part goes soft and light in its own colour, so the part stands out.
    backdrop = {**(backdrop or CLOSE_BACKDROP), "shots": [{"id": s["id"], "camera": s.get("camera"), "target": s.get("target")}
                                            for s in plan["shots"]]}
    scene += "\n;\n" + (ASSETS / "library-close-backdrop-v1.js").read_text().replace(
        "__LIBRARY_CLOSE_BACKDROP__", json.dumps(backdrop, ensure_ascii=True, allow_nan=False, separators=(",", ":")), 1)
    return scene


def game_events(script, plan):
    """Mark the Máquina's freeze (falha) and rewind (conserta) on the narration phrases."""
    by_shot = {item["shot_id"]: item for item in plan.get(FIELD, [])}
    pending = False
    for phrase, shot in zip(script["frases"], plan["shots"], strict=True):
        item = by_shot.get(shot["id"], {})
        if "falha" in item:
            phrase["jogo"] = "falha"
            pending = True
        elif "entra" in item and pending:
            phrase["jogo"] = "conserta"
            pending = False
    return script

"""Narrative contract for new originals; existing episodes remain compatible."""

import math

STRUCTURES = (
    "problema_solucao_resultado",
    "resultado_processo",
    "comparacao_explicacao",
    "entrada_transformacao_saida",
    "comportamento_investigacao",
    "necessidade_beneficio_compromisso",
)

GUIDANCE = """
CONTRATO EDITORIAL V2 — novas autorias; manter o schema externo AutoShorts.
Em script_json inclua narrativa:{version:2,estrutura:"um dos seis valores da direção",
gancho:"acontecimento concreto",perguntaCentral:"pergunta respondida pelo vídeo",
respostaSimples:"princípio entendido por um leigo",descoberta:"relação causal",
desfecho:"resultado que responde ao começo",papelPersonagem:"função natural do guia",
pendenciasTecnicas:[]}.
pendenciasTecnicas contém SOMENTE confirmações essenciais sem as quais não é seguro
produzir. Ressalvas e simplificações normais vão nas notas, não nessa lista.
Em cada frase: funcaoNarrativa (gancho|observacao|descoberta|explicacao|consequencia|
conclusao; aliases legados problema/tentativa/comparacao/desfecho também aceitos),
mudancaVisual descritiva, inclusive 'Sem mudança: observar ...' quando apropriado.
Primeira: gancho; última: conclusao ou desfecho, com resposta concreta antes da CTA.
Prefira guia no começo; não há mínimo obrigatório de aparições nem porcentagem
obrigatória de objetos móveis. Só marque personagemObrigatorio:true quando o guia
precisa de fato estar visível, com acaoPersonagem concreta. Nos demais blocos pode
estar fora do enquadramento. Se houver movimento físico relevante, declarar
objetoMovel como ID real ou lista não vazia de IDs em CENA.objetosNarrativos,
sem personagem, cópia ou dummy. Cada peça declarada é conferida individualmente.
A revisão mede essas declarações: não marcar objeto estático como móvel nem dizer
que um ator está presente se ele não aparece. Pausa de observação usa hold:true,
intenção manter/continuar e razão concreta em cameraEditing.plans ou na frase.
Expor atores reais em CENA.atoresNarrativos e apoios físicos. A presença no mundo
continua contínua; não apagar o personagem numa aproximação para deixá-lo fora do
quadro. Sem mãos/IK, lip-sync ou ações que os assets não suportam.
Ficha PLANO N [id_exato] em scene_plan vincula a Fala exata ao JSON e cena.js.
Campos legados camera/acao/mostra continuam obrigatórios; acao:'observar' é válido
numa observação, sem inventar gesto. Programar estados por tempo absoluto.
"""


def moving_targets(value):
    """One real mechanism ID or a nonempty list; never silently drop targets."""
    if value is None or value == "":
        return []
    targets = [value] if isinstance(value, str) else value
    if (
        not isinstance(targets, list)
        or not targets
        or any(
            not isinstance(t, str) or not t.strip() or t == "personagem"
            for t in targets
        )
        or len(set(targets)) != len(targets)
    ):
        raise ValueError("Moving object must identify real mechanism pieces")
    return targets


def _guided(script, story):
    for key in (
        "gancho",
        "perguntaCentral",
        "respostaSimples",
        "descoberta",
        "desfecho",
        "papelPersonagem",
    ):
        if not isinstance(story.get(key), str) or len(story[key].strip()) < 10:
            raise ValueError(f"Narrative V2 missing concrete {key}")
    if story.get("estrutura") not in STRUCTURES:
        raise ValueError("Narrative V2 requires a supported editorial structure")
    pending = story.get("pendenciasTecnicas", [])
    if not isinstance(pending, list) or any(not isinstance(p, str) for p in pending):
        raise ValueError("Invalid essential technical confirmations")
    if pending:
        raise ValueError(
            "Essential technical confirmation pending; do not invent facts"
        )
    phrases = script.get("frases", [])
    if not phrases:
        raise ValueError("Narrative has no phrases")
    roles = {
        "gancho",
        "observacao",
        "descoberta",
        "explicacao",
        "consequencia",
        "conclusao",
        "problema",
        "tentativa",
        "comparacao",
        "desfecho",
    }
    for phrase in phrases:
        if phrase.get("funcaoNarrativa") not in roles:
            raise ValueError("Scene missing narrative role")
        change = phrase.get("mudancaVisual")
        if not isinstance(change, str) or len(change.strip()) < 10:
            raise ValueError("Scene missing visual demonstration or observation")
        if phrase.get("personagemObrigatorio") is True:
            action = phrase.get("acaoPersonagem")
            if not isinstance(action, str) or len(action.strip()) < 10:
                raise ValueError("Character scene missing concrete action")
        target = phrase.get("objetoMovel")
        moving_targets(target)
    if phrases[0].get("funcaoNarrativa") != "gancho" or phrases[-1].get(
        "funcaoNarrativa"
    ) not in {"conclusao", "desfecho"}:
        raise ValueError("Narrative must start with hook and end with payoff")
    if not {p["funcaoNarrativa"] for p in phrases} & {"descoberta", "explicacao"}:
        raise ValueError("Narrative V2 needs an explanation or discovery")


def validate_story(script, *, required=False):
    story = script.get("narrativa")
    if story is None and not required:
        return
    if isinstance(story, dict) and story.get("version") == 2:
        return _guided(script, story)
    if not isinstance(story, dict) or story.get("version") != 1:
        raise ValueError("New original requires narrativa version 1 or 2")
    for key in ("gancho", "problema", "descoberta", "desfecho"):
        if not isinstance(story.get(key), str) or len(story[key].strip()) < 10:
            raise ValueError(f"Narrative missing concrete {key}")
    phrases = script.get("frases", [])
    if not phrases:
        raise ValueError("Narrative has no phrases")
    roles = {
        "gancho",
        "problema",
        "tentativa",
        "consequencia",
        "descoberta",
        "comparacao",
        "desfecho",
    }
    actors = 0
    moving = 0
    for phrase in phrases:
        if phrase.get("funcaoNarrativa") not in roles:
            raise ValueError("Scene missing narrative role")
        change = phrase.get("mudancaVisual")
        if not isinstance(change, str) or len(change.strip()) < 10:
            raise ValueError("Scene missing observable visual change")
        if phrase.get("personagemObrigatorio") is True:
            action = phrase.get("acaoPersonagem")
            if not isinstance(action, str) or len(action.strip()) < 10:
                raise ValueError("Character scene missing concrete action")
            actors += 1
        target = phrase.get("objetoMovel")
        if target:
            moving_targets(target)
            moving += 1
    if (
        phrases[0].get("funcaoNarrativa") != "gancho"
        or phrases[-1].get("funcaoNarrativa") != "desfecho"
    ):
        raise ValueError("Narrative must start with hook and end with payoff")
    if actors < 3 or any(
        p.get("personagemObrigatorio") is not True for p in (phrases[0], phrases[-1])
    ):
        raise ValueError("Character required in hook, action and payoff")
    actual_roles = {p["funcaoNarrativa"] for p in phrases}
    if "descoberta" not in actual_roles or not actual_roles & {
        "tentativa",
        "consequencia",
    }:
        raise ValueError("Narrative needs causal attempt and discovery")
    if moving < math.ceil(len(phrases) / 2):
        raise ValueError("At least half of scenes need meaningful object movement")

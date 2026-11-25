"""Concrete-first authoring and measured duration targets, without model calls."""

import re
import unicodedata

GUIDANCE = """
DIDÁTICA CONCRETA V3 (todos os canais): uma ideia central, para um leigo.
Comece com algo observável e familiar. Mostre o que acontece, explique POR QUE
isso acontece em palavras comuns, conecte ao mecanismo e SÓ ENTÃO nomeie o termo.
Exemplo de progressão, não texto para copiar: apertar as pontas de uma régua fina
-> ela dobra para o lado -> o pequeno desvio faz a força dobrá-la ainda mais
-> um pilar pode se comportar assim -> esse comportamento se chama flambagem.
Não trocar explicação por 'rigidez à flexão', 'esbeltez', 'seção' etc. Cada termo
indispensável precisa de significado concreto NA FALA antes ou junto de seu nome.
Na fala, preferir nomes comuns explicados (uma pequena placa que empurra a peça)
a termos raros dispensáveis. Não acumular vocabulário técnico em uma só frase.
Corte conceitos secundários. Não infantilizar nem usar analogia fisicamente falsa;
Simplificações didáticas são bem-vindas quando preservam a explicação causal.
Não anunciar toda simplificação; explicar limites apenas quando ocultá-los
puder causar compreensão errada do mecanismo ou do resultado.
uma demonstração direta da própria máquina também é uma âncora concreta válida.
Gancho: situação/pergunta específica com consequência visível; depois observação,
causa, aplicação e conclusão breve respondendo ao começo. Mostrar a utilidade da
peça: o que muda com/sem ela, apenas quando tecnicamente correto. Rewind opcional,
claramente ilustrativo, com voz avançando e estados determinísticos.
QUATRO PRIORIDADES DE ATENÇÃO (sem prometer viralização):
1. Abrir imediatamente com surpresa/pergunta concreta e resultado visível,
sem apresentação genérica 'hoje vamos aprender'. A imagem entrega a promessa.
2. Pequena investigação: pergunta -> observação -> descoberta -> explicação.
Entregar respostas progressivas, sem reter artificialmente tudo para o final.
3. Contraste explicativo quando fisicamente válido: com/sem a peça ou condição A/B,
alterando uma variável e mostrando a consequência. Não forçar falha nem inventar
comportamento para toda máquina. Se contraste não ajudar, demonstrar causa direta.
4. Conclusão curta e memorável responde à abertura, sem conceito novo; em seguida
vem SEMPRE o convite padronizado 'Gostou do conteúdo e quer saber mais sobre
[tema amplo do canal]? Segue a gente!' e o cartão. Não trocar por CTA abreviada.
O produtor acrescenta e sincroniza o convite; não duplicá-lo na fala autorada.
Não aumentar a complexidade visual apenas para reter; manter clareza e movimento
com propósito. Manter alvos60–90s simples /90–120s complexos, incluindo convite.
Inclua script_json.didatica:{version:1,complexidade:'simples'|'complexa',
ideiaCentral:'uma única resposta',ancoraConcreta:'trecho literal da fala inicial',
ponteParaMecanismo:'trecho literal conectando demonstração e mecanismo',
justificativaComplexidade:'etapas causais/pré-requisitos que precisam de tempo',
termosEssenciais:[{termo:'nome técnico',
explicacaoNaFala:'trecho literal que o explica'}]}.
Liste apenas nomes técnicos efetivamente ditos; explicar sem citar o jargão é válido.
As citações devem existir na narração; a âncora vem nos dois primeiros blocos.
Simples: alvo 60–90s total com CTA; ~115–170 palavras antes da CTA.
Complexa: alvo 90–120s total com CTA; ~170–235 palavras antes da CTA.
Mais tempo serve para mostrar e entender a MESMA ideia, não acumular assuntos.
Não esticar vídeo simples, acelerar voz para encaixar nem adicionar jargão para
justificar complexo. A duração real é medida após TTS e registrada no QA.
CÂMERA shot-anchors-v1: frases da mesma demonstração compartilham exatamente o
mesmo cameraEditing.plans[id].shot. Planejar poucos grupos com objetivo claro.
Uma trajetória lenta e de sentido único por grupo; manter personagem e mecanismo
seguros em todo o trajeto. Não reiniciar de/ate a cada frase, oscilar, fazer zoom
in/out automático nem alternar lados sem necessidade. Trocar grupo quando o foco
didático realmente muda; corte só com justificativa estratégica suportada.
"""


def _normal(text):
    text = unicodedata.normalize("NFKD", text.casefold())
    return re.sub(
        r"[^a-z0-9]+", " ", "".join(c for c in text if not unicodedata.combining(c))
    ).strip()


def reconcile_annotations(script):
    """Remove unused glossary labels only when their explanation is spoken verbatim.

    Narration and captions are immutable here; missing explanations remain errors.
    """
    data = script.get("didatica")
    if not isinstance(data, dict) or not isinstance(data.get("termosEssenciais"), list):
        return script
    speech = _normal(" ".join(p["texto"] for p in script.get("frases", [])))
    kept, removed = [], []
    for item in data["termosEssenciais"]:
        if isinstance(item, dict):
            term = _normal(str(item.get("termo", "")))
            explanation = _normal(str(item.get("explicacaoNaFala", "")))
            if (
                term
                and term not in speech
                and len(explanation.split()) >= 4
                and explanation in speech
            ):
                removed.append(
                    {"termo": item["termo"], "reason": "unspoken_glossary_label"}
                )
                continue
        kept.append(item)
    if removed:
        data["termosEssenciais"] = kept
        data["annotationCorrections"] = data.get("annotationCorrections", []) + removed
    return script


def policy(script):
    data = script.get("didatica")
    if data is None:
        return None  # Existing and in-flight scripts keep their contract.
    if not isinstance(data, dict) or data.get("version") != 1:
        raise ValueError("Invalid concrete didactic contract")
    kind = data.get("complexidade")
    if kind not in {"simples", "complexa"}:
        raise ValueError("Didactic complexity must be simples or complexa")
    phrases = script.get("frases", [])
    speech = _normal(" ".join(p["texto"] for p in phrases))
    opening = _normal(" ".join(p["texto"] for p in phrases[:2]))
    for key in (
        "ideiaCentral",
        "ancoraConcreta",
        "ponteParaMecanismo",
        "justificativaComplexidade",
    ):
        if not isinstance(data.get(key), str) or len(data[key].strip()) < 12:
            raise ValueError(f"Missing concrete didactic {key}")
    for key, haystack in (("ancoraConcreta", opening), ("ponteParaMecanismo", speech)):
        if _normal(data[key]) not in haystack:
            raise ValueError(f"Didactic {key} must actually appear in narration")
    terms = data.get("termosEssenciais")
    if not isinstance(terms, list):
        raise ValueError("Didactic essential terms must be a list")
    for item in terms:
        if (
            not isinstance(item, dict)
            or not isinstance(item.get("termo"), str)
            or not isinstance(item.get("explicacaoNaFala"), str)
        ):
            raise ValueError("Invalid essential term explanation")
        term, explanation = _normal(item["termo"]), _normal(item["explicacaoNaFala"])
        if (
            not term
            or len(explanation.split()) < 4
            or term not in speech
            or explanation not in speech
        ):
            raise ValueError(
                "Essential term and concrete explanation must occur in speech"
            )
        if speech.index(explanation) > speech.index(term) + len(term) + 120:
            raise ValueError(
                "Explain essential terms before or alongside their first use"
            )
    return dict(
        version=1,
        complexity=kind,
        target_seconds=[60, 90] if kind == "simples" else [90, 120],
        rationale=data["justificativaComplexidade"],
    )


def duration_observation(script, seconds):
    target = policy(script)
    if target is None:
        return None
    low, high = target["target_seconds"]
    return {
        **target,
        "actual_seconds": seconds,
        "within_target": low <= seconds <= high,
        "warning": None
        if low <= seconds <= high
        else "Duração fora do alvo editorial; revisar escopo sem acelerar a voz.",
    }

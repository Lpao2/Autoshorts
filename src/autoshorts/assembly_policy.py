"""Guided construction for new originals; existing episodes stay compatible."""

from __future__ import annotations

import math
import re
import unicodedata
from pathlib import Path

VERSION = "guided-assembly-v1"
ASSET = Path(__file__).with_name("assets") / "assembly-director.js"
NAME = "autoshorts-assembly-director-v1.js"
GUIDANCE = """
PADRÃO APROVADO H — MONTAGEM GUIADA v1, obrigatório nas NOVAS autorias 3D.
OBJETIVO familiar -> necessidade real -> peça, NOME E FUNÇÃO simples -> instalação
na palavra narrada -> funcionamento parcial -> próxima necessidade -> recompensa.
Pode antecipar o produto no gancho; o sistema principal começa incompleto.
Não explicar uma máquina já pronta. Introduzir poucas peças relevantes, não catálogo.
Máquinas e circuitos usam construction, nunca causal_layers para manter a máquina
pronta e montar só um disco/insumo. Componentes devem cobrir TODAS as malhas da raiz
system_object_id, incluindo base/estrutura e mecanismo, não só peças que operam.
Registrar a raiz completa em CENA.objetosNarrativos; o runtime rejeita malhas prontas
fora das montagens declaradas. Cenário fica fora dessa raiz.
Para sistemas NATURAIS/fluidos, usar causal_layers/reconstituição declarada;
não fingir construção industrial nem inventar problema ou função da peça.

Em script_json, incluir montagemGuiada:{version:1,mode:'construction'|'causal_layers',
subject:'machine'|'circuit'|'natural_system',
system_object_id:'raiz REAL do mecanismo completo, sem cenário',
foundation_ids:['base'],mechanism_ids:['motor'],
goal:'objetivo familiar',reward:'resultado que responde ao começo',components:[
{id:'componente',object_id:'ID real em CENA.objetosNarrativos',
need:'necessidade concreta',name:'nome dito na fala',function:'função dita na fala',
cue:{plan:'id da frase',word:'palavra exata',occurrence:0},duration:0.9,
offset:[0,0.6,0],dependencies:[]}],
narrativeBeat:{kind:'humor'|'contrast_rewind',plans:['id de frase'],
reason:'por que melhora a compreensão',...} (campo OPCIONAL, omitir se não agregar)}.
Cada name e function é um trecho literal da fala da cue.plan (pode linguagem comum).
Ex.: name:'parafuso gigante',function:'empurra e mistura a massa'. Não copiar exemplos.
Peças simples podem entrar juntas em um grupo; dependências devem estar instaladas
antes de iniciar outra. Criar objetos na pose FINAL e registrar IDs reais no montar.
Não vincular raiz de cenário/personagem nem grupos ancestrais uns dos outros.
A extensão K.montagemGuiadaV1 aplica presença e deslocamento automaticamente no
render. O autor não deve duplicar essa animação nem sobrescrever posições/visible.
CENA.objetosNarrativos deve estar completo antes do primeiro quadro; opcionalmente
CENA.montagemGuidada=K.montagemGuiadaV1.mount() ao final de montar.
Para máquinas/circuitos, declarar causalChecks com PELO MENOS UMA operação
fisicamente importante que seja comprovada em quadros reais (não só no JSON):
causalChecks:[{id:'giro_eixo',object_id:'eixo_real_em_objetosNarrativos',
observable:'rotation',requires:['motor']}].
Observable aceita rotation, position, scale ou material_color. Registrar o objeto
observável em CENA.objetosNarrativos (mesmo quando for filho de outro componente).
Ele precisa estar presente depois da instalação de sua estrutura e ANTES de a
última dependência funcional ficar pronta, para permitir uma prova negativa real.
O QA compara transformações/cores em vários instantes absolutos ANTES e DEPOIS
de a última dependência estar pronta: movimento precoce ou efeito nunca mostrado
bloqueiam. Não inventar um movimento/objeto só para satisfazer a regra. Para
sistemas sem observável representável, declarar inviabilidade e revisar o tema;
não preencher causalChecks fictícios. Esse teste verifica somente causalidade
observável declarada, não toda a correção física ou qualidade da explicação.

Para operação parcial: const a=K.montagemGuiadaV1.mount(); a.ready('id',t) confirma
encaixe concluído; a.elapsed('id',t) dá tempo absoluto desde o encaixe. Animar
filhos/rotações/fluxos a partir disso, nunca girar antes de instalar motor/conexão.
Câmera com envelope fixo incluindo pose final+offset da peça; mostrar o ENCAIXE,
sem seguir bounds oscilantes das mãos. Preservar câmera contínua e luz atuais.

DAR PERSONALIDADE sem perder explicação: uma ironia/trocadilho curto e esperto,
até levemente malicioso se adequado ao público do canal; não forçar em toda fala.
Ou mostrar consequência REAL da peça ausente e voltar para instalar a solução.
Se kind:'humor', declarar text:'trecho literal da piada', em uma das plans.
Se mostrar uma tentativa sem a peça, usar contrast_rewind mesmo havendo piada.
O contraste pode também conter humor; a piada não substitui a volta e a solução.
Se kind:'contrast_rewind', declarar missing_component:'id',trial_plan:'id',
rewind_event_id:'id do rewindDirector'; a tentativa é ANTES de instalar a peça.
Contraste mostrado -> rewind SINALIZADO -> peça instalada -> resultado corrigido.
Preferir esse recurso uma vez quando a peça ausente tiver consequência observável
que ajude o público a entender a necessidade. O problema não precisa ser grave.
A tentativa e a correção devem ser animadas; não bastam textos ou ícones.
Se não houver consequência real ou o rewind prejudicar a clareza, não forçar.
O caso do produto comprido sem cortador é uma consequência útil; nunca apenas
mencionar o defeito e pular direto para máquina pronta. Contraste prometido exige
rewindDirector real e branch preservando soluções anteriores; não só texto/ícone.
Máximo 1..2 retornos com finalidade diferente; narração/legendas seguem adiante.
Rewind e humor não são cotas para repetir bordões. Variar situações reais por tema.
Fechar com resultado satisfatório e CTA sobre o tema do CANAL já aplicado pelo
produtor. Não alterar voz, velocidade, cenários, política de publicação ou duração.
"""


def _normal(value):
    return " ".join(
        re.findall(
            r"\w+",
            "".join(
                c
                for c in unicodedata.normalize("NFD", value.casefold())
                if not unicodedata.combining(c)
            ),
        )
    )


def validate(script, *, required=False):
    spec = script.get("montagemGuiada")
    if spec is None and not required:
        return None
    if not isinstance(spec, dict) or spec.get("version") != 1:
        raise ValueError("New 3D authoring requires montagemGuiada version 1")
    if spec.get("mode") not in {"construction", "causal_layers"}:
        raise ValueError("Unknown guided construction mode")
    for key in ("goal", "reward"):
        if not isinstance(spec.get(key), str) or len(spec[key].strip()) < 10:
            raise ValueError("Assembly missing concrete " + key)
    subject = spec.get("subject")
    if required or subject is not None:
        if subject not in {"machine", "circuit", "natural_system"}:
            raise ValueError("Assembly must classify its actual subject")
        if spec["mode"] == "causal_layers" and subject != "natural_system":
            raise ValueError("Machines/circuits must be constructed, not causal_layers")
        if subject != "natural_system":
            system = spec.get("system_object_id")
            if not isinstance(system, str) or not system.strip():
                raise ValueError("Construction must cover the complete mechanism root")
            if (
                not isinstance(spec.get("foundation_ids"), list)
                or not spec["foundation_ids"]
            ):
                raise ValueError("Construction needs its actual foundation/frame")
    phrases = {p["plano"]: p for p in script["frases"]}
    order = {p: i for i, p in enumerate(phrases)}
    components = spec.get("components")
    if not isinstance(components, list) or not 1 <= len(components) <= 12:
        raise ValueError("Assembly requires 1..12 meaningful components")
    ids, objects = set(), set()
    by_id = {}
    for c in components:
        if (
            not isinstance(c, dict)
            or not isinstance(c.get("id"), str)
            or not c["id"]
            or c["id"] in ids
        ):
            raise ValueError("Duplicate/invalid assembly component")
        obj = c.get("object_id")
        if not isinstance(obj, str) or not obj or obj == "personagem" or obj in objects:
            raise ValueError("Assembly needs distinct real mechanism objects")
        cue = c.get("cue", {})
        plan = cue.get("plan")
        if plan not in phrases or plan == script["frases"][-1]["plano"]:
            raise ValueError("Install components before the conclusion/CTA")
        spoken = _normal(phrases[plan]["texto"])
        for key in ("need", "name", "function"):
            if not isinstance(c.get(key), str) or len(c[key].strip()) < 3:
                raise ValueError("Assembly needs name, need and function")
        for key in ("name", "function"):
            if _normal(c[key]) not in spoken:
                raise ValueError("Component name/function must be spoken in its scene")
        word = cue.get("word")
        tokens = [
            "".join(c for c in _normal(w) if c.isalnum())
            for w in phrases[plan]["texto"].split()
        ]
        marker = (
            "".join(c for c in _normal(word) if c.isalnum())
            if isinstance(word, str)
            else ""
        )
        if not isinstance(word, str) or not _normal(word) or marker not in tokens:
            raise ValueError("Assembly marker must be an exact spoken word")
        occurrence = cue.get("occurrence", 0)
        if (
            type(occurrence) is not int
            or occurrence < 0
            or tokens.count(marker) <= occurrence
        ):
            raise ValueError("Missing assembly marker occurrence")
        duration, offset = c.get("duration"), c.get("offset")
        if (
            type(duration) not in (int, float)
            or not math.isfinite(duration)
            or not 0 < duration <= 3
        ):
            raise ValueError("Invalid installation duration")
        if (
            not isinstance(offset, list)
            or len(offset) != 3
            or any(type(v) not in (int, float) or not math.isfinite(v) for v in offset)
        ):
            raise ValueError("Assembly requires finite local offset")
        dependencies = c.get("dependencies")
        if (
            not isinstance(dependencies, list)
            or any(not isinstance(d, str) for d in dependencies)
            or len(set(dependencies)) != len(dependencies)
            or any(d not in ids for d in dependencies)
        ):
            raise ValueError("Assembly dependencies must be earlier components")
        ids.add(c["id"])
        objects.add(obj)
        by_id[c["id"]] = c
    if subject in {"machine", "circuit"}:
        foundation = spec["foundation_ids"]
        mechanism = spec.get("mechanism_ids")
        if any(part not in ids for part in foundation):
            raise ValueError("Foundation must be a real installed component")
        if (
            not isinstance(mechanism, list)
            or not mechanism
            or any(part not in ids or part in foundation for part in mechanism)
        ):
            raise ValueError(
                "Construct the frame AND a distinct mechanism, not a ready machine"
            )
    # Causal evidence is required for new machine/circuit authoring, while
    # existing legacy scripts remain loadable (required=False).
    checks = spec.get("causalChecks")
    if subject in {"machine", "circuit"} and required and not checks:
        raise ValueError("New construction requires causalChecks with real observations")
    if checks is not None:
        if not isinstance(checks, list) or not 1 <= len(checks) <= 8:
            raise ValueError("Invalid causalChecks list")
        seen_checks = set()
        for check in checks:
            if not isinstance(check, dict) or not isinstance(check.get("id"), str) or not check["id"] or check["id"] in seen_checks:
                raise ValueError("Invalid causal check id")
            seen_checks.add(check["id"])
            if not isinstance(check.get("object_id"), str) or not check["object_id"]:
                raise ValueError("Invalid causal observable object")
            if check.get("observable") not in {"rotation", "position", "scale", "material_color"}:
                raise ValueError("Invalid causal observable type")
            needs = check.get("requires")
            if not isinstance(needs, list) or not needs or len(set(needs)) != len(needs) or any(not isinstance(x, str) or x not in ids for x in needs):
                raise ValueError("Invalid causal dependency references")
            if "pre_tolerance" in check or "post_min_delta" in check:
                raise ValueError("Custom causal tolerances require separate calibration")
    if "narrativeBeat" not in spec:
        return spec  # Humor e rewind são escolhas editoriais, não cotas.
    beat = spec["narrativeBeat"]
    if not isinstance(beat, dict) or beat.get("kind") not in {
        "humor",
        "contrast_rewind",
    }:
        raise ValueError("Assembly requires a purposeful narrative beat")
    plans = beat.get("plans")
    if (
        not isinstance(plans, list)
        or not plans
        or any(p not in phrases for p in plans)
        or not isinstance(beat.get("reason"), str)
        or len(beat["reason"].strip()) < 10
    ):
        raise ValueError("Narrative beat must name real plans and a reason")
    if beat["kind"] == "humor":
        text = beat.get("text")
        if (
            not isinstance(text, str)
            or len(text.strip()) < 5
            or not any(_normal(text) in _normal(phrases[p]["texto"]) for p in plans)
        ):
            raise ValueError("Declared humor must actually be in the narration")
    else:
        component = by_id.get(beat.get("missing_component"))
        trial = beat.get("trial_plan")
        event = next(
            (
                e
                for e in (script.get("rewindDirector") or {}).get("events", [])
                if e.get("id") == beat.get("rewind_event_id")
            ),
            None,
        )
        if (
            not component
            or trial not in plans
            or not event
            or event.get("type") != "causal_branch"
            or event.get("at", {}).get("plano") not in order
            or not order[trial]
            <= order[event["at"]["plano"]]
            <= order[component["cue"]["plan"]]
        ):
            raise ValueError("Contrast needs a real causal rewind before its solution")
    return spec


def install(machine):
    target = machine / "canal/pecas" / NAME
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists() or target.read_bytes() != ASSET.read_bytes():
        temp = target.with_suffix(".part")
        temp.write_bytes(ASSET.read_bytes())
        temp.replace(target)
    return target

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
import json
import os
import re
from pathlib import Path

from .library_archive import write_json

VERSION = 1
MARKER = "build-loop-v1.json"
FIELD = "buildLoop"
ASSETS = Path(__file__).with_name("assets")
BUNDLES = ASSETS / "expanded-models-v1" / "bundles"
FAILURES = ("vaza", "espirra", "treme", "tomba", "quebra", "apaga", "esquenta", "congela", "pisca")
ENTRANCES = ("encaixa", "cai", "desliza", "sobe", "cresce", "surge", "gira")
TUNING = {"tailMargin": 8, "loopStart": 20, "failDelay": 0.5, "titleHold": 1.7}
ADAPTER = "update(t){model.atualizar(t);}"
CLOCK = ("update(t){const c=window.AutoShortsModelClockV1;"
         "model.atualizar(c?c.time(t):t,c?c.controls():undefined);}")
BASE = re.compile(r"carcaca|carcaça|base|corpo|gabinete|chassi|estrutura", re.I)
LIQUID = re.compile(r"liquido|líquido|agua|água|fluido|oleo|óleo|suco|leite", re.I)

WRITING = (
    " FORMATO VOCÊ MONTA (prevalece sobre a estrutura anterior): conte como se o espectador "
    "estivesse construindo a máquina e errando. Gancho em segunda pessoa com uma consequência "
    "absurda e concreta do problema. Depois, de 4 a 6 ciclos, cada um em duas cenas seguidas: "
    "(1) \"Mas…\": falta uma peça e algo dá errado na tela; (2) \"Então você coloca…\": a peça "
    "entra e a fala termina em \"Esse é o <nome>\" ou \"Essa é a <nome>\". Invente uma consequência "
    "engraçada própria do tema que volte a cada falha. Escreva como quem conta uma história, com "
    "frases que correm e ligam causa e consequência (\"o motor gira, mas a fruta continua lá, "
    "olhando pra você\"), nunca frases telegráficas de três palavras em sequência. Câmera: na cena "
    "de falha, mostre a peça que falha; na cena de conserto, mostre a peça que entra, ou um conjunto "
    "admitido que a contenha; nunca use como câmera uma peça que ainda não entrou, fora da própria "
    "cena de falha dela. Declare os ciclos em buildLoop: na cena de "
    "falha, {\"shot_id\", \"falha\": {\"tipo\", \"alvo\", \"origem\"?, \"nativa\"?}}; tipo é um de "
    + ", ".join(FAILURES) + "; alvo é a peça visível que sofre a falha e precisa aparecer na câmera "
    "da cena; origem é a peça ausente de onde o líquido escapa (vaza, espirra); nativa é uma das "
    "falhas_nativas do modelo quando ela descreve exatamente o problema. Na cena de conserto, "
    "{\"shot_id\", \"entra\": {\"alvo\", \"tipo\", \"nome\"}}; alvo é a peça que entra, tipo é um de "
    + ", ".join(ENTRANCES) + " e nome é como a fala chama a peça. A peça que entra não pode ser "
    "alvo de câmera nem aparecer na fala como já presente antes do conserto. Feche com tudo "
    "funcionando junto, um \"é por isso que…\" ligado ao dia a dia e uma pergunta para os comentários."
)
REVIEW = (
    " VOCÊ MONTA: confira se cada falha acontece numa peça que a câmera da cena mostra, se o "
    "conserto vem na cena seguinte e termina com o nome da peça, e se buildLoop aponta as cenas certas."
)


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
    if enabled(out):
        return True
    if not switched_on():
        return False
    if any(Path(out).glob("writer-*.json")) or (Path(out) / "plan-written.json").exists():
        return False
    write_json(Path(out) / MARKER, {"version": VERSION})
    return True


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
    return {k: v for k, v in plan.items() if k != FIELD} if FIELD in plan else plan


SYNONYMS = {"vazamento": "vaza", "vazar": "vaza", "escorre": "vaza", "espirrar": "espirra", "respingo": "espirra",
            "tremer": "treme", "vibra": "treme", "tombar": "tomba", "cai": "tomba", "quebrar": "quebra",
            "apagar": "apaga", "desliga": "apaga", "esquentar": "esquenta", "superaquece": "esquenta",
            "congelar": "congela", "piscar": "pisca"}


def sanitize(plan, descriptor, repairs):
    """Keep only coherent cycles; a bad cycle never costs the whole episode."""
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
    if kept:
        plan[FIELD] = kept
    else:
        plan.pop(FIELD, None)
        repairs.append("drop_build_loop")


def validate(plan, descriptor):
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
            if set(f) - {"tipo", "alvo", "origem", "nativa", "forca"}:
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
    return {"falhas_nativas": native_failures(descriptor), "tipos_de_falha": list(FAILURES),
            "tipos_de_entrada": list(ENTRANCES)}


def _role(descriptor, pattern):
    ids = [t["id"] for t in descriptor["targets"]]
    return next((i for i in ids if pattern.search(i)), None)


def apply(scene, plan, descriptor):
    """Attach the runtime and the looping model clock; returns the scene."""
    by_shot = {item["shot_id"]: item for item in plan.get(FIELD, [])}
    config = {
        "shots": [{"id": s["id"], "entra": by_shot.get(s["id"], {}).get("entra"),
                   "falha": by_shot.get(s["id"], {}).get("falha")} for s in plan["shots"]],
        "base": _role(descriptor, BASE),
        "liquid": _role(descriptor, LIQUID),
        **TUNING,
    }
    scene = scene.replace(ADAPTER, CLOCK)
    runtime = (ASSETS / "library-build-loop-v1.js").read_text().replace(
        "__LIBRARY_BUILD_LOOP__", json.dumps(config, ensure_ascii=True, separators=(",", ":")))
    return scene + "\n;\n" + runtime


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

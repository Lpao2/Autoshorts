"""Bounded interfaces from the installed, runtime-tested asset registry."""

import hashlib
import json
import unicodedata
from pathlib import Path

REGISTRY = Path.home() / ".config/autoshorts/visual-assets.json"


def available(machine, registry=REGISTRY):
    if not registry.is_file():
        return []
    data = json.loads(registry.read_text())
    if data.get("schema_version") != 1:
        raise ValueError("Unsupported visual asset registry")
    result = []
    for row in data["records"]:
        if row["status"] != "RUNTIME_PASS" or not row.get("runtime_installed"):
            continue
        files = row.get("runtime_files", [])
        if not files:
            continue
        valid = True
        for item in files:
            p = Path(item["path"])
            if (
                p.parent != machine / "canal/pecas"
                or not p.is_file()
                or hashlib.sha256(p.read_bytes()).hexdigest() != item["sha256"]
            ):
                valid = False
                break
        for item in row.get("contract_files", []):
            p = Path(item["path"])
            if (
                not p.is_file()
                or hashlib.sha256(p.read_bytes()).hexdigest() != item["sha256"]
            ):
                valid = False
                break
        if valid:
            result.append(row)
    return result


ACTOR_CHANNELS = {
    "engenharia-em-3d": 16,
    "lente-aberta": 21,
    "voo-por-dentro": 23,
    "campo-em-camadas": 25,
    "colheita-3d": 25,
    "casa-em-corte": 18,
    "estrutura-viva": 19,
    "canos-e-fluxos": 18,
    "cidade-por-dentro": 18,
    "do-fundo-da-terra": 26,
    "biomecanica-em-foco": 30,
    "prato-limpo": 29,
    "cronosfera": 32,
    "fabrica-aberta": 24,
    "fabrica-em-movimento": 24,
    "motor-aberto": 20,
    "energia-em-giro": 16,
    "grana-clara": 14,
    "eureca-rapida": 13,
}
ACTION_KEYS = {
    1: ("transportar", "pegar"),
    2: ("empurrar", "puxar"),
    3: ("botao", "seletor"),
    4: ("alavanca",),
    5: ("manivela",),
    6: ("trilho", "desliza"),
    7: ("conector",),
    8: ("encaixe",),
    9: ("dobradica", "porta", "tampa"),
    10: ("rosca", "parafuso"),
    11: ("instrumento",),
    12: ("recipiente",),
    13: ("lente", "anteparo", "optica", "foco"),
    14: ("esteira",),
    15: ("retirar",),
    16: ("engren", "pinhao", "coroa"),
    17: ("polia", "correia"),
    18: ("corrente de transmissao",),
    19: ("biela", "pistao", "virabrequim"),
    20: ("came", "seguidor"),
    21: ("porca", "fuso"),
    22: ("cremalheira",),
    23: ("valvula", "mola"),
    24: ("rotor", "bomba"),
    25: ("transportadora",),
    26: ("robotico",),
    27: ("trem de pouso",),
    28: ("musculo", "tendao"),
    29: ("marcha", "pedalada"),
    30: ("propulsao animal",),
    31: ("sem componente",),
    32: ("bloqueado", "obstruido"),
    33: ("ajuste", "regular"),
    34: ("antes e depois",),
    35: ("energia",),
    36: ("deformacao", "carga"),
    37: ("desgaste", "folga"),
    38: ("sensor", "atuador"),
    39: ("formacao de imagem",),
    40: ("falha", "recuperacao"),
    41: ("explodida",),
    42: ("interno", "por dentro"),
    43: ("carcaca",),
    44: ("detalhe",),
    45: ("percurso", "fluxo"),
    46: ("comparacao",),
    47: ("isolamento",),
    48: ("congelar",),
    49: ("escala",),
    50: ("retorno",),
}


def choose(machine, topic, profile=None, registry=REGISTRY):
    rows = available(machine, registry)
    actors = [r for r in rows if r.get("category") == "personagens"]
    style_file = (
        Path(__file__).resolve().parents[2] / "config/production/visual-style.json"
    )
    style = (
        json.loads(style_file.read_text()).get("characters", "legacy")
        if style_file.exists()
        else "legacy"
    )
    animal_style = (
        json.loads(style_file.read_text()).get("animals", style)
        if style_file.exists()
        else style
    )
    # Keep both generations registered for immutable old snapshots and rollback.
    preferred = {}
    for actor in actors:
        index = actor.get("item_index")
        desired = animal_style if index is not None and index >= 33 else style
        if index not in preferred or actor.get("variant", "legacy") == desired:
            preferred[index] = actor
    actors = list(preferred.values())
    normalized = (
        unicodedata.normalize("NFKD", topic).encode("ascii", "ignore").decode().lower()
    )
    name = (
        unicodedata.normalize("NFKD", (profile or {}).get("name", ""))
        .encode("ascii", "ignore")
        .decode()
        .lower()
    )
    import re

    channel = re.sub(r"[^a-z0-9]+", "-", name).strip("-")
    index = ACTOR_CHANNELS.get(channel, 20)
    if any(
        k in normalized for k in ["transistor", "resistor", "capacitor", "eletronica"]
    ):
        index = 17
    elif "astronom" in normalized or "telescopio" in normalized:
        index = 22
    protagonist = next(
        (r for r in actors if r.get("item_index") == index),
        next((r for r in actors if r.get("item_index", 99) < 33), None),
    )
    animal_keys = {
        33: "cachorro",
        35: "gato",
        37: "cavalo",
        38: "vaca",
        39: "porco",
        40: "ovelha",
        41: "cabra",
        42: "coelho",
        43: "camundongo",
        44: "esquilo",
        45: "raposa",
        46: "lobo",
        47: "pardal",
        48: "coruja",
        49: "tilapia",
        50: "tartaruga",
        51: "aguia",
        52: "urso",
        53: "leao",
        54: "tigre",
        55: "elefante",
        56: "girafa",
        57: "macaco",
        58: "jacare",
    }
    requested_variant = (
        34
        if "cachorro pequeno" in normalized
        else 36
        if "gato" in normalized and "pelo longo" in normalized
        else None
    )
    extras = [
        r
        for r in actors
        if (
            r.get("item_index") == requested_variant
            if requested_variant
            else re.search(
                r"\b" + animal_keys.get(r.get("item_index"), "NEVER-MATCH") + r"s?\b",
                normalized,
            )
        )
    ][:1]
    actions = [
        r
        for r in rows
        if r.get("lot_id") == "L02"
        and not r.get("hand_adapter_required")
        and any(k in normalized for k in ACTION_KEYS.get(r.get("item_index"), ()))
    ][:2]

    def thin(r):
        return {
            k: r[k]
            for k in [
                "assignment_id",
                "namespace",
                "manuals",
                "runtime_files",
                "contract_files",
                "hand_adapter_required",
                "item_index",
                "camera_adapter_required",
            ]
            if k in r
        }

    return {
        "actors": [thin(r) for r in ([protagonist] if protagonist else []) + extras],
        "actions": [thin(r) for r in actions],
    }


def guidance(machine, topic, registry=REGISTRY, profile=None, selected=None):
    selected = (
        selected if selected is not None else choose(machine, topic, profile, registry)
    )
    if not selected["actors"] and not selected["actions"]:
        return ""
    text = """
PERSONAGENS/AÇÕES DA BIBLIOTECA LOCAL, VALIDADOS NO WEBGL REAL.
Aprovação técnica não substitui revisão estética do episódio. Use os contratos
selecionados, não invente capacidades. Os arquivos já são carregados pelo motor.
Registre controladores reais em CENA.atoresNarrativos e objetos em K.nomear/mostra.
O primeiro ator é o apresentador compatível; animal adicional só se participar da
história, com seu próprio rig/ações, nunca gestos humanos improvisados.
Atuação deve seguir as palavras do roteiro, não repetir o ciclo pronto da demo.
Os humanos têm gestos/olhar, NÃO IK geral de contato nem marcha.
Manipulações que exigem definirMaoMundo permanecem fora da seleção automática
até haver adaptador compatível; não fingir que apontar é segurar/tocar um objeto.
A ação selecionada também deve usar os objetos/pivôs reais do mecanismo; não
instanciar outra bancada ou fixture de demonstração sobre o cenário escolhido.
"""
    for group in ["actors", "actions"]:
        for row in selected[group]:
            text += "\n" + group + " " + row["namespace"] + "\n"
            for name in row["manuals"]:
                text += Path(name).read_text() + "\n"
            if row.get("camera_adapter_required"):
                text += """\nADAPTAÇÃO OBRIGATÓRIA À CÂMERA DO MOTOR:
Use K.cameraIsoladaV1.create(camera => factory(camera)). A factory deve calibrar
a câmera auxiliar conforme o manual e retornar o controlador do namespace
selecionado, criado com ancoras.camera=camera. factory é seu callback local.
Na cena chame isolada.apply(tc). Não entregue K.camera global ao controlador,
pois o kit reseta FOV e a continuidade interpola o enquadramento após a cena.
A câmera auxiliar mantém o contrato privado entre chamadas. Registre objetos
reais; não use confirmar=true sem validar os percursos e apoios no episódio.
"""
    if len(text.encode()) > 48000:
        raise ValueError("Selected character/action contracts exceed 48KB")
    return text

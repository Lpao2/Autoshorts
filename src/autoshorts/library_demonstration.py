"""Trusted demonstration choices for staged library models."""
import json
import re
import subprocess
from pathlib import Path

from .library_archive import write_json
from .library_models_v1 import MACHINE, ROOT, catalog, digest, load_checked, row_for, sha

MARKER = "demonstration-v1.json"
ASSETS = Path(__file__).with_name("assets")
BEFORE, AFTER = "demonstracao_a", "demonstracao_b"
RESULT = "resultado"

# Sound, fraction of the action's travel, gain, and optional clip duration.
ASSEMBLY_SOUNDS = {
    "montagem_miolo": [("metal", .30, .58)],
    "montagem_pinos": [("metal", .55, .62), ("trava", 1, .87)],
    "montagem_chave": [("metal", .32, .60), ("clique", 1, .72)],
    "montagem_giro": [("clique", .78, .83)],
    "montagem_disco": [("metal", .18, .52)],
    "montagem_pastilhas": [("metal", 1, .69)],
    "montagem_pinca": [("trava", 1, .79)],
    "montagem_frenagem": [("range", .08, .51, .75)],
}

# Full model IDs keep each recipe tied to the admitted source bytes. Inputs
# supplied by the director never become constructor options or controls.
RECIPES = {
    "mp-m02125-optica-v1.js@5375e757147230ccd8c01b60f72460fb7f451f45109a4b83eb31ae2022f23f56": {
        "prisma_espectro": {
            "question": "Por que a luz branca vira arco-íris num prisma?",
            "change": "O prisma triangular desvia as cores em ângulos diferentes. Os raios desenhados são um esquema.",
            "factory": {"tipo": "prisma"},
            "states": [{"espectro": True, "mostrarVirtuais": False,
                        "incidenciaGraus": 35, "dispersao": 0.012}],
            "target": "raios", "camera": "detalhe", "check": "spectrum",
        },
        "lente_convergente": {
            "question": "Como uma lente faz os raios de luz se encontrarem?",
            "change": "A lente convergente desvia os raios até eles se cruzarem. A demonstração não separa cores.",
            "factory": {"tipo": "lente_convergente"},
            "states": [{"mostrarVirtuais": False}],
            "target": "raios", "camera": "detalhe", "check": "convergence",
        },
    },
    "mp-m02-solar-v1.js@bcaad60d1a109f25f1c405b6293caa87ee9fe262f04369e181b87439dd8d44ae": {
        "painel_com_sombra": {
            "question": "Por que um painel solar gera menos energia na sombra?",
            "change": "Uma sombra esquemática escurece o módulo, e a potência simulada cai. "
                      "A maquete não mostra uma faixa de células ou o percurso da corrente pelo bypass.",
            "factory": {"tipo": "painel"},
            "states": [{"sombra": 0}, {"sombra": 0.65}],
            "target": "celulas0_0", "camera": "detalhe", "check": "shading",
        },
    },
    "mp-m02113-bicicletas-v1.js@5e8af8a4357e86ac4e721d1aaf38bf772b48f54dfcf8b6473ab78dca1aadfe1d": {
        "bicicleta_duas_marchas": {
            "question": "Por que uma pedalada rende mais em algumas marchas?",
            "change": "Com a mesma coroa e cadência, trocar o tamanho do pinhão traseiro muda "
                      "quantas voltas a roda traseira dá por pedalada. Compare a transmissão traseira.",
            "factory": {"tipo": "bicicleta"},
            "states": [{"coroa": 42, "pinhao": 32, "cadencia": 60, "destaque": "roda_traseira"},
                       {"coroa": 42, "pinhao": 15, "cadencia": 60, "destaque": "roda_traseira"}],
            "target": "quadro", "camera": "conjunto", "check": "gears",
            "restart_clock": True,
        },
    },
    "mp-m02103-ar-condicionado-v1.js@c312d97e7b6690d457a7773c395b6bfb8f434f641531c707d5ce81481073d8e6": {
        "trajeto_do_calor": {
            "question": "Pra onde vai o calor do quarto?",
            "change": "O split retira calor do ar que recircula no quarto. O fluido percorre um circuito fechado "
                      "até a unidade externa, que libera calor no ar de fora.",
            "factory": {"tipo": "split"},
            "states": [{}],
            "target": "ar_interno", "camera": "detalhe", "check": "split_heat_flow",
            "beats": [
                {
                    "target": "ar_interno", "camera": "detalhe",
                    "proof": "As setas perto da unidade de dentro mostram o ar do quarto entrando e voltando "
                             "mais fresco depois de passar pela serpentina fria. O mesmo ar volta ao quarto.",
                },
                {
                    "target": "carcaca_interna", "camera": "conjunto",
                    "proof": "Os pontos nos tubos entre as duas unidades representam o fluido que absorveu calor "
                             "do ar. A câmera abre para acompanhar o circuito e mostrar que o ar do quarto "
                             "não atravessa os tubos.",
                },
                {
                    "target": "ar_externo", "camera": "detalhe",
                    "proof": "As setas à frente da unidade de fora mostram o ventilador soprando o ar que recebe "
                             "o calor liberado pela serpentina externa. O fluido segue no circuito.",
                },
            ],
        },
    },
    "mp-m02096-fechaduras-v1.js@7b47b7dc5dba2ac92c75da5909afa0de37b95e0f24a3798a5133601cd52a64e7": {
        "cilindro_em_etapas": {
            "question": "Como um cilindro vira uma fechadura?",
            "change": "Montagem conceitual em corte. Pinos atravessam a junção e travam o "
                      "miolo. A chave fictícia eleva os pinos, alinha as divisões e libera o giro.",
            "factory": {"tipo": "cilindro"},
            "target": "miolo", "camera": "detalhe", "check": "key_cylinder",
            "initial_parts": ["carcaca", "miolo", "came"],
            "initial_controls": {"insercao": 1, "giro": 0, "transparencia": 0.42},
            "states": [
                {"insercao": 1, "giro": 0.28, "transparencia": 0.42},
                {"insercao": 0, "giro": 0.55},
                {"insercao": 1, "giro": 0},
                {"insercao": 1, "giro": 0.55},
            ],
            "steps": [
                {
                    "id": "montagem_miolo", "target": "miolo", "camera": "detalhe",
                    "animate": "giro",
                    "proof": "Dentro da carcaça, o cilindro interno pode girar livremente antes dos pinos.",
                },
                {
                    "id": "montagem_pinos", "target": "pinos", "camera": "detalhe",
                    "add": ["pinos", "contrapinos", "molas", "linha"],
                    "slide": ["pinos", "contrapinos", "molas"],
                    "proof": "Encaixe os pinos. Eles cruzam a divisão entre o miolo e a carcaça. O miolo fica travado.",
                },
                {
                    "id": "montagem_chave", "target": "chave", "camera": "detalhe",
                    "add": ["chave"], "animate": "insercao",
                    "proof": "A chave entra e eleva os pinos, alinhando suas divisões com a junção do cilindro.",
                },
                {
                    "id": "montagem_giro", "target": "miolo", "camera": "detalhe",
                    "animate": "giro",
                    "proof": "Com as divisões alinhadas, a chave gira o miolo. Essa é a recompensa da montagem.",
                },
            ],
        },
    },
    "mp-m02-freios-v1.js@b14d0a440b0dec0ce75aa54bc29f40976b5a93c29a9c547de8e588fd1ceb765c": {
        "freio_a_disco_em_etapas": {
            "question": "Como duas pastilhas param a roda do carro?",
            "change": "O disco gira livre no eixo. Duas pastilhas entram, uma de cada lado. "
                      "A pinça sustenta os pistões que apertam as pastilhas contra o disco. "
                      "No teste, o aperto produz atrito e o disco vai perdendo velocidade até parar.",
            "factory": {"tipo": "disco"},
            "target": "disco", "camera": "detalhe", "check": "disc_brake_assembly",
            "assembly_version": 2,
            "initial_parts": ["rotor", "disco", "eixo", "suporte", "marcaRotor", "marcadores"],
            "initial_controls": {"estado": "livre", "rpm": 0, "fase": 0,
                                 "vista": "corte", "marcadores": True},
            "states": [
                {"estado": "livre", "rpm": 0, "fase": 2.75, "vista": "corte", "marcadores": True},
                {"estado": "livre", "rpm": 0, "fase": 5.50, "vista": "corte", "marcadores": True},
                {"estado": "livre", "rpm": 0, "fase": 5.50, "vista": "transparente", "marcadores": True},
                {"estado": "freando", "rpm": 60, "fase": 5.50, "vista": "transparente", "marcadores": True},
            ],
            "steps": [
                {
                    "id": "montagem_disco", "target": "disco", "camera": "detalhe", "animate": "fase",
                    "proof": "Dê um giro no disco apoiado pelo eixo. A marca amarela se move com ele, livre de contato.",
                },
                {
                    "id": "montagem_pastilhas", "target": "pastilhaFrontal", "camera": "detalhe",
                    "add": ["pastilhaFrontal", "pastilhaTraseira"],
                    "slide": ["pastilhaFrontal", "pastilhaTraseira"], "animate": "fase",
                    "proof": "Coloque uma pastilha de cada lado do disco. Com folga, elas ainda deixam o disco livre.",
                },
                {
                    "id": "montagem_pinca", "target": "pinca", "camera": "detalhe",
                    "add": ["pinca", "pincaFrontal", "pincaTraseira", "pistoes", "pistaoFrontal", "pistaoTraseiro"],
                    "slide": ["pinca", "pistoes"],
                    "proof": "Encaixe a pinça. Ela fica fixa e mantém os pistões dos dois lados prontos para apertar.",
                },
                {
                    "id": "montagem_frenagem", "target": "disco", "camera": "detalhe", "clock": "cue",
                    "lead": {
                        "controls": {"estado": "livre", "rpm": 60, "fase": 5.50,
                                     "vista": "transparente", "marcadores": True},
                        "phase_state": "theta", "phase_control": "fase",
                    },
                    "cue_words": ["aproximam", "apertam", "apertar", "encostam", "encostar", "pressionam"],
                    "proof": "No teste com o disco girando, os pistões aproximam as duas pastilhas. "
                             "A marca passa mais devagar e para. O atrito transfere energia do giro para calor.",
                },
            ],
        },
    },
}


def recipes(descriptor):
    return RECIPES.get(descriptor.get("expanded_model_id"), {})


def options(descriptor, *, commissioned_demo=None, ordered_beats=False):
    return [
        {"id": key, "topic": spec["question"], "visible_change": spec["change"],
         "target": spec["target"], "camera": spec["camera"],
         **({"construction_steps": [step["proof"] for step in spec["steps"]]} if "steps" in spec else {}),
         **({"visual_beats": spec["beats"]} if "beats" in spec else {})}
        for key, spec in recipes(descriptor).items()
        if (key == commissioned_demo if commissioned_demo else ordered_beats or "beats" not in spec)
    ]


def camera_targets(spec, camera):
    spec = spec or {}
    stages = spec.get("beats", [])
    if spec.get("assembly_version") == 2:
        stages = spec["steps"]
    return [stage["target"] for stage in stages if stage["camera"] == camera]


def opening_result(spec, proof):
    """Give the writer the observed outcome and the target that can show it."""
    spec = spec or {}
    stages = spec.get("steps") or spec.get("beats")
    if stages:
        last = stages[-1]
        return {
            "camera": last["camera"], "target": last["target"],
            "visible_change": last["proof"],
            **({"cue_words": last["cue_words"]} if last.get("cue_words") else {}),
        }
    if spec:
        return {**{key: spec[key] for key in ("camera", "target")}, "visible_change": spec["change"]}
    return proof or {}


def body_start(shots):
    return 2 if len(shots) > 1 and shots[1]["action"] == RESULT else 1


def validate_opening_result(shots, expected):
    if body_start(shots) != 2:
        raise ValueError("A segunda cena deve usar action resultado e mostrar a resposta visual.")
    shot = shots[1]
    first = shots[0]["text"].split()
    words = shot["text"].split()
    if not 6 <= len(first) <= 13 or not shots[0]["text"].rstrip().endswith("?"):
        raise ValueError("A primeira fala deve ser uma pergunta completa de 6 a 13 palavras.")
    if shot["camera"] not in ("detalhe", "conjunto") or any(
        key in expected and shot[key] != expected[key] for key in ("camera", "target")
    ):
        raise ValueError("Use a câmera e o alvo da resposta visual no resultado.")
    if not 5 <= len(words) <= 18 or len(shot["events"]) != 1:
        raise ValueError("A resposta visual deve ter de 5 a 18 palavras e um evento na ação.")
    cue = shot["events"][0]["word"].casefold()
    first_words = {re.sub(r"^\W+|\W+$", "", word).casefold() for word in words[:8]}
    if cue not in first_words or (expected.get("cue_words") and cue not in expected["cue_words"]):
        raise ValueError("Marque o verbo da ação nas primeiras oito palavras; use cue_words se disponível.")


def align_assembly_cues(shots, spec, repairs, *, prefer_answer=False):
    for shot, step in zip(shots[body_start(shots):], (spec or {}).get("steps", [])):
        preferred = set(step.get("cue_words", []))
        if not preferred and step.get("add"):
            preferred = {"entra", "entram", "encaixe", "encaixam", "encaixar", "coloque", "colocar"}
        if not preferred and step.get("animate") in ("giro", "fase"):
            preferred = {"gira", "girar", "giro"}
            if prefer_answer:
                preferred.add("gire")
        if not preferred:
            continue
        event = shot["events"][0]
        text = shot["text"]
        answer = text.partition("?")[2].strip() if prefer_answer else ""
        context = answer or text
        if event["word"].lower() in preferred and re.search(r"\b" + re.escape(event["word"]) + r"\b", context, re.I):
            continue
        for token in context.split():
            word = re.sub(r"^\W+|\W+$", "", token)
            if word.lower() in preferred and len(re.findall(r"\b" + re.escape(word) + r"\b", text, re.I)) == 1:
                event["word"] = word
                repairs.append("align_assembly_action_" + shot["id"])
                break


def action_choices(spec, *, opening=False):
    initial = ("default", RESULT) if opening else ("default",)
    if spec and "steps" in spec:
        return (*initial, *(step["id"] for step in spec["steps"]))
    return (*initial, BEFORE, AFTER) if spec and len(spec["states"]) == 2 else initial


def permits(descriptor, spec):
    if spec is None:
        return True
    if any(type(spec.get(key, False)) is not bool for key in ("cold_open", "compact")):
        return False
    if spec.get("compact") and not spec.get("cold_open"):
        return False
    recipe = {key: value for key, value in spec.items() if key not in ("cold_open", "compact")}
    return recipe in recipes(descriptor).values()


def fixed_assembly_camera_passed(episode, build):
    """Recognize holds in the verified stages only, after checking visible pixels."""
    from .camera_editing import SAME, STATIC, native_report

    spec = build.get("demonstration") or {}
    steps = spec.get("steps")
    if not steps or not permits(build.get("native", {}), spec):
        return False
    try:
        shots = build["plan"]["shots"]
        validate_shots(shots, spec)
        start = body_start(shots)
        scenes = native_report(episode)
        if not scenes or [s["plano"] for s in scenes] != [s["id"] for s in shots]:
            return False
        opening_hold = False
        for i, scene in enumerate(scenes):
            for error in scene["corrigir"]:
                if start == 2 and i == 1 and build.get("writing_version") == 5 and error.startswith(STATIC):
                    opening_hold = True
                    continue
                if not start <= i < start + len(steps):
                    return False
                if not (error.startswith(STATIC) or (i > 1 and error.startswith(f"{SAME}{i}:"))):
                    return False

        review = json.loads((episode / "testes/library-spoken-cues.json").read_text())
        inputs = ("cena.js", "roteiro.json", "testes/revisao.txt", "testes/cenas.json")
        if review["assembly_hashes"] != {name: sha((episode / name).read_bytes()) for name in inputs}:
            return False
        if review["assembly_hashes"]["cena.js"] != build["scene_sha256"]:
            return False

        def visible(sample):
            return sample.get("passed") is True and sample.get("visible_pixels", 0) >= 8

        if opening_hold:
            result = review["opening_result"]
            if (result["shot"], result["target"]) != (shots[1]["id"], shots[1]["target"]):
                return False
            samples = result["samples"]
            if len(samples) != 2 or not all(visible(sample) for sample in samples):
                return False
            if spec["check"] == "disc_brake_assembly" and (
                result.get("contact") != "pastilhaFrontal" or not all(visible(sample["contact"]) for sample in samples)
            ):
                return False
        rows = review["assembly"]
        return len(rows) == len(steps) and all(
            (row["shot"], row["action"], row["target"]) == (shot["id"], step["id"], step["target"])
            and len(row["samples"]) == 2
            and all(visible(sample) for sample in row["samples"])
            for row, step, shot in zip(rows, steps, shots[start:])
        )
    except (OSError, KeyError, ValueError, TypeError):
        return False


def validate_shots(shots, spec):
    start = body_start(shots)
    if any(shot["action"] == RESULT and i != 1 for i, shot in enumerate(shots)):
        raise ValueError("Resultado só pode aparecer na segunda cena.")
    if not spec:
        return

    def valid(shot):
        return (shot["target"], shot["camera"]) == (spec["target"], spec["camera"])

    if spec.get("cold_open") and (not valid(shots[0]) or shots[0]["action"] != "default"):
        raise ValueError("Opening must show the verified mechanism and target before the comparison")

    if "beats" in spec:
        beats = spec["beats"]
        proof_shots = shots[start:start + len(beats)]
        if len(proof_shots) != len(beats) or any(
            (shot["target"], shot["camera"]) != (beat["target"], beat["camera"])
            or len(shot["events"]) != 1
            for shot, beat in zip(proof_shots, beats)
        ):
            raise ValueError("Use the ordered visual beats immediately after the opening, with one cue per beat")
        return

    if "steps" in spec:
        steps = spec["steps"]
        actions = [shot["action"] for shot in shots]
        required = [step["id"] for step in steps]
        if actions[0] != "default" or actions[start:start + len(steps)] != required or any(
            action != "default" for action in actions[start + len(steps):]
        ):
            raise ValueError("Construction needs exactly the verified sequence after the opening")
        for shot, step in zip(shots[start:], steps):
            if (shot["target"], shot["camera"]) != (step["target"], step["camera"]):
                raise ValueError("Construction step needs its verified target and camera")
            if len(shot.get("events", [])) != 1:
                raise ValueError("Construction step needs one exact spoken cue")
        return

    if len(spec["states"]) == 1:
        if not any(valid(shot) for shot in shots):
            raise ValueError("Missing shot on the verified demonstration target")
        return
    phases = [(i, shot) for i, shot in enumerate(shots) if shot["action"] in (BEFORE, AFTER)]
    if (
        len(phases) != 2
        or phases[1][0] != phases[0][0] + 1
        or [shot["action"] for _, shot in phases] != [BEFORE, AFTER]
        or not all(valid(shot) for _, shot in phases)
    ):
        raise ValueError("Demonstration requires two consecutive shots with the same verified target and camera")


def instrument(prefix, spec):
    """Pass vetted options through the existing staged-model adapter."""
    changes = {
        "const a=globalExport?api.criar({THREE:T}):api.criar();":
            "const options=" + json.dumps(spec["factory"], ensure_ascii=True)
            + ";const a=globalExport?api.criar({...options,THREE:T}):api.criar(options);",
        "atualizar:t=>a.atualizar(t)":
            "atualizar:(t,controls)=>a.atualizar(t,controls)",
    }
    if spec["check"] == "spectrum":
        # The native model shares a colour across each path. Use white for the
        # incident segment, where the wavelengths are still superimposed.
        changes["mats.get(m).col=col;}bundle.dot.visible"] = (
            "mats.get(m).col=id==='raios'&&j===0?0xffffff:col;}bundle.dot.visible"
        )
    for anchor, replacement in changes.items():
        if prefix.count(anchor) != 1:
            raise ValueError("Staged model adapter changed before demonstration")
        prefix = prefix.replace(anchor, replacement)
    return prefix


def _identity(descriptor, choice):
    spec = recipes(descriptor).get(choice)
    if spec is None:
        raise ValueError("Director chose an unverified demonstration for this model")
    return {"version": 1, "id": choice, "descriptor_sha256": digest(descriptor),
            "recipe_sha256": digest(spec)}, spec


def read(out, descriptor):
    if out is None:
        return None
    out = Path(out)
    marker = out / MARKER
    direction = out / "asset-direction.json"
    decision = json.loads(direction.read_text()) if direction.is_file() else {}
    choice = decision.get("demonstration_id")
    if not marker.is_file():
        if choice and choice != "default":
            raise ValueError("Selected demonstration is missing its local evidence")
        return None
    receipt = json.loads(marker.read_text())
    identity, spec = _identity(descriptor, receipt["id"])
    episode_format = "compact" if receipt.get("compact") else "standard"
    if (
        any(receipt.get(key) != value for key, value in identity.items())
        or receipt.get("evidence", {}).get("verified") is not True
        or any(type(receipt.get(key, False)) is not bool for key in ("cold_open", "compact"))
        or (receipt.get("compact") and not receipt.get("cold_open"))
        or decision.get("episode_format", episode_format) != episode_format
        or (choice is not None and choice != identity["id"])
    ):
        raise ValueError("Verified demonstration checkpoint changed")
    return spec | {key: True for key in ("cold_open", "compact") if receipt.get(key)}


def freeze(out, descriptor, choice, *, cold_open=False, compact=False):
    identity, spec = _identity(descriptor, choice)
    if compact and not cold_open:
        raise ValueError("Compact episode requires a verified opening")
    flags = {"cold_open": cold_open, "compact": compact}
    path = Path(out) / MARKER
    if path.is_file():
        receipt = json.loads(path.read_text())
        if receipt.get("id") != choice or any(receipt.get(key, False) != value for key, value in flags.items()):
            raise ValueError("Cannot change a verified demonstration")
        return read(out, descriptor)
    for step in (spec, *spec.get("steps", []), *spec.get("beats", [])):
        targets = "detail_targets_sampled" if step["camera"] == "detalhe" else "wide_targets_sampled"
        allowed = {*descriptor[targets], *camera_targets(spec, step["camera"])}
        if step["target"] not in allowed:
            raise ValueError("Demonstration target is not admitted for its camera")
    cat = catalog()
    row = row_for(cat, descriptor["expanded_model_id"], descriptor["slug"])
    if row["descriptor"] != descriptor:
        raise ValueError("Demonstration descriptor differs from its admitted model")
    bundle_hash = row["bundle_sha256"]
    prefix = load_checked(ROOT / "bundles" / f"{bundle_hash}.js", bundle_hash).decode()
    three = MACHINE / "node_modules/three/build/three.min.js"
    three_js = load_checked(three, cat["inputs"][str(three)]).decode()
    result = subprocess.run(
        ["node", str(ASSETS / "library-demonstration-probe.cjs")],
        input=json.dumps({
            "three": three_js, "bundle": instrument(prefix, spec),
            "namespace": descriptor["namespace"], "spec": spec,
            "targets": {target["id"]: target["keys"] for target in descriptor["targets"]},
        }),
        text=True, capture_output=True, timeout=25, check=False,
    )
    if result.returncode:
        raise ValueError("Local demonstration check failed: " + result.stderr.strip()[-700:])
    evidence = json.loads(result.stdout)
    if evidence.get("verified") is not True:
        raise ValueError("Local demonstration did not produce verified evidence")
    receipt = identity | {"evidence": evidence}
    enabled = {key: True for key, value in flags.items() if value}
    receipt.update(enabled)
    write_json(path, receipt)
    return spec | enabled


def attach(scene, value, spec):
    body = body_start(value["shots"])
    if "steps" in spec:
        staged_preview = body == 2 or bool((value.get("openingProof") or {}).get("action"))
        centered = value.get("assemblyFraming") == 2
        config = {
            "namespace": value["native"]["namespace"],
            "initial_parts": spec["initial_parts"],
            "initial_controls": spec["initial_controls"],
            "states": spec["states"],
            "steps": spec["steps"],
            "cues": [shot["events"][0]["word"] for shot in value["shots"][body:body + len(spec["steps"])]],
        }
        if staged_preview:
            actors = " const half=d*.5,second=dt>=half,cycle=half;actor.atuar(second?'explicar':s.gesture,dt-(second?half:0),{duracao:cycle,intensidade:.9});"
            if scene.count(actors) != 1:
                raise ValueError("Assembly actor timing anchor changed")
            scene = scene.replace(
                actors,
                " const half=d*.5,second=dt>=half,cycle=Math.max(.35,Math.min(half,12));\n"
                " actor.atuar(second?'explicar':s.gesture,clamp((dt-(second?half:0))/half)*cycle,{duracao:cycle,intensidade:.9});",
                1,
            )
            if spec["check"] == "key_cylinder":
                # The native cut removes the near half of the shell and leaves
                # the core solid, instead of turning both into translucent layers.
                cut = {"corte": True, "transparencia": 0}
                config["initial_controls"] = dict(config["initial_controls"], **cut)
                config["states"] = [dict(state, **cut) for state in config["states"]]
        anchor = " window.LOGO=P.logo||null;card=K.cartaoSeguir(P.handle||P.channelName);"
        if scene.count(anchor) != 1:
            raise ValueError("Assembly camera anchor changed")
        framing = " window.AutoShortsAssemblyDemoV1.frame(poses,shots,b.targets,adapter,tl.total,V);\n"
        if centered:
            framing = " window.AutoShortsAssemblyDemoV1.prepareFraming(poses,shots,b.targets,adapter,V);\n"
            draw = " room.frame(K.camera);"
            if scene.count(draw) != 1:
                raise ValueError("Assembly frame anchor changed")
            scene = scene.replace(
                draw, " window.AutoShortsAssemblyFramingV2.apply(i,x,cover,V,K.camera);\n" + draw, 1,
            )
            config["sounds"] = {step["id"]: ASSEMBLY_SOUNDS[step["id"]]
                                for step in spec["steps"] if step["id"] in ASSEMBLY_SOUNDS}
        scene = scene.replace(
            anchor, framing + anchor, 1,
        )
        runtime = (ASSETS / "library-assembly-demo-v1.js").read_text()
        if spec.get("assembly_version") == 2:
            changes = {
                "return {controls: final.controls, visible: final.parts};":
                    "return {controls: final.controls, visible: final.parts, "
                    "time: final.clock === 'cue' ? .5 : time};",
                "    const fraction = Math.max(0,":
                    "    if (time < stage.cue) return {controls: stage.lead?.controls ?? stage.from, "
                    "visible: stage.before, time: stage.lead ? time - stage.start : time};\n"
                    "    const fraction = Math.max(0,",
                "      controls,\n      visible:":
                    "      controls,\n      time: stage.clock === 'cue' ? time - stage.cue : time,\n      visible:",
                "const state = update(time, pose.controls);":
                    "const state = update(pose.time ?? time, pose.controls);",
                "      const update = model.atualizar.bind(model);":
                    "      const update = model.atualizar.bind(model);\n"
                    "      for (const stage of windows) {\n"
                    "        if (!stage.lead) continue;\n"
                    "        const lead = stage.lead;\n"
                    "        const state = update(stage.cue - stage.start, lead.controls);\n"
                    "        stage.controls = {...stage.controls, [lead.phase_control]: state[lead.phase_state]};\n"
                    "      }",
                "Object.entries(model.partes)": "Object.entries(model.partes ?? model.pecas)",
                "model.grupo.updateMatrixWorld(true);": "(model.grupo ?? model.g).updateMatrixWorld(true);",
            }
            if centered:
                changes.update({
                    "      return {...model, atualizar(time) {":
                        "      const raisedParts = new Map();\n"
                        "      return {...model, atualizar(time) {\n"
                        "        for (const [part, y] of raisedParts) part.position.y = y;\n"
                        "        raisedParts.clear();",
                    "          if (part.visible && pose.raised?.includes(id)) part.position.y += pose.lift;":
                        "          if (part.visible && pose.lift > 0 && pose.raised?.includes(id)) {\n"
                        "            raisedParts.set(part, part.position.y);\n"
                        "            part.position.y += pose.lift;\n"
                        "          }",
                })
            for before, after in changes.items():
                if runtime.count(before) != 1:
                    raise ValueError("Assembly sequencing anchor changed")
                runtime = runtime.replace(before, after, 1)
        if centered:
            insert = "    frame(poses, shots, targets, adapter, total, visual) {"
            mounted = "    const windows = windowsFor(timeline);"
            if runtime.count(insert) != 1 or runtime.count(mounted) != 1:
                raise ValueError("Assembly framing/sound runtime anchor changed")
            start, end = runtime.index(insert), runtime.index("\n  };\n", runtime.index(insert))
            runtime = runtime[:start] + (
                "    prepareFraming(poses, shots, targets, adapter, visual) {\n"
                "      window.AutoShortsAssemblyFramingV2.prepare(poses, shots, targets, adapter, visual, config);\n"
                "    },"
            ) + runtime[end:]
            runtime = runtime.replace(mounted, mounted + "\n" + """    window.AUTOSHORTS_ASSEMBLY_SOUND = windows.flatMap(stage =>
      (config.sounds[stage.id] ?? []).map(([sound, fraction, gain, duration]) => ({
        shot: stage.id, sound, at: stage.cue + fraction * stage.duration, gain, duration,
      })));
""", 1)
        elif value.get("spokenCuesV1"):
            reset = "      adapter.update(0, 'default');"
            if runtime.count(reset) != 1:
                raise ValueError("Assembly movement framing anchor changed")
            runtime = runtime.replace(reset, """      for (const [index, step] of config.steps.entries()) {
        const shot = shots[index + 1];
        const cue = Math.max(shot.st, Math.min(shot.events[0].at, shot.end - .55));
        const end = Math.min(cue + 1.2, shot.end - .001);
        for (const time of [cue, (cue + end) / 2, end]) {
          adapter.update(time, shot.action);
          bounds.union(visual.frameBounds([targets[step.target]], {padding: [.12, .10, .12]}));
        }
      }
""" + reset, 1)
        if centered:
            framing_source = (ASSETS / "library-assembly-framing-v2.js").read_text()
            if spec["check"] == "disc_brake_assembly":
                # Show both axial faces so the pads and pistons read separately.
                framing_source = framing_source.replace("[0, .17, 1]", "[.58, .23, 1]")
            if body == 2:
                framing_source = framing_source.replace(
                    "index <= config.steps.length", "index <= config.steps.length + 1", 1,
                ).replace("let index = 1;", "let index = 2;", 1).replace(
                    "let index = config.steps.length + 1;", "let index = config.steps.length + 2;", 1,
                ).replace(
                    "    adapter.update(0, shots[0].action);",
                    "    const result = poses[config.steps.length + 1].to;\n"
                    "    poses[1] = {from: result, to: result};\n"
                    "    adapter.update(0, shots[0].action);", 1,
                ).replace(
                    "const move = moves.get(index);",
                    "const move = window.AutoShortsProofCameraV1?.changed(index) ? null : moves.get(index);", 1,
                )
            scene += "\n;\n" + framing_source
        if body == 2:
            config["resultCue"] = value["shots"][1]["events"][0]["word"]
            if spec["check"] == "disc_brake_assembly":
                config["resultContact"] = "pastilhaFrontal"
            runtime = with_opening_result(
                runtime, assembly_sound=centered, rewind=bool(value.get("editorialOverlaysV1")),
            )
        return scene + "\n;\n" + runtime.replace("__ASSEMBLY_CONFIG__", json.dumps(config))

    phases = {i: (0 if shot["action"] == BEFORE else 1)
              for i, shot in enumerate(value["shots"]) if shot["action"] in (BEFORE, AFTER)}
    if spec.get("cold_open") and len(spec["states"]) == 2:
        # Show the outcome at the opening. The explicit BEFORE shot resets
        # the model to state A when the side-by-side explanation starts.
        phases[0] = 1
    if body == 2 and len(spec["states"]) == 2:
        phases[1] = 1
    config = {
        "namespace": value["native"]["namespace"], "states": spec["states"],
        "check": spec["check"],
        "phases": phases,
        "restartClock": spec.get("restart_clock", False),
    }
    runtime = (ASSETS / "library-demonstration-v1.js").read_text()
    if value.get("presenterHookV1"):
        active = "const phase = !cover && phaseWindows.find"
        if runtime.count(active) != 1:
            raise ValueError("Presenter hook measurement anchor changed")
        runtime = runtime.replace(active, "const phase = !cover && !window.AUTOSHORTS_HOOK_FRAME?.presenter && phaseWindows.find", 1)
    return scene + "\n;\n" + runtime.replace("__DEMONSTRATION_CONFIG__", json.dumps(config))


def with_opening_result(runtime, *, assembly_sound, rewind=False):
    """Replay the admitted last stage at the cue of the short opening shot."""
    changes = {
        "timeline.frases[index + 1]": "timeline.frases[index + 2]",
        "const end = timeline.frases[index + 2]": "const end = timeline.frases[index + 3]",
        "...step, start: phrase.inicio, cue,": "...step, start: phrase.inicio, end, cue,",
        "    const windows = windowsFor(timeline);": """    const windows = windowsFor(timeline);
    const phrase = timeline.frases[1], end = timeline.frases[2].inicio;
    const word = phrase.palavras.find(token => wordKey(token.texto) === wordKey(config.resultCue));
    const at = word?.inicio ?? word?.t;
    if (!Number.isFinite(at)) throw Error('Missing opening result cue');
    const cue = Math.max(phrase.inicio, Math.min(at, end - .55));
    const duration = Math.min(1.2, end - cue);
    const final = windows.at(-1);
    if (config.resultContact) {
      final.controls = {...final.controls, destaque: [config.resultContact]};
    }
    window.AUTOSHORTS_ASSEMBLY_CONTACT = config.resultContact
      ? {resultado: config.resultContact, [final.id]: config.resultContact} : {};
    const replayTime = time => time >= phrase.inicio && time < end
      ? Math.max(final.start, Math.min(final.end - .001, final.cue + time - cue))
      : time;
    window.AUTOSHORTS_ASSEMBLY_CUES = Object.fromEntries([
      ['resultado', cue], ...windows.map(step => [step.id, step.cue]),
    ]);
""",
        "const pose = poseAt(time, windows);": "const pose = poseAt(replayTime(time), windows);",
    }
    if assembly_sound:
        changes["window.AUTOSHORTS_ASSEMBLY_SOUND = windows.flatMap"] = (
            "const result = {id:'resultado', cue, duration};\n"
            "    config.sounds.resultado = config.sounds[final.id] ?? [];\n"
            "    window.AUTOSHORTS_ASSEMBLY_SOUND = [result, ...windows].flatMap"
        )
    if rewind:
        anchor = "    const windows = windowsFor(timeline);"
        timing = changes[anchor].replace("const replayTime =", "const showResultAt =", 1)
        timing_anchor = "    window.AUTOSHORTS_ASSEMBLY_CUES ="
        timing = timing.replace(timing_anchor, """    const lastSpokenEnd = phrase.palavras.at(-1)?.fim ?? phrase.fim ?? end;
    const start = Math.max(end - 1.18, lastSpokenEnd + .06, cue + duration + .16);
    const rewind = end - start >= .46
      ? {start, end, motionEnd: Math.min(end, start + .85),
         from: showResultAt(start), to: Math.max(0, windows[0].start - .001)}
      : null;
    window.AUTOSHORTS_RESULT_REWIND = rewind;
    const replayTime = time => {
      if (!rewind || time < rewind.start || time >= rewind.end) return showResultAt(time);
      const fraction = Math.min(1, (time - rewind.start) / (rewind.motionEnd - rewind.start));
      const progress = fraction * fraction * (3 - 2 * fraction);
      return rewind.from + (rewind.to - rewind.from) * progress;
    };
""" + timing_anchor, 1)
        changes[anchor] = timing
    # Replace the end index before the phrase index so the two patterns stay distinct.
    for anchor in sorted(changes, key=len, reverse=True):
        if runtime.count(anchor) != 1:
            raise ValueError("Opening result assembly anchor changed")
        runtime = runtime.replace(anchor, changes[anchor], 1)
    return runtime


def with_assembly_sounds(source):
    """Use the actual assembly clock before falling back to the spoken-cue rules."""
    anchor = "    for (const [index, shot] of shots.entries()) {"
    if source.count(anchor) != 1:
        raise ValueError("Assembly sound mix anchor changed")
    return source.replace(anchor, """    const stages = new Map(shots.map(shot => [shot.action, shot.id]));
    const synchronized = window.AUTOSHORTS_ASSEMBLY_SOUND ?? [];
    for (const {shot, sound, at, gain, duration} of synchronized) {
      mix.call(K, sound, at, gain, duration);
      added.push({shot: stages.get(shot), sound, at, gain, duration});
    }
""" + anchor + "\n      if (synchronized.some(event => event.shot === shot.action)) continue;", 1)

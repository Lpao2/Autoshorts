"""Admit machines from the 3D collection (experiments/acervo-3d/maquinas) into production as expanded models.

For each machine: a bundle (namespace guard, the module bytes, registration in K and the same standalone stage
adapter the catalog's bundles use), the bounds of each part measured after staging, and a sampling episode
compiled by the real compiler with one detail and one whole shot per part. A part is offered to a camera only when
the render shows it (tools/acervo_admissao.cjs). The descriptor copies the channel's presenter, gestures and
environment from the models it already has. Bundles and manuals are stored by content (a manual is copied as
<name>-<sha12>.md), so editing the collection never changes an admitted model, and a file nothing references is
inert.

  python tools/acervo_admissao.py <out-dir> [--so mpm03005,...]
      measures and samples into <out-dir> (scratch), writes <out-dir>/acervo-maquinas-v1.json and the bundles.
  python tools/acervo_admissao.py <out-dir> --aplicar [--arquivo acervo-maquinas-v2.json]
      copies the supplement into src/autoshorts/assets/expanded-models-v1 after checking its bundles and manuals.
      A published supplement never changes: its checksum is part of every episode marker that chose a model from
      it, so rewriting it breaks the episodes already in progress (04/12, "checkpoint identity changed"). Each new
      batch goes to a new --arquivo, in its own <out-dir>, and gets its own CATALOG_SUPPLEMENTS entry; --aplicar
      refuses to overwrite an existing file.
  python tools/acervo_admissao.py <out-dir> --ensaio --so mpm03032
      dry run for whoever models (the Codex included): same measuring and sampling, but the catalog copy, the
      bundle and the manual stay inside <out-dir>; nothing in src/ is written and --aplicar refuses the result.
      Prints the parts each camera sees; the rule is at least 6 parts in detail.
A machine that is not in SPECS takes its channel and topic words from docs/acervo-3d/maquinas/<stem>.json
("channel_suggestion" and "tags").
Never writes to the Máquina folder, to episodes or to the production state.
"""
import hashlib
import json
import re
import shutil
import subprocess
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "src"))
ACERVO = REPO / "experiments/acervo-3d/maquinas"
DOCS = REPO / "docs/acervo-3d/maquinas"
ASSETS = REPO / "src/autoshorts/assets"
MODELS = ASSETS / "expanded-models-v1"
MANUALS = ASSETS / "acervo-maquinas-v1"
SUPPLEMENT = "acervo-maquinas-v1.json"
TOOL = REPO / "tools/acervo_admissao.cjs"

# file stem -> channel and the words a topic about it uses (accents kept: the director matches normalized text).
SPECS = {
    "mpm03001-turbofan": ("voo-por-dentro", ["turbofan", "motor a jato", "turbina de avião", "empuxo", "reversor", "compressor", "ingestão de pássaro"]),
    "mpm03002-asa": ("voo-por-dentro", ["asa", "sustentação", "perfil de asa", "flap", "aileron", "slat", "aerofólio"]),
    "mpm03003-trem-pouso": ("voo-por-dentro", ["trem de pouso", "amortecedor", "pouso", "roda do avião", "retrátil"]),
    "mpm03004-helice-passo": ("voo-por-dentro", ["hélice", "passo variável", "governador", "contrapeso", "pás da hélice"]),
    "mpm03005-bomba-centrifuga": ("canos-e-fluxos", ["bomba centrífuga", "bomba d'água", "rotor", "voluta", "cavitação", "pressão"]),
    "mpm03006-valvulas": ("canos-e-fluxos", ["válvula", "registro", "válvula gaveta", "válvula de esfera", "fechar a água"]),
    "mpm03007-caixa-agua": ("canos-e-fluxos", ["caixa d'água", "boia", "ladrão", "reservatório", "nível da água"]),
    "mpm03008-sifao-gordura": ("canos-e-fluxos", ["sifão", "caixa de gordura", "ralo", "cheiro de esgoto", "pia entupida", "selo d'água"]),
    "mpm03009-fresadora-cnc": ("fabrica-aberta", ["fresadora", "cnc", "usinagem", "fuso de esferas", "fresa", "cavaco"]),
    "mpm03010-torno": ("fabrica-aberta", ["torno", "torno mecânico", "castanhas", "usinagem", "cavaco", "peça girando"]),
    "mpm03011-prensa-hidraulica": ("fabrica-aberta", ["prensa hidráulica", "pistão", "pressão", "manômetro", "pascal"]),
    "mpm03012-gerador": ("energia-em-giro", ["gerador", "ímã", "bobina", "eletricidade", "excitatriz", "indução"]),
    "mpm03013-transformador": ("energia-em-giro", ["transformador", "tensão", "núcleo", "bobina", "rede elétrica", "voltagem"]),
    "mpm03014-nacele-eolica": ("energia-em-giro", ["turbina eólica", "energia eólica", "vento", "nacele", "multiplicadora", "aerogerador"]),
    "mpm03015-turbina-francis": ("energia-em-giro", ["turbina francis", "hidrelétrica", "usina", "rotor", "caracol", "água girando"]),
    "mpm03016-caldeira-vapor": ("energia-em-giro", ["caldeira", "vapor", "turbina a vapor", "termelétrica", "condensador", "fornalha"]),
    "mpm03017-filtro-agua": ("canos-e-fluxos", ["filtro de água", "filtragem", "areia", "carvão", "retrolavagem", "tratamento de água"]),
    "mpm03018-drenagem-chuva": ("canos-e-fluxos", ["drenagem", "chuva", "bueiro", "boca de lobo", "enchente", "grelha"]),
    "mpm03019-redutor-engrenagens": ("fabrica-aberta", ["redutor", "engrenagem", "pinhão", "coroa", "torque", "rotação"]),
    "mpm03020-aspersor-impacto": ("campo-em-camadas", ["aspersor", "irrigação", "aspersão", "jato d'água", "regar"]),
    "mpm03021-pivo-central": ("campo-em-camadas", ["pivô central", "irrigação", "círculo verde", "lavoura irrigada"]),
    "mpm03022-bombeamento-rural": ("campo-em-camadas", ["bombeamento", "poço", "bomba submersa", "caixa d'água", "água no campo"]),
    "mpm03023-rele-eletromecanico": ("engenharia-em-3d", ["relé", "eletroímã", "bobina", "contato", "circuito", "faísca"]),
    "mpm03024-embreagem": ("motor-aberto", ["embreagem", "disco de embreagem", "platô", "pedal", "troca de marcha"]),
    "mpm03025-eixo-cardan": ("motor-aberto", ["cardan", "eixo cardan", "cruzeta", "junta universal", "transmissão"]),
    "mpm03026-joelho": ("biomecanica-em-foco", ["joelho", "articulação", "ligamento", "cartilagem", "patela", "tendão"]),
    "mpm03027-parede-janela": ("casa-em-corte", ["isolamento térmico", "vidro duplo", "parede", "janela", "calor", "conforto térmico"]),
    "mpm03028-enfardadeira": ("colheita-3d", ["enfardadeira", "fardo", "feno", "palha", "prensa", "barbante", "recolhedor"]),
    "mpm03029-colhedora-cana": ("colheita-3d", ["colhedora de cana", "cana-de-açúcar", "picador", "toletes", "corte de base", "extrator", "despontador"]),
    "mpm03030-secador-graos": ("colheita-3d", ["secador de grãos", "secagem", "umidade do grão", "elevador de canecas", "silo", "armazenagem", "fornalha"]),
    "mpm03031-pulverizador": ("colheita-3d", ["pulverizador", "pulverização", "barra de bicos", "bico", "calda", "aplicação", "lavoura"]),
}
# Flow and effect groups: particles and arrows, never a camera target.
EFFECTS = {"ar_frio", "ar_quente", "ar_superior", "ar_inferior", "fragmentos", "agua", "bolhas", "oleo", "corrente",
           "cavacos", "fluxo", "jato", "vapor", "calor_simples", "calor_isolada"}
DETAIL = {"visivel": .6, "no_quadro": .8, "area": .02}
WIDE = {"visivel": .4, "no_quadro": .8}


def sha(data):
    return hashlib.sha256(data).hexdigest()


ENSAIO = "--ensaio" in sys.argv


def spec(stem):
    """Channel and topic words: from SPECS, or from the machine's manual JSON."""
    if stem in SPECS:
        return SPECS[stem]
    manual = json.loads((DOCS / f"{stem}.json").read_text())
    parts = {c for t in manual.get("types", {}).values() for c in t.get("components", ())}
    terms = [t for t in manual.get("tags", ()) if t not in parts][:8]
    return manual["channel_suggestion"][0], terms or [manual["title"].lower()]


def stems():
    extra = sorted(p.stem for p in DOCS.glob("mpm03*.json") if p.stem not in SPECS and (ACERVO / f"{p.stem}-v1.js").exists())
    return [*SPECS, *extra]


def ensaio_root(out):
    """A private copy of the catalog for dry runs: the sampling never touches src/."""
    from autoshorts import library_models_v1 as models
    root = out / "_catalogo"
    (root / "bundles").mkdir(parents=True, exist_ok=True)
    for name in ["catalog.json", *(n for n, _ in getattr(models, "CATALOG_SUPPLEMENTS", ()))]:
        if (models.ROOT / name).is_file() and not (root / name).exists():
            shutil.copy(models.ROOT / name, root / name)
    return root


def stage_adapter():
    """The standalone stage block, verbatim from a catalog bundle (same bytes in every one)."""
    from autoshorts import library_models_v1 as models
    row = next(r for k, r in models.catalog()["models"].items() if k.startswith("mp-m02101-caixas-v1.js@"))
    text = (MODELS / "bundles" / (row["bundle_sha256"] + ".js")).read_text()
    start = text.index("/* Separate stage for standalone models.")
    end = text.index(";window.AutoShortsExpandedStageV1.install(")
    return text[start:end]


def bundle(source, ns):
    guard = (f';(function(){{if(Object.hasOwn(K,"{ns}")||Object.hasOwn(window,"{ns}"))'
             f'throw Error("Expanded namespace occupied: "+"{ns}");}})();\n')
    register = (f';(function(){{const a=window["{ns}"];if(typeof a?.criar!=="function")'
                f'throw Error("Missing acervo factory");K["{ns}"]=a;}})();\n'
                f';(function(){{if(typeof K["{ns}"]?.criar!=="function")throw Error("Missing expanded factory");}})();\n')
    return (guard + f"/* Acervo 3D: {ns}, admitido por tools/acervo_admissao.py. */\n" + source.rstrip() + "\n"
            + register + "\n;\n" + stage_adapter() + f';window.AutoShortsExpandedStageV1.install("{ns}",true);\n')


def channel_defaults(slug):
    from autoshorts import library_models_v1 as models
    rows = [r["descriptor"] for r in models.catalog()["models"].values() if r["descriptor"]["slug"] == slug]
    common = lambda key: Counter(json.dumps(d[key]) for d in rows).most_common(1)[0][0]
    return {key: json.loads(common(key)) for key in ("actor_namespace", "gestures", "environment_mode")}


def node(*args):
    subprocess.run(["node", str(TOOL), *map(str, args)], cwd=REPO, check=True, timeout=1800)


def sampling_episode(descriptor, folder):
    """One detail and one whole shot per target, compiled by the production compiler."""
    from autoshorts import library_models_v1 as models
    from autoshorts.library_branding import resolve as brand_for
    from autoshorts.library_production import ASSET
    branding = brand_for(descriptor["slug"])
    shots = [{"id": "abre", "camera": "ator", "target": descriptor["targets"][0]["id"], "action": "default",
              "text": "Olha só como isso funciona por dentro.", "events": [], "gesture": descriptor["gestures"][0]}]
    for t in descriptor["targets"]:
        for camera in ("detalhe", "conjunto"):
            shots.append({"id": f"{camera}_{t['id']}", "camera": camera, "target": t["id"], "action": "default",
                          "text": f"Aqui está a peça {t['id']}.", "events": [], "gesture": descriptor["gestures"][0]})
    plan = {"title": "Amostragem", "cover": "Amostragem", "shots": shots}
    value = dict(plan, adapter="native-library-v1", native=descriptor, channelName=branding["name"],
                 handle=branding["handle"], logo=branding["logo"])
    scene = models.compile_scene(value, ASSET)
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "cena.js").write_text(scene)
    # The executor accepts 60 to 150 s: at least 3 s per shot, stretched to reach 61 s.
    step = min(150 / len(shots), max(3.0, 61 / len(shots)))
    def words(text, start):
        parts = text.split()
        span = (step - .4) / len(parts)
        return [{"texto": w, "chave": False, "inicio": start + .2 + k * span, "fim": start + .2 + (k + 1) * span}
                for k, w in enumerate(parts)]
    frases = [{"inicio": step * i, "fim": step * (i + 1), "plano": s["id"], "texto": s["text"], "marcado": s["text"],
               "mostra": [s["target"]], "palavras": words(s["text"], step * i)} for i, s in enumerate(shots)]
    (folder / "timeline.json").write_text(json.dumps({"total": step * len(shots), "frases": frases,
                                                       "roteiro": {"frases": [{"plano": s["id"], "texto": s["text"]} for s in shots]}}))
    (folder / "shots.json").write_text(json.dumps(shots))


def admit(stem, out, rows):
    from autoshorts import library_models_v1 as models
    slug, terms = spec(stem)
    if ENSAIO:
        models.ROOT = ensaio_root(out)
    file = ACERVO / f"{stem}-v1.js"
    source = file.read_bytes()
    ns = re.search(rb"root\.(MPM03\w+V1)\s*=", source).group(1).decode()
    text = bundle(source.decode(), ns)
    digest = sha(text.encode())
    work = out / stem
    work.mkdir(parents=True, exist_ok=True)
    (out / "bundles").mkdir(exist_ok=True)
    (out / "bundles" / f"{digest}.js").write_text(text)
    node("medir", out / "bundles" / f"{digest}.js", ns, work / "medida.json")
    measured = json.loads((work / "medida.json").read_text())
    targets = [{"id": pid, "keys": ["partes", pid], "bounds": {"min": b["min"], "max": b["max"]}}
               for pid, b in measured["partes"].items() if b and b["meshes"] and pid not in EFFECTS]
    manual = DOCS / f"{stem}.md"
    pinned = (out / "manuais" if ENSAIO else MANUALS / "manuais") / f"{stem}-{sha(manual.read_bytes())[:12]}.md"
    if not pinned.exists():
        pinned.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(manual, pinned)
    if not (models.ROOT / "bundles" / f"{digest}.js").exists():
        shutil.copy(out / "bundles" / f"{digest}.js", models.ROOT / "bundles" / f"{digest}.js")
    whole = measured["whole"]
    x_max = max(t["bounds"]["max"][0] for t in targets)
    z_max = max(t["bounds"]["max"][2] for t in targets)
    descriptor = {
        "slug": slug, "status": "READY", "namespace": ns, **channel_defaults(slug),
        "actor_position": [round(max(1.12, x_max + .8), 3), 0, round(max(.7, z_max), 3)],
        "floor_keys": ["_expandedFloor"], "model_keys": measured["keys"], "targets": targets,
        "detail_targets_sampled": [t["id"] for t in targets], "wide_targets_sampled": [t["id"] for t in targets],
        "expanded_model_id": f"{file.name}@{sha(source)}", "manuals": [str(pinned)],
    }
    row = {"bundle_sha256": digest, "manual_hashes": {str(pinned): sha(pinned.read_bytes())}, "topic_terms": terms}
    # Sample with every part offered, through a catalog that also holds this provisional row.
    original = models.catalog
    try:
        models.catalog = lambda: {**original(), "models": {**original()["models"],
                                                           descriptor["expanded_model_id"]: {**row, "descriptor": descriptor, "catalog_sha256": "amostragem"}}}
        sampling_episode(descriptor, work / "amostra")
    finally:
        models.catalog = original
    node("amostrar", work / "amostra", work / "amostra.json", "--fotos")
    sample = json.loads((work / "amostra.json").read_text())
    ok = lambda r, rule: all(r.get(k, 0) >= v for k, v in rule.items())
    descriptor["detail_targets_sampled"] = [r["alvo"] for r in sample if r["camera"] == "detalhe" and ok(r, DETAIL)]
    descriptor["wide_targets_sampled"] = [r["alvo"] for r in sample if r["camera"] == "conjunto" and ok(r, WIDE)]
    rows[descriptor["expanded_model_id"]] = {**row, "descriptor": descriptor}
    print(stem, ns, "alvos", len(targets), "detalhe", len(descriptor["detail_targets_sampled"]),
          "conjunto", len(descriptor["wide_targets_sampled"]), "tamanho",
          [round(whole["max"][i] - whole["min"][i], 2) for i in range(3)], flush=True)
    if ENSAIO:
        print("  detalhe:", ", ".join(descriptor["detail_targets_sampled"]) or "nenhuma")
        print("  conjunto:", ", ".join(descriptor["wide_targets_sampled"]) or "nenhuma")
        hidden = [r["alvo"] + f" ({r['camera']}, visível {r['visivel']})" for r in sample
                  if not ok(r, DETAIL if r["camera"] == "detalhe" else WIDE)]
        print("  escondidas:", "; ".join(hidden) or "nenhuma")
        print("  regra (6 ou mais em detalhe):", "ok" if len(descriptor["detail_targets_sampled"]) >= 6 else "FALHA",
              f"— fotos em {work / 'amostra'}", flush=True)


def apply(out, name):
    if (MODELS / name).exists():
        sys.exit(f"{name} já foi publicado e não pode mudar: use um --arquivo novo.")
    supplement = json.loads((out / SUPPLEMENT).read_text())
    if supplement.get("ensaio"):
        sys.exit("Ensaio não vai para a produção: rode de novo sem --ensaio.")
    for row in supplement["models"].values():
        bundle_file = MODELS / "bundles" / (row["bundle_sha256"] + ".js")
        assert sha(bundle_file.read_bytes()) == row["bundle_sha256"], bundle_file
        for path, digest in row["manual_hashes"].items():
            assert sha(Path(path).read_bytes()) == digest, path
    shutil.copy(out / SUPPLEMENT, MODELS / name)
    print("aplicado", name, sha((MODELS / name).read_bytes()))


def main():
    out = Path(sys.argv[1]).resolve()
    if "--aplicar" in sys.argv:
        name = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == "--arquivo"), None)
        if not name:
            sys.exit("Diga o arquivo novo: --arquivo acervo-maquinas-vN.json")
        return apply(out, name)
    only = next((a.split(",") for i, a in enumerate(sys.argv) if i and sys.argv[i - 1] == "--so"), None)
    out.mkdir(parents=True, exist_ok=True)
    path = out / SUPPLEMENT
    rows = json.loads(path.read_text())["models"] if path.exists() else {}
    for stem in stems():
        if only and not any(stem.startswith(o) for o in only):
            continue
        rows = {k: v for k, v in rows.items() if not k.startswith(stem + "-v1.js@")}
        admit(stem, out, rows)
        value = {"version": 1, "models": dict(sorted(rows.items()))}
        if ENSAIO:
            value["ensaio"] = True
        path.write_text(json.dumps(value, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

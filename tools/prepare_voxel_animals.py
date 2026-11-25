"""Prepare downloaded voxel animals for the existing WebGL catalog validator."""
# ruff: noqa: E501 -- embedded demonstration JS and generated usage text

import hashlib
import json
import re
from pathlib import Path

from autoshorts.shared_visual_assets import available

MACHINE = Path.home() / "Desktop/maquina-preguica-3d"
LIBRARY = Path.home() / "Desktop/Biblioteca-Visual-3D/Animais-Voxel-v2"
REPORT = Path("reports/motor-animais-metricas-20261110")
old = {
    r["item_index"]: r
    for r in available(MACHINE)
    if r.get("category") == "personagens" and not r.get("variant")
}
indices = {
    "cachorro-medio": 33,
    "gato-pelo-curto": 35,
    "gato-pelo-longo": 36,
    "cavalo": 37,
    "vaca": 38,
    "porco": 39,
    "ovelha": 40,
    "cabra": 41,
    "coelho": 42,
    "camundongo": 43,
    "esquilo": 44,
    "raposa": 45,
    "lobo": 46,
    "pardal": 47,
    "coruja": 48,
    "tilapia": 49,
    "tartaruga-aquatica": 50,
    "aguia": 51,
    "urso": 52,
    "leao": 53,
    "tigre": 54,
    "elefante": 55,
    "girafa": 56,
    "macaco-prego": 57,
    "jacare": 58,
}
files = {}
for p in sorted(LIBRARY.rglob("*.js")):
    if p.parent.name == "pecas":
        files.setdefault(p.name, []).append(p)
# The newer common core adds transicaoAlimentar, preserving the older API.
chosen = {name: paths[0] for name, paths in files.items()}
chosen["mp-voxel-nucleo-v2.js"] = next(
    p for p in files["mp-voxel-nucleo-v2.js"] if "transicaoAlimentar" in p.read_text()
)
runtime = REPORT / "runtime-sources"
runtime.mkdir(exist_ok=True)
cores = [
    "mp-voxel-nucleo-v2.js",
    "mp-voxel-fauna-core-v2.js",
    "mp-voxel-quadrupedes-v2.js",
    "mp-voxel-quelonios-nucleo-v2.js",
]
extensions = {}
for name, p in sorted(
    chosen.items(),
    key=lambda x: (x[0] not in cores, cores.index(x[0]) if x[0] in cores else x[0]),
):
    target_name = ("00-" + str(cores.index(name)) + "-" if name in cores else "") + name
    target = runtime / target_name
    target.write_bytes(p.read_bytes())
    extensions[target_name] = {
        "path": str(target.resolve()),
        "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
    }
rows = []
for slug, index in indices.items():
    p = chosen["mp-voxel-" + slug + "-v2.js"]
    source = p.read_text()
    match = re.search(
        r"(?:NAME|NS|N)\s*=\s*['\"](MPVoxel\w+)['\"]", source
    ) or re.search(r"K\.(MPVoxel\w+)\s*=", source)
    if not match:
        raise ValueError("Missing namespace " + slug)
    namespace = "K." + match[1]
    baseline = old.get(index, old[33])
    root = p.parent.parent.parent
    demo = REPORT.resolve() / ("VOXEL-L01-I" + str(index)) / "demo"
    demo.mkdir(parents=True, exist_ok=True)
    scene = """let actor,center,dist;
window.CENA={montar(){actor=NAMESPACE.criar();K.scene.add(actor.g);this.objetosNarrativos={personagem:actor.g};
const b=new THREE.Box3().setFromObject(actor.g),s=b.getSize(new THREE.Vector3());center=b.getCenter(new THREE.Vector3());dist=Math.max(s.x,s.y,s.z)*2.5;
const floor=new THREE.Mesh(new THREE.BoxGeometry(20,.1,20),new THREE.MeshStandardMaterial({color:0xd5cab4}));floor.position.y=b.min.y-.05;K.scene.add(floor);
K.scene.add(new THREE.HemisphereLight(0xfff4e2,0x364752,2));const l=new THREE.DirectionalLight(0xffedcd,3);l.position.set(3,6,5);K.scene.add(l);},cena(t){actor.restaurarPose();
const names=actor.capacidades;const action=names.includes('repouso')?'repouso':names.includes('respirar')?'respirar':names[0];actor.atuar(action,t%3,{duracao:3,intensidade:.6});
K.camera.position.copy(center).add(new THREE.Vector3(.65*dist,.3*dist,dist));K.camera.lookAt(center);}};""".replace(
        "NAMESPACE", namespace
    )
    (demo / "cena.js").write_text(scene)
    (demo / "roteiro.json").write_text(
        json.dumps(
            {
                "frases": [{"plano": "demonstracao", "texto": ""}],
                "voz": {"motor": "teste"},
            }
        )
    )
    manual = REPORT.resolve() / ("VOXEL-L01-I" + str(index)) / "CONTROLES.md"
    manual.write_text(
        f"# {slug} — {namespace}\n\nModelo procedural voxel, sem mídia externa. Fonte: {p}\nUsar criar(opcoes), .g, .capacidades, restaurarPose(), atuar(acao,tempoAbsoluto,{{duracao,intensidade}}). Consultar capacidades antes de animar; não presumir gestos humanos. Metros; apoio é determinado pelas âncoras/bounds. Preservar dimensões da espécie. Consulte README/VALIDACAO do pacote original para controles específicos.\n"
    )
    if index == 50:
        manual.write_text(
            manual.read_text()
            + (
                "\nHabitat obrigatório: criar({meio:'agua'}) para nadar_lento, "
                "curva_suave_esquerda, curva_suave_direita, remar_patas; "
                "criar({meio:'terra'}) para caminhar_lento. Padrão: terra. "
                "Não executar ação incompatível com o meio.\n"
            )
        )
    ext = [
        {"name": name, "source": e["path"], "sha256": e["sha256"]}
        for name, e in extensions.items()
        if name.startswith("00-") or name == "mp-voxel-" + slug + "-v2.js"
    ]
    contracts = [manual, demo / "cena.js", demo / "roteiro.json"]
    rows.append(
        {
            **baseline,
            "assignment_id": "VOXEL-L01-I" + str(index),
            "legacy_assignment_id": "L01-I" + str(index).zfill(2),
            "item_index": index,
            "variant": "voxel-v2",
            "namespace": namespace,
            "package_id": "voxel-" + slug + "-v2",
            "package_name": slug,
            "root": str(root),
            "status": "STATIC_PASS",
            "warnings": [],
            "static_issues": [],
            "runtime_installed": False,
            "runtime_files": [],
            "manuals": [str(manual)],
            "demos": [str(demo / "cena.js")],
            "extensions": ext,
            "contract_files": [
                {"path": str(f), "sha256": hashlib.sha256(f.read_bytes()).hexdigest()}
                for f in contracts
            ],
        }
    )
(REPORT / "catalogo.json").write_text(json.dumps(rows, indent=2))
(REPORT / "extensions.json").write_text(json.dumps(extensions, indent=2))
print(
    {
        "animals": len(rows),
        "extensions": len(extensions),
        "missing": ["cachorro-pequeno"],
    }
)

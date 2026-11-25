"""Prepare imported cozy actors for the existing real-WebGL catalog validator."""

import hashlib
import json
from pathlib import Path

from autoshorts.shared_visual_assets import available

MACHINE = Path("/home/lpao/Desktop/maquina-preguica-3d")
REPORT = Path("reports/cozy-integration-20261109")
old = {
    r["assignment_id"]: r
    for r in available(MACHINE)
    if r["category"] == "personagens" and not r.get("variant")
}
rows = []
extensions = {}
for item in json.loads((REPORT / "import.json").read_text()):
    if item["status"] != "EXTRACTED":
        continue
    root = Path(item["root"])
    o = old[item["assignment_id"]]
    namespace = o["namespace"].replace("K.MP", "K.MPCozy")
    js = sorted((root / "canal/pecas").glob("*.js"))
    assert namespace.split(".")[1] in "\n".join(p.read_text() for p in js), namespace
    manuals = sorted((root / "canal/pecas").glob("*.md")) or [root / "README.md"]
    demo = REPORT.resolve() / ("COZY-" + item["assignment_id"]) / "demo"
    demo.mkdir(parents=True, exist_ok=True)
    scene = """let ator,alvo,dist;
window.CENA={objetosNarrativos:{},montar(){ator=NAMESPACE.criar();
K.scene.add(ator.g);
this.objetosNarrativos={personagem:ator.g};
const b=new THREE.Box3().setFromObject(ator.g),s=b.getSize(new THREE.Vector3());
alvo=b.getCenter(new THREE.Vector3());
dist=Math.max(s.x,s.y,s.z)*2.8;
const f=new THREE.Mesh(new THREE.BoxGeometry(12,.1,12),
new THREE.MeshStandardMaterial({color:0xd2c6ae}));
f.position.y=b.min.y-.05;
f.receiveShadow=true;
K.scene.add(f);
K.scene.add(new THREE.HemisphereLight(0xfff4e2,0x364752,2));
const l=new THREE.DirectionalLight(0xffedcd,3);
l.position.set(3,6,5);
K.scene.add(l);},cena(t){ator.restaurarPose();
const a=ator.capacidades.includes('explicar')?'explicar':
ator.capacidades.includes('repouso')?'repouso':ator.capacidades[0];
ator.atuar(a,t%3,{duracao:3,intensidade:.65});
K.camera.position.copy(alvo).add(new THREE.Vector3(.48*dist,.22*dist,dist));
K.camera.lookAt(alvo);}};""".replace("NAMESPACE", namespace)
    (demo / "cena.js").write_text(scene)
    (demo / "roteiro.json").write_text(
        json.dumps(
            dict(frases=[dict(plano="demonstracao", texto="")], voz=dict(motor="teste"))
        )
    )
    row = {
        **o,
        "assignment_id": "COZY-" + o["assignment_id"],
        "legacy_assignment_id": o["assignment_id"],
        "legacy_namespace": o["namespace"],
        "variant": "cozy-v1",
        "root": str(root),
        "namespace": namespace,
        "package_id": "cozy-" + o["package_id"],
        "manuals": [str(p) for p in manuals],
        "demos": [str(demo / "cena.js")],
        "manifest": str(root / "manifesto.json"),
        "status": "STATIC_PASS",
        "static_issues": [],
        "warnings": [],
        "runtime_installed": False,
        "runtime_files": [],
        "extensions": [],
        "contract_files": [],
    }
    for p in js:
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        row["extensions"].append(dict(name=p.name, source=str(p), sha256=digest))
        if p.name in extensions:
            assert digest == extensions[p.name]["sha256"]
        extensions[p.name] = dict(path=str(p), sha256=digest)
    for p in manuals + [demo / "cena.js", demo / "roteiro.json"]:
        row["contract_files"].append(
            dict(path=str(p), sha256=hashlib.sha256(p.read_bytes()).hexdigest())
        )
    rows.append(row)
(REPORT / "catalogo.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2))
(REPORT / "extensions.json").write_text(json.dumps(extensions, indent=2))
print({"actors": len(rows), "unique_js": len(extensions)})

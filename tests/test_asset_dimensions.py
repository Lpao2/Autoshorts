import shutil
import subprocess
from pathlib import Path

import pytest


def test_primitive_scale_guard_preserves_dimensions_and_allows_declared_physics():
    if (
        not shutil.which("node")
        or not (
            Path.home()
            / "Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs"
        ).exists()
    ):
        pytest.skip("Installed Machine Three.js required")
    subprocess.run(
        ["node", str(Path(__file__).parent / "js/physical_dimensions.cjs")],
        check=True,
        capture_output=True,
        text=True,
    )


def test_print_workshop_scale_patch_is_idempotent_and_fail_closed(tmp_path):
    import json

    from autoshorts.asset_dimensions import correct_print_workshop

    source = (
        Path.home()
        / "Desktop/Biblioteca-Visual-3D/Canais/C16-cronosfera"
        / "P03-oficina-de-impressao/canal/pecas/mp-oficina-impressao-v1.js"
    )
    if not source.is_file():
        pytest.skip("Installed original printing workshop required")
    original = source.read_text()
    fixed = correct_print_workshop(original)
    assert correct_print_workshop(fixed) == fixed
    with pytest.raises(ValueError):
        correct_print_workshop(
            original.replace("o.scale.setScalar(.97+", "o.scale.setScalar(.96+")
        )
    runtime = tmp_path / "workshop.js"
    runtime.write_text(fixed)
    result = subprocess.run(
        [
            "node",
            "-e",
            """
const T=require(process.env.HOME+
 '/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const {guard}=require('./src/autoshorts/assets/physical-dimensions.js');
global.window={THREE:T,K:{scene:new T.Scene(),
 mat:(c,o)=>new T.MeshStandardMaterial({color:c,...o}),
 malha:(g,m)=>guard(new T.Mesh(g,m))}};
require(process.argv[1]);const k=window.K;
const model=k.MPOficinaImpressaoV1.criar({});let maximum=0;
for(const t of [0,3,10,60,1,100,0]){
 model.atualizar(t);
 for(const lamp of model.ambiente.lampadas){
  lamp.onBeforeRender();maximum=Math.max(maximum,...lamp.scale.toArray());
 }
}
if(maximum>.071)throw Error('Lamp physical dimensions lost');
console.log(JSON.stringify({lamps:model.ambiente.lampadas.length,maximum}));
""",
            str(runtime),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    assert json.loads(result.stdout)["lamps"] == 15

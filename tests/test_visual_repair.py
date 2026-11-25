import json
import shutil
import subprocess

import pytest

from autoshorts.visual_repair import ASSET, assert_review, enable, inputs, repair_policy


def node(script):
    executable = shutil.which("node")
    if not executable:
        pytest.skip("Node unavailable")
    return json.loads(
        subprocess.run(
            [executable, "-e", script], capture_output=True, text=True, check=True
        ).stdout
    )


def test_layout_reserves_caption_band_and_separates_overlays():
    result = node(
        """const {placeRect,intersects}=require(ASSET);
const obstacles=[[76,1137,1004,1343]], output=[];
for (const r of [[220,1190,820,1270],[200,1190,800,1270],[300,1150,470,1320]]) {
 const a=placeRect(r,obstacles),b=placeRect(r,obstacles);
 if(!a||JSON.stringify(a)!==JSON.stringify(b)
    ||obstacles.some(o=>intersects(a,o,20)))throw Error('collision');
 obstacles.push(a);output.push(a);
}
console.log(JSON.stringify(output));""".replace("ASSET", json.dumps(str(ASSET)))
    )
    assert len(result) == 3
    assert all(0 <= r[0] < r[2] <= 1080 and 0 <= r[1] < r[3] <= 1920 for r in result)


def test_impossible_layout_is_reported_not_hidden_or_shrunk():
    result = node(
        """const {placeRect}=require(ASSET);
console.log(JSON.stringify([placeRect([0,0,2000,100],[]),placeRect([0,0,100,100],[[0,0,1080,1920]])]));""".replace(
            "ASSET", json.dumps(str(ASSET))
        )
    )
    assert result == [None, None]


def test_extension_does_not_change_non_opted_in_episodes():
    result = node(
        """global.K={marker:42,tl:{roteiro:{}},render(){return this.marker},
filmar(...args){return args}};
require(ASSET);console.log(JSON.stringify({render:K.render(),film:K.filmar('piece','girando',.5)}));""".replace(
            "ASSET", json.dumps(str(ASSET))
        )
    )
    assert result == dict(render=42, film=["piece", "girando", 0.5])


def setup_episode(tmp_path):
    machine = tmp_path / "machine"
    (machine / "canal").mkdir(parents=True)
    root = machine / "videos/test"
    (root / "testes").mkdir(parents=True)
    (root / "roteiro.json").write_text(
        json.dumps(
            dict(
                frases=[dict(texto="Um telescópio", plano="close")],
                voz=dict(motor="chatterbox"),
            )
        )
    )
    (root / "cena.js").write_text("// original scene")
    enable(root, machine)
    return machine, root


def test_camera_policy_is_scoped_to_failed_plans_and_repeatable(tmp_path):
    _, root = setup_episode(tmp_path)
    (root / "testes/cenas.json").write_text(
        json.dumps(
            dict(
                cenas=[
                    dict(plano="close", corrigir=["personagem colado na câmera"]),
                    dict(plano="other", corrigir=[]),
                ]
            )
        )
    )
    assert repair_policy(root) == ["close"]
    assert repair_policy(root) == []
    data = json.loads((root / "roteiro.json").read_text())
    assert data["layoutSeguro"]["cameraPlans"] == ["close"]
    assert data["voz"]["motor"] == "chatterbox"
    assert (root / "cena.js").read_text() == "// original scene"


def test_clipped_registered_object_is_added_to_camera_not_hidden(tmp_path):
    _, root = setup_episode(tmp_path)
    (root / "testes/cenas.json").write_text(
        json.dumps(
            dict(
                cenas=[
                    dict(
                        plano="close",
                        corrigir=["agua aparece cortada pela borda da tela"],
                    )
                ]
            )
        )
    )
    assert repair_policy(root) == ["close"]
    script = json.loads((root / "roteiro.json").read_text())
    assert script["layoutSeguro"]["objectPlans"] == {"close": ["agua"]}
    assert script["layoutSeguro"]["cameraZoom"]["close"] == 1.3
    for _ in range(6):
        repair_policy(root)
    assert repair_policy(root) == []  # Bounded zoom; never approve by hiding.
    assert (
        json.loads((root / "roteiro.json").read_text())["layoutSeguro"]["cameraZoom"][
            "close"
        ]
        == 2.1
    )


def test_factory_controller_compatibility_is_opt_in():
    result = node(
        """const group={isObject3D:true,visible:true};
const controller={g:group,bico:[1,2,3],alavanca:{}};
global.K={tl:{roteiro:{}},torneira(){return controller},render(){},filmar(){}};
require(ASSET);
const legacy=K.torneira()===controller;
K.tl.roteiro.layoutSeguro={version:1};
const value=K.torneira();value.visible=false;
console.log(JSON.stringify({legacy,isObject:value===group,g:value.g===group,
bico:value.bico,visible:controller.g.visible}));""".replace(
            "ASSET", json.dumps(str(ASSET))
        )
    )
    assert result == dict(
        legacy=True, isObject=True, g=True, bico=[1, 2, 3], visible=False
    )


def test_failed_object_camera_is_repaired_without_adding_presenter():
    result = node(
        """global.K={tl:{roteiro:{layoutSeguro:{version:1,objectPlans:{close:['água']},cameraZoom:{close:1.3}}}},
tc:1,bonecos:[],blocos(){return []},blocoEm(){return {plano:'close'}},
nomear(n,o){return o},render(){},filmar(...args){return args}};
require(ASSET);K.nomear('agua',{isObject3D:true,visible:true,name:'water'});
const result=K.filmar('valve','chegando',.5,{plano:'perto'});
console.log(JSON.stringify(result));""".replace("ASSET", json.dumps(str(ASSET)))
    )
    assert result[0][1]["name"] == "water"
    assert result[3]["plano"] == 1.3


def test_visual_input_change_invalidates_approval_but_voice_change_does_not(tmp_path):
    machine, root = setup_episode(tmp_path)
    (root / "testes/revisao.txt").write_text("RESULTADO: APROVADO")
    evidence = dict(passed=True, inputs=inputs(root, machine))
    (root / "testes/visual-review-evidence.json").write_text(json.dumps(evidence))
    assert_review(root, machine)
    data = json.loads((root / "roteiro.json").read_text())
    data["voz"]["alinhamento"] = "new.json"
    data["trilha"] = {"arquivo": "trilha", "ganho": 0.15}
    (root / "roteiro.json").write_text(json.dumps(data))
    assert_review(root, machine)
    data["layoutSeguro"]["cameraPlans"] = ["close"]
    (root / "roteiro.json").write_text(json.dumps(data))
    with pytest.raises(RuntimeError, match="inputs changed"):
        assert_review(root, machine)


def test_opted_in_episode_cannot_skip_visual_evidence(tmp_path):
    machine, root = setup_episode(tmp_path)
    (root / "testes/revisao.txt").write_text("RESULTADO: APROVADO")
    with pytest.raises(RuntimeError, match="evidence missing"):
        assert_review(root, machine)


def test_channel_logo_is_isolated_and_legacy_logo_preserved():
    result = node(
        """global.LOGO='global-engineering';
global.K={preparar(tl){this.tl=tl; return 42},render(){},filmar(){}};
require(ASSET);
K.preparar({roteiro:{}}); const legacy=LOGO;
K.preparar({roteiro:{canalAutoShorts:{version:1,logo:''}}}); const other=LOGO;
K.preparar({roteiro:{canalAutoShorts:{version:1,logo:'own-logo'}}});
console.log(JSON.stringify({legacy,other,own:LOGO}));""".replace(
            "ASSET", json.dumps(str(ASSET))
        )
    )
    assert result == dict(legacy="global-engineering", other="", own="own-logo")

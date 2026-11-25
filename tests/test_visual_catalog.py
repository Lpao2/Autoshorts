"""Verified library selection, pinned inputs and non-destructive deployment."""

import hashlib
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from autoshorts.shared_visual_assets import available, choose
from autoshorts.visual_catalog import assert_bundle, guidance, install, select


def row(machine, root, package, channel="channel-a", group="Canais", **extra):
    source = machine / "canal/pecas" / f"{package}.js"
    source.parent.mkdir(parents=True, exist_ok=True)
    source.write_text("// verified")
    manual = root / f"{package}.md"
    manual.write_text("COMPLETE CONTRACT " + package)
    demo = root / f"{package}-demo.js"
    demo.write_text("// demo")

    def checksum(p):
        return hashlib.sha256(p.read_bytes()).hexdigest()

    return dict(
        assignment_id=package,
        package_id=package,
        package_name=package,
        group=group,
        channel_id=channel,
        namespace="K." + package,
        root=str(root),
        status="RUNTIME_PASS",
        runtime_installed=True,
        manuals=[str(manual)],
        demos=[str(demo)],
        contract_files=[
            {"path": str(p), "sha256": checksum(p)} for p in [manual, demo]
        ],
        runtime_files=[{"path": str(source), "sha256": checksum(source)}],
        **extra,
    )


def test_selects_topic_package_only_from_bound_channel_and_pins_contracts(tmp_path):
    machine = tmp_path / "machine"
    rows = [
        row(machine, tmp_path, n, c)
        for n, c in [
            ("irrigacao", "channel-a"),
            ("solo-agricola-em-corte", "channel-a"),
            ("aerodinamica-de-asas", "channel-b"),
        ]
    ]
    registry = tmp_path / "registry.json"
    registry.write_text(json.dumps(dict(schema_version=1, records=rows)))
    chosen = select(
        machine, "Gotejamento e bulbo úmido", {"channel_id": "channel-a"}, registry
    )
    assert chosen["assignment_id"] == "irrigacao"
    assert len(chosen["options"]) == 2
    assert chosen == select(
        machine, "Gotejamento e bulbo úmido", {"channel_id": "channel-a"}, registry
    )
    assert "COMPLETE CONTRACT irrigacao" in guidance(chosen)
    bundle = {"environment": chosen, "shared": {"actors": [], "actions": []}}
    assert_bundle(bundle)
    Path(rows[0]["manuals"][0]).write_text("changed contract")
    with pytest.raises(ValueError, match="changed"):
        assert_bundle(bundle)
    assert rows[0] not in available(machine, registry)
    assert select(machine, "Asas", {"channel_id": "unknown"}, registry) is None
    Path(rows[1]["runtime_files"][0]["path"]).write_text("changed source")
    with pytest.raises(ValueError, match="No verified custom"):
        select(machine, "Irrigação", {"channel_id": "channel-a"}, registry)


def test_installer_never_overwrites_changed_live_extension(tmp_path):
    source = tmp_path / "source.js"
    source.write_text("// tested")
    machine = tmp_path / "machine"
    target = machine / "canal/pecas/asset.js"
    target.parent.mkdir(parents=True)
    target.write_text("// existing different")
    report = tmp_path / "report"
    report.mkdir()
    payload = [
        dict(
            status="RUNTIME_PASS",
            assignment_id="test",
            extensions=[
                dict(
                    name="asset.js",
                    source=str(source),
                    sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                )
            ],
            contract_files=[],
        )
    ]
    (report / "runtime-results.json").write_text(json.dumps(payload))
    with pytest.raises(ValueError, match="conflict"):
        install(report, machine, tmp_path / "registry.json")
    assert target.read_text() == "// existing different"


def test_failed_packages_are_recorded_but_never_deployed(tmp_path):
    report = tmp_path / "report"
    report.mkdir()
    (report / "runtime-results.json").write_text(
        json.dumps([dict(status="RUNTIME_FAILED", assignment_id="failed")])
    )
    registry = tmp_path / "registry.json"
    assert install(report, tmp_path / "machine", registry)["available"] == 0
    assert available(tmp_path / "machine", registry) == []


def test_actor_matches_channel_and_hand_actions_require_real_adapter(tmp_path):
    machine = tmp_path / "machine"
    rows = [
        row(
            machine,
            tmp_path,
            "pilot",
            group="Personagens",
            category="personagens",
            item_index=23,
        ),
        row(
            machine,
            tmp_path,
            "mechanic",
            group="Personagens",
            category="personagens",
            item_index=20,
        ),
        row(
            machine,
            tmp_path,
            "hand",
            group="Acoes",
            lot_id="L02",
            category="manipulacao",
            item_index=3,
            hand_adapter_required=True,
        ),
    ]
    registry = tmp_path / "registry.json"
    registry.write_text(json.dumps(dict(schema_version=1, records=rows)))
    selection = choose(
        machine, "Ailerons e botão de comando", {"name": "Voo por Dentro"}, registry
    )
    assert selection["actors"][0]["namespace"] == "K.pilot"
    assert not selection["actions"]


def test_private_camera_survives_kit_reset_and_continuity_override():
    node = shutil.which("node")
    if not node:
        pytest.skip("Node required")
    asset = (
        Path(__file__).resolve().parents[1] / "src/autoshorts/assets/isolated-camera.js"
    )
    code = r"""
const assert=require('node:assert/strict');
const three='/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs';
const T=require(three);
const K={camera:new T.PerspectiveCamera()},A=require(process.argv[1]).createAPI(K);
let count=0;
const track=A.create(proxy=>{count++;proxy.fov=44;return {aplicar(t){
assert.equal(proxy.fov,44);proxy.position.set(t,2,10);proxy.lookAt(0,1,0);return t;}}});
track.apply(1);const first=K.camera.position.toArray();K.camera.fov=38;
K.camera.position.set(99,99,99);
track.apply(2);assert.equal(K.camera.position.x,2);track.apply(1);assert.deepEqual(K.camera.position.toArray(),first);assert.equal(count,1);
assert.throws(()=>track.apply(NaN),/Invalid/);
"""
    subprocess.run([node, "-e", code, str(asset)], check=True, capture_output=True)

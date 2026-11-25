"""Camera and cue treatment for newly planned library episodes."""
import json
from pathlib import Path

from .library_archive import write_json
from .library_demonstration import AFTER, BEFORE, RESULT

MARKER = "visual-focus-v1.json"
ASSETS = Path(__file__).with_name("assets")


def enabled(out):
    if out is None:
        return False
    marker = Path(out) / MARKER
    if not marker.exists():
        return False
    if json.loads(marker.read_text()) != {"version": 1}:
        raise ValueError("Invalid visual focus checkpoint")
    return True


def prepare(out):
    if enabled(out):
        return True
    if any(Path(out).glob("writer-*.json")) or (Path(out) / "plan-written.json").exists():
        return False
    write_json(Path(out) / MARKER, {"version": 1})
    return True


def measurement_shots(shots, demonstration):
    if not demonstration or len(demonstration["states"]) != 2:
        return []
    return [
        shot["id"] for i, shot in enumerate(shots)
        if shot["action"] in (BEFORE, AFTER, RESULT) or (i == 0 and demonstration.get("cold_open"))
    ]


def instrument(scene, *, proof_camera=False):
    """Keep the original executor and change its compiled detail poses only."""
    helper = "window.AutoShortsVisualFocusV1"
    changes = (
        ("for(const [id,g]of Object.entries(b.targets))targets[id].union(bounds([g]));",
         f"for(const [id,g]of Object.entries(b.targets))targets[id].union("
         f"P.shots.some(s=>s.camera==='detalhe'&&s.target===id)?{helper}.bounds(g)??bounds([g]):bounds([g]));"),
        (":person?[.08,.18,.92,.66]:[.07,.23,.93,.65],tight=",
         f":person?[.08,.18,.92,.66]:{helper}.rect(s.camera),tight="),
        ("  const direction=", "  let direction="),
        ("wide?43:37;",
         f"wide?43:37;\n  direction={helper}.direction(s,targets[s.target],direction);"),
        (" window.LOGO=P.logo||null;card=K.cartaoSeguir(P.handle||P.channelName);",
         f" {helper}.lockComparison(P.shots,poses);\n window.LOGO=P.logo||null;card=K.cartaoSeguir(P.handle||P.channelName);"),
    )
    for anchor, replacement in changes:
        if scene.count(anchor) != 1:
            raise ValueError("Visual focus executor anchor changed: " + anchor[:65])
        scene = scene.replace(anchor, replacement, 1)
    if proof_camera:
        anchor = f" {helper}.lockComparison(P.shots,poses);"
        if scene.count(anchor) != 1:
            raise ValueError("Proof camera preparation anchor changed")
        scene = scene.replace(
            anchor, anchor + "\n window.AutoShortsProofCameraV1.prepare(shots,poses,targets,b.targets,adapter,V,K.camera);", 1,
        )
        scene = "\n;\n".join(
            ((ASSETS / "subject-visibility.js").read_text(), (ASSETS / "library-proof-camera-v1.js").read_text(), scene)
        )
    return (ASSETS / "library-visual-focus-v1.js").read_text() + "\n;\n" + scene


def attach(scene, shots, measurements):
    config = json.dumps({"shots": shots, "measurements": measurements}, ensure_ascii=True)
    return f"{scene}\n;\nwindow.AutoShortsVisualFocusV1.attach({config});\n"

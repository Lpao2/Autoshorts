"""Speech-timed emphasis for admitted native structural models."""
import json
from pathlib import Path

from .library_didactic_v2 import MARKER


# Match the admitted source bytes, including each model's control and arrow contract.
PROFILES = {
    "mp-m02121-pontes-v1.js@08badf2c8454dc462ab7ccf830b111c0b2949e8a5cd8a2e89f8e52c6c671ac5b": {
        "groups": ["esforcos"], "load": False,
    },
    "mp-m02122-edificios-v1.js@5601ab8d7ed530ef004083651cb4eff466b88a4983bc7c60602a8d5b536b3107": {
        "groups": ["esforcos"], "load": True,
    },
    "mp-m02123-fundacoes-v1.js@94f46fc43526a6234e3e6f33ea78ecef50f7e00fc6122004720ce7b65626333d": {
        "groups": ["esforcos"], "load": True,
    },
    "mp-m02124-vigas-v1.js@6360e4ce0bc02bd3c6ec24f3b35a9148712a23e660bc257f33cb2502d83ad0e9": {
        "groups": ["cargas", "reacoes"], "load": True,
    },
}


def enabled(ai):
    marker = Path(ai) / MARKER if ai else None
    return bool(marker and marker.is_file()
                and json.loads(marker.read_text()).get("part_motion_version") == 1)


def profile(descriptor, demonstration=None):
    if demonstration:
        return None
    return PROFILES.get(descriptor.get("expanded_model_id"))


def instrument(bundle):
    anchor = "atualizar:t=>a.atualizar(t)"
    if bundle.count(anchor) != 1:
        raise ValueError("Structural motion bridge anchor changed")
    return bundle.replace(anchor, "atualizar:t=>window.AutoShortsPartMotionV1.update(a,t)", 1)


def attach(scene, shots, motion):
    config = json.dumps(dict(motion, shots=shots), ensure_ascii=True, allow_nan=False)
    js = Path(__file__).with_name("assets") / "library-part-motion-v1.js"
    return scene + "\n;\n" + js.read_text().replace("__PART_MOTION_CONFIG__", config)

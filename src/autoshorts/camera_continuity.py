"""Install the opt-in future-episode camera continuity layer."""

from pathlib import Path

ASSET = Path(__file__).with_name("assets") / "camera-continuity.js"
NAME = "autoshorts-camera-continuity-v1.js"


def install(machine):
    target = machine / "canal/pecas" / NAME
    target.parent.mkdir(parents=True, exist_ok=True)
    content = ASSET.read_bytes()
    if not target.is_file() or target.read_bytes() != content:
        tmp = target.with_suffix(".part")
        tmp.write_bytes(content)
        tmp.replace(target)
    return target

"""Small, explicit operating profile for the existing library pipeline."""
import json
import subprocess
import os
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

CONFIG = Path(__file__).resolve().parents[2] / "config/production/library-runtime.json"


@dataclass(frozen=True)
class EpisodeLength:
    duration: tuple[int, int]
    shots: tuple[int, int]
    words: tuple[int, int]


STANDARD_LENGTH = EpisodeLength((100, 120), (9, 14), (235, 285))
COMPACT_LENGTH = EpisodeLength((55, 75), (5, 8), (150, 190))
FLEXIBLE_LENGTH = EpisodeLength((55, 120), (5, 14), (150, 285))
EXTENDED_LENGTH = EpisodeLength((90, 120), (6, 14), (250, 305))
BRIEF_LENGTH = EpisodeLength((45, 65), (4, 6), (115, 160))
MEDIUM_LENGTH = EpisodeLength((65, 90), (5, 8), (170, 225))
# Natural-speech seconds; run_native divides by the delivery tempo, so at 1.2x the
# finished episode lands between 100 and 180 seconds (the Shorts limit; aim: 2:30-3:00).
# The user prefers a well-explained episode to a forced short one: up to 600 words.
LONG_LENGTH = EpisodeLength((120, 216), (10, 16), (360, 600))


def episode_length(demonstration, editorial_format=None, *, writing_version=0):
    if editorial_format == "long":
        return LONG_LENGTH
    steps = (demonstration or {}).get("steps")
    if writing_version == 5 and steps:
        # The question, opening result, and conclusion surround the verified
        # stages; leave one additional shot for a genuinely new comparison.
        return EpisodeLength((75, 115), (len(steps) + 3, len(steps) + 4), (195, 260))
    if editorial_format == "brief":
        return BRIEF_LENGTH
    if editorial_format == "medium":
        return MEDIUM_LENGTH
    if editorial_format == "compact":
        return COMPACT_LENGTH
    if editorial_format == "standard":
        return FLEXIBLE_LENGTH
    if editorial_format == "extended":
        return EXTENDED_LENGTH
    if editorial_format is not None:
        raise ValueError("Unknown editorial duration")
    return COMPACT_LENGTH if demonstration and demonstration.get("compact") is True else STANDARD_LENGTH


def settings():
    value = json.loads(CONFIG.read_text())
    if value.get("profile") not in {"stable-native", "expanded"}:
        raise ValueError("Unknown library runtime profile")
    if type(value.get("expanded_automatic")) is not bool or type(value.get("require_hardware_webgl")) is not bool:
        raise ValueError("Invalid library runtime switches")
    return value


def require_renderer(graphics):
    if not settings()["require_hardware_webgl"]:
        return
    renderer = str(graphics.get("renderer", "")).lower()
    if not renderer or any(s in renderer for s in ["swiftshader", "llvmpipe", "softpipe", "software", "basic render"]):
        raise RuntimeError("Hardware WebGL is required; CPU/software renderer refused")
    if not any(s in renderer for s in ["amd", "radeon", "nvidia", "intel", "apple", "mali", "adreno"]):
        raise RuntimeError("Hardware WebGL identity is not confirmed")


def auto_schedule_deadline():
    value = os.environ.get("AUTOSHORTS_3D_AUTO_SCHEDULE_UNTIL")
    if not value:
        return None
    deadline = datetime.fromisoformat(value)
    if deadline.utcoffset() is None:
        raise ValueError("Automatic scheduling deadline needs a timezone")
    return deadline


def auto_schedule_enabled(*, now=None):
    if os.environ.get("AUTOSHORTS_3D_AUTO_SCHEDULE") != "1":
        return False
    deadline = auto_schedule_deadline()
    return deadline is None or (now or datetime.now(UTC)) < deadline


def review_previews_enabled():
    return settings().get("human_review_preview") is True


def human_review_preview():
    return review_previews_enabled() and not auto_schedule_enabled()


def requires_local_review(run):
    return run.get("preview_only") is True and bool(run.get("warnings"))


def preview_warnings(review, duration, preview, *, duration_range=STANDARD_LENGTH.duration,
                     fixed_assembly_camera=False):
    warnings = []
    if "RESULTADO: APROVADO" not in review and not fixed_assembly_camera:
        if not preview:
            raise RuntimeError("Native visual review requires correction")
        warnings.append("visual_review_requires_correction")
    if not isinstance(duration, (int, float)) or not 0 < duration <= 600:
        raise RuntimeError("Invalid timeline duration")
    if not duration_range[0] <= duration <= duration_range[1]:
        if not preview:
            raise RuntimeError(f"Natural narration duration outside target: {duration:.3f}s")
        warnings.append(f"duration_outside_target:{duration:.3f}s")
    return warnings


def probe_renderer(machine):
    script = Path(__file__).with_name("assets") / "hardware-renderer-check.cjs"
    result = subprocess.run(["node", str(script), str(machine)], check=True, capture_output=True, text=True, timeout=120)
    graphics = json.loads(result.stdout)
    require_renderer(graphics)
    return graphics

"""Shot targets the camera could not see, measured by the review render.

The review hook (assets/library-cover-render.cjs) renders every detail/whole shot twice and measures how much of
its target is really visible: objects in front count, covers faded by the x-ray do not (subject-visibility.js).
It writes testes/library-target-visibility.json. A hidden target turns into a preview warning, so the episode
waits for a person instead of being accepted automatically.
"""
import json
from pathlib import Path

REPORT = "testes/library-target-visibility.json"


def hidden_targets(episode):
    """Shot ids whose target stayed hidden (less than 15% visible) at both measured moments."""
    try:
        report = json.loads((Path(episode) / REPORT).read_text())
    except (OSError, ValueError):
        return []
    return [
        item["shot"] for item in report.get("targets", [])
        if isinstance(item, dict) and item.get("reason") == "occluded" and isinstance(item.get("shot"), str)
    ]

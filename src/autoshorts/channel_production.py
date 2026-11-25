"""Versioned per-channel production settings; no external services are invoked."""

from __future__ import annotations

import argparse
import json
import math
from dataclasses import asdict, dataclass, field, fields, replace
from pathlib import Path


@dataclass(frozen=True)
class VoiceSettings:
    narrator: str = "default"
    engine: str = "chatterbox"
    preset: str = "natural"
    speed: float = 1.0
    reference_audio: str | None = None
    exaggeration: float = 0.5
    temperature: float = 0.8
    cfg_weight: float = 0.5
    fallback: str = "none"

    def __post_init__(self):
        if self.engine not in {"chatterbox", "kokoro"} or self.fallback not in {
            "none",
            "kokoro",
        }:
            raise ValueError("Production voice requires a local engine/fallback.")
        if self.preset not in {"natural", "moderate", "expressive", "custom"}:
            raise ValueError("Invalid voice preset.")
        for name, low, high in [
            ("speed", 0.8, 1.2),
            ("exaggeration", 0, 2),
            ("temperature", 0.05, 2),
            ("cfg_weight", 0, 1),
        ]:
            value = getattr(self, name)
            if (
                type(value) not in (int, float)
                or not math.isfinite(value)
                or not low <= value <= high
            ):
                raise ValueError(f"Invalid {name}.")
        if not isinstance(self.narrator, str) or not self.narrator.strip():
            raise ValueError("Narrator is required.")
        if self.reference_audio is not None and (
            not isinstance(self.reference_audio, str)
            or not Path(self.reference_audio).is_absolute()
        ):
            raise ValueError("reference_audio must be an absolute worker path.")


@dataclass(frozen=True)
class ProductionBudget:
    currency: str = "USD"
    gemini_per_video: float | None = 0
    script_per_video: float = 0
    daily_total: float | None = 0
    script_input_tokens: int = 0
    script_output_tokens: int = 0

    def __post_init__(self):
        if self.currency != "USD":
            raise ValueError("Budget currency must be USD.")
        for name in ("gemini_per_video", "script_per_video", "daily_total"):
            value = getattr(self, name)
            if name in {"gemini_per_video", "daily_total"} and value is None:
                continue
            if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
                raise ValueError(f"Invalid budget {name}.")
        for name in ("script_input_tokens", "script_output_tokens"):
            if type(getattr(self, name)) is not int or getattr(self, name) < 0:
                raise ValueError(f"Invalid token limit {name}.")


@dataclass(frozen=True)
class ChannelProduction:
    schema_version: int = 1
    enabled: bool = False
    description: str = ""
    editorial_line: str = ""
    audience: str = ""
    language: str = "pt-BR"
    duration_seconds: int = 60
    videos_per_week: int = 1
    recipes: tuple[str, ...] = ()
    review_policy: str = "human"
    voice: VoiceSettings = field(default_factory=VoiceSettings)
    budget: ProductionBudget = field(default_factory=ProductionBudget)

    def __post_init__(self):
        if type(self.schema_version) is not int or self.schema_version != 1:
            raise ValueError("Unsupported channel production schema.")
        if type(self.enabled) is not bool:
            raise ValueError("enabled must be boolean.")
        if (
            type(self.duration_seconds) is not int
            or not 5 <= self.duration_seconds <= 180
        ):
            raise ValueError("duration_seconds must be 5..180.")
        if type(self.videos_per_week) is not int or not 1 <= self.videos_per_week <= 21:
            raise ValueError("videos_per_week must be 1..21.")
        if self.review_policy not in {"human", "automatic_after_validation"}:
            raise ValueError("Invalid review policy.")
        for name in ("description", "editorial_line", "audience", "language"):
            if not isinstance(getattr(self, name), str):
                raise ValueError(f"{name} must be text.")
        if not self.language.strip():
            raise ValueError("language is required.")
        if (
            not isinstance(self.recipes, tuple)
            or any(not isinstance(r, str) or not r.strip() for r in self.recipes)
            or len(set(self.recipes)) != len(self.recipes)
        ):
            raise ValueError("recipes must contain unique nonempty IDs.")
        if self.enabled and (
            not self.recipes
            or not self.description.strip()
            or not self.editorial_line.strip()
            or not self.audience.strip()
        ):
            raise ValueError(
                "Enabled production requires editorial context and recipes."
            )


def _construct(cls, value):
    if not isinstance(value, dict) or set(value) - {f.name for f in fields(cls)}:
        raise ValueError(f"Invalid or unknown {cls.__name__} settings.")
    return cls(**value)


def production_from_dict(value):
    if value is None:
        return ChannelProduction()
    if not isinstance(value, dict):
        raise ValueError("production_profile must be an object.")
    data = dict(value)
    data["voice"] = _construct(VoiceSettings, data.get("voice", {}))
    data["budget"] = _construct(ProductionBudget, data.get("budget", {}))
    if "recipes" in data:
        if not isinstance(data["recipes"], list):
            raise ValueError("recipes must be a JSON array.")
        data["recipes"] = tuple(data["recipes"])
    return _construct(ChannelProduction, data)


def production_to_dict(profile):
    data = asdict(profile)
    data["recipes"] = list(profile.recipes)
    return data


def main():
    from autoshorts.automation_store import AutomationStore

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True)
    parser.add_argument("--channel", required=True, help="Existing channel UUID")
    parser.add_argument(
        "--apply", type=Path, help="Validated production profile JSON; omit to inspect"
    )
    args = parser.parse_args()
    store = AutomationStore(args.config)
    config = store.load()
    matches = [
        (t, c)
        for t in config.themes
        for c in t.channels
        if c.channel_id == args.channel
    ]
    if len(matches) != 1:
        parser.error("Unknown channel UUID")
    theme, channel = matches[0]
    if args.apply:
        profile = production_from_dict(json.loads(args.apply.read_text()))
        updated = replace(
            theme,
            channels=tuple(
                replace(c, production_profile=profile)
                if c.channel_id == channel.channel_id
                else c
                for c in theme.channels
            ),
        )
        config = store.save(
            replace(
                config,
                themes=tuple(
                    updated if t.theme_id == theme.theme_id else t
                    for t in config.themes
                ),
            )
        )
        channel = next(
            c for t in config.themes for c in t.channels if c.channel_id == args.channel
        )
    print(
        json.dumps(
            {
                "channel_id": channel.channel_id,
                "name": channel.name,
                "production_profile": production_to_dict(channel.production_profile),
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()

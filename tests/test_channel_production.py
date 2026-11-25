import json
import subprocess
import sys
from dataclasses import replace
from pathlib import Path

import pytest

from autoshorts.automation_config import (
    AutomationConfig,
    PublishingChannel,
    ThemeProfile,
)
from autoshorts.automation_store import AutomationStore
from autoshorts.channel_production import production_from_dict, production_to_dict

EXAMPLE = Path(__file__).resolve().parents[1] / "config/production/engenharia-3d.json"


def test_legacy_and_profile_roundtrip(tmp_path):
    store = AutomationStore(tmp_path / "automation.json")
    channel = PublishingChannel("channel-1", "Engenharia", 1)
    config = AutomationConfig((ThemeProfile("3D", "", (), "3d", channels=(channel,)),))
    store.save(config)
    raw = json.loads(store.path.read_text())
    del raw["themes"][0]["channels"][0]["production_profile"]
    store.path.write_text(json.dumps(raw))
    loaded = store.load()
    assert not loaded.themes[0].channels[0].production_profile.enabled
    profile = production_from_dict(json.loads(EXAMPLE.read_text()))
    updated = replace(channel, production_profile=profile)
    store.save(
        replace(config, themes=(replace(config.themes[0], channels=(updated,)),))
    )
    assert store.load().themes[0].channels[0] == updated
    assert updated.posting_policy == channel.posting_policy


@pytest.mark.parametrize(
    "patch",
    [
        {"schema_version": 2},
        {"enabled": "false"},
        {"duration_seconds": 0},
        {"videos_per_week": True},
        {"recipes": ["a", "a"]},
        {"recipes": "a"},
        {"review_policy": "skip"},
        {"voice": {"engine": "elevenlabs"}},
        {"voice": {"speed": float("nan")}},
        {"voice": {"fallback": "elevenlabs"}},
        {"budget": {"daily_total": -1}},
        {"budget": {"script_input_tokens": 1.5}},
        {"budget": {"daily_total": float("inf")}},
        {"enabled": True},
        {"typo": 1},
    ],
)
def test_invalid_configuration(patch):
    with pytest.raises(ValueError):
        production_from_dict(patch)


def test_cli_applies_only_selected_channel(tmp_path):
    store = AutomationStore(tmp_path / "automation.json")
    a, b = PublishingChannel("a", "A", 1), PublishingChannel("b", "B", 2)
    store.save(AutomationConfig((ThemeProfile("3D", "", (), "3d", channels=(a, b)),)))
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "autoshorts.channel_production",
            "--config",
            str(store.path),
            "--channel",
            "a",
            "--apply",
            str(EXAMPLE),
        ],
        capture_output=True,
        text=True,
    )
    assert result.returncode == 0, result.stderr
    channels = store.load().themes[0].channels
    assert channels[1] == b
    assert production_to_dict(channels[0].production_profile) == json.loads(
        EXAMPLE.read_text()
    )

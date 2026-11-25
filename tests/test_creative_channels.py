import copy
import json
from dataclasses import asdict

import pytest
from test_creative_episode import episode

from autoshorts.channel_production import ChannelProduction
from autoshorts.creative_channels import ENGINEERING, resolve
from autoshorts.creative_episode import materialize


def channel(id="construction", name="Construção em 3D", account="google-b"):
    return dict(
        channel_id=id,
        name=name,
        youtube_channel_id="UC-" + id,
        google_identity_id=account,
        enabled=True,
        category_id="27",
        category_name="Education",
        editorial=dict(
            tone="didático",
            prompt_append="Explique as etapas de uma obra.",
            headline_style="pergunta",
        ),
        production=asdict(ChannelProduction()),
        theme="Construção",
        theme_prompt="Obras",
        visual=dict(palette=dict(accent="#ed7010")),
    )


@pytest.mark.parametrize(
    "selector",
    ["construction", "Construção em 3D", "construcao-em-3d", "UC-construction"],
)
def test_aliases_resolve_same_destination(selector):
    assert resolve(selector, [channel()])["channel_id"] == "construction"


def test_account_identity_and_style_are_channel_specific():
    a = resolve("construcao-em-3d", [channel()])
    b = resolve("engineering", [channel("engineering", "Engenharia em 3D", "google-a")])
    assert a["google_identity_id"] != b["google_identity_id"]
    assert a["handle"] == "Construção em 3D"
    assert a["editorial"]["theme_prompt"] == "Obras"
    assert a["logo_data_url"] is None


@pytest.mark.parametrize("change", ["disabled", "unbound", "ambiguous"])
def test_invalid_target_fails_closed(change):
    c = channel()
    channels = [c]
    if change == "disabled":
        c["enabled"] = False
    elif change == "unbound":
        c["youtube_channel_id"] = None
    else:
        channels.append(copy.deepcopy(c))
    with pytest.raises(ValueError):
        resolve("construction", channels)


@pytest.mark.parametrize(
    "override",
    [
        dict(channel_id="wrong"),
        dict(voice=dict(motor="elevenlabs")),
        dict(voice=dict(fallback="elevenlabs")),
        dict(voice=dict(temperature=7)),
        dict(voice=dict(referencia="../secret")),
        dict(music=dict(arquivo="../bad", ganho=0.1)),
        dict(max_speedup=2),
        dict(color="red"),
    ],
)
def test_profile_cannot_redirect_or_charge_cloud_voice(override):
    with pytest.raises(ValueError):
        resolve(
            "construction",
            [channel()],
            dict(schema_version=1, channels=dict(construction=override)),
        )


def test_materialize_keeps_channel_identity_and_local_voice(tmp_path):
    profile = resolve(
        "construction",
        [channel()],
        dict(
            schema_version=1,
            channels=dict(
                construction=dict(
                    narrator="obra",
                    color="#ff9900",
                    handle="@Obras3D",
                    visual_direction="Canteiro iluminado; personagem com capacete.",
                    voice=dict(motor="kokoro", id="pm_alex"),
                    music=dict(arquivo="trilha", ganho=0.12),
                )
            ),
        ),
    )
    machine = tmp_path / "machine"
    (machine / "canal").mkdir(parents=True)
    (machine / "canal/vozes.json").write_text(
        json.dumps(dict(narradores=dict(obra=dict(motor="kokoro"))))
    )
    root = tmp_path / "episode"
    root.mkdir()
    materialize(root, machine, episode(), profile)
    script = json.loads((root / "roteiro.json").read_text())
    metadata = json.loads((root / "metadata.json").read_text())
    assert script["arroba"] == "@Obras3D" and script["cor"] == "#ff9900"
    assert script["canalAutoShorts"] == dict(
        version=1, channel_id="construction", logo=""
    )
    assert script["voz"]["motor"] == "kokoro" and script["voz"]["id"] == "pm_alex"
    assert (
        metadata["category_id"] == "27"
    )  # Selected channel category, never Engineering's category.
    assert (
        metadata["contains_synthetic_media"] and metadata["privacy_status"] == "private"
    )


def test_engineering_legacy_identity_is_preserved():
    c = channel(ENGINEERING, "Engenharia em 3D", "google-a")
    p = resolve("engenharia-em-3d", [c])
    assert p["handle"] == "@EngenhariaEm3D1" and p["color"] == "#2477d4"


def test_approved_brand_kit_supplies_handle_and_visual_direction():
    c = channel()
    c["brand"] = dict(
        handle="@ObraReal",
        description="Construção demonstrada",
        visual_direction="Canteiro com capacetes amarelos",
    )
    p = resolve("construction", [c])
    assert p["handle"] == "@ObraReal"
    assert p["visual_direction"] == c["brand"]["visual_direction"]
    assert p["editorial"]["description"] == c["brand"]["description"]


@pytest.mark.parametrize("status,matches", [("REVOKED", True), ("CONNECTED", False)])
def test_revoked_or_wrong_account_binding_rejected_before_paid_call(status, matches):
    c = channel()
    c.update(binding_status=status, binding_matches=matches)
    with pytest.raises(ValueError, match="credencial"):
        resolve("construction", [c])


def test_alias_retry_uses_same_job_and_frozen_profile(tmp_path, monkeypatch):
    from argparse import Namespace

    from autoshorts import creative_channels, creative_episode

    profile = resolve("construction", [channel()])
    monkeypatch.setattr(
        creative_channels, "load", lambda *a, **kw: copy.deepcopy(profile)
    )
    monkeypatch.setattr(creative_episode, "context", lambda *a, **kw: json.dumps(a[-1]))
    machine = tmp_path / "machine"
    (machine / "videos").mkdir(parents=True)
    args = Namespace(
        machine=machine,
        canal="construcao-em-3d",
        tema="Como uma viga funciona?",
        revision="1",
        model="test",
        prepare_only=True,
    )
    # Identity/frozen-profile fixture has no installed visual assets.
    from autoshorts import visual_asset_hook

    monkeypatch.setattr(
        visual_asset_hook, "prepare_and_append", lambda prompt, **kw: prompt
    )
    first = creative_episode.run(args)
    profile["color"] = "#00ff00"
    args.canal = "UC-construction"
    second = creative_episode.run(args)
    assert first == second
    assert (
        json.loads((first / "testes/channel-profile.json").read_text())["color"]
        == "#ed7010"
    )
    assert json.loads((first / "testes/context.txt").read_text())["color"] == "#ed7010"


def test_default_narrator_honors_explicit_kokoro_engine(tmp_path):
    from autoshorts.creative_episode import production_voice

    c = channel()
    c["production"]["voice"]["engine"] = "kokoro"
    p = resolve("construction", [c])
    machine = tmp_path / "machine"
    (machine / "canal").mkdir(parents=True)
    (machine / "canal/vozes.json").write_text(
        json.dumps(
            dict(
                narradores={
                    "engenharia-expressiva-aprovada-v1": dict(
                        motor="chatterbox",
                        id="old-reference",
                        referencia="old-reference",
                    )
                }
            )
        )
    )
    voice = production_voice(machine, p)
    assert voice["motor"] == "kokoro" and voice["id"] == "pm_alex"
    assert "referencia" not in voice


def test_missing_market_profile_stops_generation():
    c = channel()
    c["category_id"] = None
    with pytest.raises(ValueError, match="categoria"):
        resolve("construction", [c])


def test_original_3d_profile_does_not_inherit_legacy_cut_instructions():
    c = channel()
    c["theme"] = "LEGACY_RELIGION_THEME"
    c["theme_prompt"] = "LEGACY_RELIGION_PROMPT"
    c["editorial"] = dict(
        prompt_append="LEGACY_AI_APPEND",
        tone="LEGACY_COMEDY",
        headline_style="LEGACY_VIRAL",
    )
    c["production"].update(
        recipes=["original-3d"],
        editorial_line="Approved construction instructions",
        description="Building mechanisms",
        audience="Curious Brazilian adults",
    )
    before = copy.deepcopy(c)
    profile = resolve(c["channel_id"], [c])
    serialized = json.dumps(profile["editorial"])
    assert "LEGACY_" not in serialized
    assert (
        profile["editorial"]["editorial_line"] == "Approved construction instructions"
    )
    assert profile["editorial"]["theme"] == c["name"]
    assert c == before


def test_category_can_be_selected_per_worker_without_changing_cut_theme():
    c = channel()
    c["category_id"] = None
    c["category_name"] = None
    p = resolve(
        c["channel_id"],
        [c],
        dict(
            schema_version=1,
            channels={
                c["channel_id"]: dict(category_id="27", category_name="Education")
            },
        ),
    )
    assert p["category_id"] == "27" and c["category_id"] is None
    with pytest.raises(ValueError):
        resolve(
            c["channel_id"],
            [c],
            dict(
                schema_version=1,
                channels={
                    c["channel_id"]: dict(category_id="bad", category_name="Wrong")
                },
            ),
        )


def test_original_3d_requires_dedicated_editorial_context():
    c = channel()
    c["production"]["recipes"] = ["original-3d"]
    with pytest.raises(ValueError, match="editorial"):
        resolve(c["channel_id"], [c])

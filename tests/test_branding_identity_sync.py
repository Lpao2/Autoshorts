import copy
import json
from dataclasses import replace

import pytest
from test_youtube_publishing import configured_service

from autoshorts import branding_identity_sync as sync
from autoshorts.automation_store import AutomationStore


@pytest.fixture
def setup_sync(tmp_path):
    service, state, channel, _, _, _, _ = configured_service(tmp_path / "service")
    config = replace(
        service.config,
        themes=tuple(
            replace(
                t,
                channels=tuple(
                    replace(c, youtube_channel_id="UC-A", enabled=False)
                    for c in t.channels
                ),
            )
            for t in service.config.themes
        ),
    )
    path = tmp_path / "config.json"
    AutomationStore(path).save(config)
    state.set_scheduler_channel_paused(channel.channel_id, True)
    record = dict(
        channel_id=channel.channel_id,
        youtube_id="UC-A",
        account="google-a",
        name="Motor Aberto",
        handle="motorabertooficial1",
    )
    yield path, tmp_path / "service/state.db", record, tmp_path / "backup", state
    state.close()


def test_plan_is_read_only(setup_sync):
    path, db, record, backup, state = setup_sync
    before = path.read_bytes()
    protected = sync.protected(state.connection, [record])
    result = sync.synchronize(path, db, [record], backup)
    assert result["status"] == "PLAN" and result["kit_changes"] == 1
    assert path.read_bytes() == before and not backup.exists()
    assert sync.protected(state.connection, [record]) == protected


def test_apply_versions_metadata_and_preserves_everything_else(setup_sync):
    path, db, record, backup, state = setup_sync
    before = json.loads(path.read_text())
    old_kit = state.get_approved_brand_kit(record["channel_id"])
    protected = sync.protected(state.connection, [record])
    result = sync.synchronize(path, db, [record], backup, apply=True)
    after = json.loads(path.read_text())
    expected = copy.deepcopy(before)
    c = expected["themes"][0]["channels"][0]
    c["name"] = record["name"]
    c["youtube_channel_title"] = record["name"]
    assert after == expected
    kit = state.get_approved_brand_kit(record["channel_id"])
    assert kit.public_name == record["name"] and kit.handle == "@motorabertooficial1"
    assert kit.version == old_kit.version + 1
    assert (
        kit.description == old_kit.description
        and kit.visual_direction == old_kit.visual_direction
    )
    assert kit.source_plan_id == old_kit.source_plan_id
    assert sync.protected(state.connection, [record]) == protected
    assert (backup / "config-before.json").exists() and (
        backup / "state-before.db"
    ).exists()
    assert result["protected_tables_unchanged"]


def test_repeat_does_not_create_another_brand_version(setup_sync):
    path, db, record, backup, state = setup_sync
    sync.synchronize(path, db, [record], backup, apply=True)
    version = state.get_approved_brand_kit(record["channel_id"]).version
    before = path.read_bytes()
    assert (
        sync.synchronize(path, db, [record], backup, apply=True)["status"]
        == "NO_CHANGES"
    )
    assert state.get_approved_brand_kit(record["channel_id"]).version == version
    assert path.read_bytes() == before


@pytest.mark.parametrize(
    "field,value", [("youtube_id", "UC-OTHER"), ("account", "google-z")]
)
def test_wrong_identity_is_rejected_before_any_write(setup_sync, field, value):
    path, db, record, backup, state = setup_sync
    before = path.read_bytes()
    record[field] = value
    with pytest.raises(ValueError):
        sync.synchronize(path, db, [record], backup, apply=True)
    assert path.read_bytes() == before and not backup.exists()


def test_registry_changes_only_selected_handles():
    before = {
        "schema_version": 1,
        "channels": {
            "selected": {"voice": {"seed": 42}, "handle": "@old"},
            "reserve": {"handle": "@preserved"},
        },
    }
    record = dict(channel_id="selected", handle="newnameoficial1")
    after, changes = sync.patch_registry(before, [record])
    assert after["channels"]["selected"] == {
        "voice": {"seed": 42},
        "handle": "@newnameoficial1",
    }
    assert after["channels"]["reserve"] == before["channels"]["reserve"]
    assert len(changes) == 1
    assert sync.patch_registry(after, [record])[1] == []


def test_config_failure_rolls_back_db(setup_sync, monkeypatch):
    path, db, record, backup, state = setup_sync
    before = path.read_bytes()
    kit = state.get_approved_brand_kit(record["channel_id"])

    def fail(*args, **kwargs):
        raise OSError("disk failure")

    monkeypatch.setattr(sync, "atomic_bytes", fail)
    with pytest.raises(OSError):
        sync.synchronize(path, db, [record], backup, apply=True)
    assert state.get_approved_brand_kit(record["channel_id"]).version == kit.version
    assert path.read_bytes() == before


def test_pilot_is_not_allowed():
    with pytest.raises(ValueError, match="Pilot"):
        sync.patch_config(
            {"themes": []},
            [dict(channel_id="pilot", youtube_id="UCnPVVz0pFpN0qSJc7mSrr5Q")],
        )


def test_local_missing_kit_does_not_invent_editorial_data(setup_sync):
    path, db, record, backup, state = setup_sync
    state.connection.execute(
        "delete from channel_brand_kits where publishing_channel_id=?",
        (record["channel_id"],),
    )
    state.connection.commit()
    with pytest.raises(ValueError):
        sync.synchronize(path, db, [record], backup, apply=True)
    result = sync.synchronize(
        path, db, [record], backup, apply=True, allow_missing_kits=True
    )
    assert result["missing_approved_kits"] == 1
    assert state.get_approved_brand_kit(record["channel_id"]) is None
    assert (
        json.loads(path.read_text())["themes"][0]["channels"][0]["name"]
        == record["name"]
    )


def test_youtube_display_case_is_normalized_for_model_and_worker(setup_sync):
    path, db, record, backup, state = setup_sync
    record["handle"] = "MotorAbertoOficial1"
    sync.synchronize(path, db, [record], backup, apply=True)
    kit = state.get_approved_brand_kit(record["channel_id"])
    assert kit.handle == "@motorabertooficial1"
    registry, _ = sync.patch_registry({"schema_version": 1, "channels": {}}, [record])
    assert registry["channels"][record["channel_id"]]["handle"] == kit.handle

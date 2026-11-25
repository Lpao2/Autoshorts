import copy
import json

import pytest
from test_branding_identity_sync import setup_sync as setup_sync

from autoshorts import production_profile_setup as module
from autoshorts.branding_identity_sync import protected, synchronize


@pytest.fixture
def configured(setup_sync):
    path, db, identity, backup, state = setup_sync
    synchronize(path, db, [identity], backup, apply=True)
    config = json.loads(path.read_text())
    c = config["themes"][0]["channels"][0]
    production = copy.deepcopy(c["production_profile"])
    production.update(
        enabled=False,
        description="New approved description",
        editorial_line="Full approved instructions",
        audience="Curious adults",
        recipes=["original-3d"],
        review_policy="human",
    )
    r = dict(
        identity,
        new_profile=True,
        production=production,
        editorial=dict(
            prompt_append="3D only", tone="didactic", headline_style="question"
        ),
        accent="#0088cc",
        visual_direction="Approved machinery scenes",
    )
    return path, db, r, backup.parent / "profiles-backup", state


def test_plan_has_no_side_effects(configured):
    path, db, r, backup, state = configured
    before = path.read_bytes()
    plan = module.apply_profiles(path, db, [r], backup)
    assert plan["status"] == "PLAN" and plan["kit_changes"] == 1
    assert path.read_bytes() == before and not backup.exists()


def test_apply_changes_only_requested_profile_fields_and_preserves_jobs(configured):
    path, db, r, backup, state = configured
    before = json.loads(path.read_text())
    guard = protected(state.connection, [r])
    old_kit = state.get_approved_brand_kit(r["channel_id"])
    result = module.apply_profiles(path, db, [r], backup, apply=True)
    expected = copy.deepcopy(before)
    c = expected["themes"][0]["channels"][0]
    c.update(production_profile=r["production"], editorial_profile=r["editorial"])
    c["visual_profile"]["palette"]["accent"] = r["accent"]
    assert json.loads(path.read_text()) == expected
    assert protected(state.connection, [r]) == guard
    kit = state.get_approved_brand_kit(r["channel_id"])
    assert (
        kit.description == r["production"]["description"]
        and kit.visual_direction == r["visual_direction"]
    )
    assert kit.version == old_kit.version + 1 and kit.handle == old_kit.handle
    assert kit.source_plan_id == old_kit.source_plan_id
    assert (
        result["protected_tables_unchanged"] and (backup / "state-before.db").exists()
    )
    assert not c["production_profile"]["enabled"]


def test_repeat_is_idempotent(configured):
    path, db, r, backup, state = configured
    module.apply_profiles(path, db, [r], backup, apply=True)
    version = state.get_approved_brand_kit(r["channel_id"]).version
    assert (
        module.apply_profiles(path, db, [r], backup, apply=True)["status"]
        == "NO_CHANGES"
    )
    assert state.get_approved_brand_kit(r["channel_id"]).version == version


def test_enabling_automatic_generation_is_rejected(configured):
    path, db, r, backup, state = configured
    r["production"]["enabled"] = True
    with pytest.raises(ValueError, match="activate"):
        module.apply_profiles(path, db, [r], backup, apply=True)
    assert not backup.exists()


def test_wrong_account_fails_before_writes(configured):
    path, db, r, backup, state = configured
    r["account"] = "other"
    with pytest.raises(ValueError):
        module.apply_profiles(path, db, [r], backup, apply=True)
    assert not backup.exists()


def test_failed_configuration_write_rolls_back_kit_version(configured, monkeypatch):
    path, db, r, backup, state = configured
    original = module.atomic_bytes
    before = path.read_bytes()
    version = state.get_approved_brand_kit(r["channel_id"]).version

    def fail_config(target, *a, **kw):
        if target == path:
            raise OSError("disk error")
        return original(target, *a, **kw)

    monkeypatch.setattr(module, "atomic_bytes", fail_config)
    with pytest.raises(OSError):
        module.apply_profiles(path, db, [r], backup, apply=True)
    assert (
        path.read_bytes() == before
        and state.get_approved_brand_kit(r["channel_id"]).version == version
    )


def test_existing_prepared_worker_keeps_logo_voice_and_colors():
    existing = dict(logo_data_url="existing", color="#123456", voice={"seed": 42})
    r = dict(new_profile=False, category_id="27", category_name="Education")
    result = module.worker_profile(existing, r, {})
    assert result == dict(existing, category_id="27", category_name="Education")
    assert existing == dict(
        logo_data_url="existing", color="#123456", voice={"seed": 42}
    )


def test_approved_assets_are_versioned_once_without_generation(configured, tmp_path):
    import hashlib

    path, db, r, backup, state = configured
    kit = state.get_approved_brand_kit(r["channel_id"])
    assets = state.brand_assets(kit.source_plan_id)
    old_paths = {str(a.file_path): a.file_path.read_bytes() for a in assets}
    for role in ["logo", "banner"]:
        old = next(a for a in assets if a.asset_type.value.lower() == role)
        target = tmp_path / (role + ".png")
        target.write_bytes(old.file_path.read_bytes() + b"new-approved-version")
        r[role + "_path"] = str(target)
        r[role + "_sha256"] = hashlib.sha256(target.read_bytes()).hexdigest()
    first = module.register_assets(state, [r])
    assert len(first) == 2 and all(x["changed"] for x in first)
    versions = [x["version"] for x in first]
    again = module.register_assets(state, [r])
    assert not any(x["changed"] for x in again)
    assert [x["version"] for x in again] == versions
    from pathlib import Path

    assert all(Path(p).read_bytes() == data for p, data in old_paths.items())

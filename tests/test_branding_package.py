import copy
import csv
import json

import pytest

from autoshorts import branding_package as module
from autoshorts.publishing_cli import main


@pytest.fixture
def inputs():
    names = ["PromptLab", "TeseDigital", "Rabisco Divertido"] + [
        f"Original {i}" for i in range(27)
    ]
    selection = [
        dict(channel_id=f"uuid-{i}", name=name, youtube_id="UC" + str(i).zfill(22))
        for i, name in enumerate(names)
    ]
    slugs = list(module.PENDING) + [f"identity-{i}" for i in range(16)]
    validation = dict(valid=True, errors=[], manifest_sha256="a" * 64, channels=[])
    snapshot = dict(
        collected_at="2026-11-05T14:00:00+00:00",
        catalog=[],
        public_catalog=[],
        channels=[],
        server_assets=[],
        config_unchanged=True,
        credential_files_unchanged=True,
        operational_metadata_unchanged=True,
    )
    for i, s in enumerate(selection):
        snapshot["catalog"].append(
            dict(channel_id=s["channel_id"], youtube_channel_id=s["youtube_id"])
        )
        snapshot["channels"].append(
            dict(
                channel_id=s["channel_id"],
                expected_youtube_id=s["youtube_id"],
                status="VERIFIED",
                blockers=[],
                google_identity_id="google-a",
                credential_ref=f"uuid-{i}.json",
                enabled=False,
                scheduler_paused=True,
                binding=dict(
                    youtube_channel_id=s["youtube_id"], google_identity_id="google-a"
                ),
                granted_scopes=["https://www.googleapis.com/auth/youtube"],
                remote=dict(
                    id=s["youtube_id"],
                    snippet=dict(title=s["name"]),
                    brandingSettings=dict(
                        channel=dict(description="preserve", country="BR")
                    ),
                ),
            )
        )
        if i < 19:
            validation["channels"].append(
                dict(
                    slug=slugs[i],
                    canal_existente=None if i < 3 else s["name"],
                    canal_novo=f"Brand {i}",
                    blockers=[],
                    youtube_channel_id=None,
                    assets={
                        k: dict(
                            valid=True,
                            relative_path=f"canais/{slugs[i]}/{k}.png",
                            path=f"/pkg/{slugs[i]}/{k}.png",
                            sha256=str(i).zfill(64),
                        )
                        for k in ("logo", "banner")
                    },
                )
            )
    return validation, selection, snapshot


def test_dry_run_proves_ids_keeps_pending_and_reserves_without_writes(inputs):
    validation, selection, snapshot = inputs
    originals = copy.deepcopy(inputs)
    plan = module.build_plan(*inputs)
    assert inputs == originals
    assert not plan["global_blockers"]
    assert len(plan["reserves"]) == 11
    assert (
        sum(r["mapping_status"] == "PENDENTE_APROVACAO" for r in plan["channels"]) == 3
    )
    assert all(not r["execution_authorized"] for r in plan["channels"])
    assert not plan["changes_applied"]
    assert (
        plan["channels"][0]["api_preview_template"]["brandingSettings"]["channel"][
            "description"
        ]
        == "preserve"
    )
    assert all(r["sync_required"] for r in plan["channels"])


@pytest.mark.parametrize(
    "case",
    [
        "actual_id",
        "binding_id",
        "identity",
        "enabled",
        "paused",
        "duplicate_id",
        "credential",
        "preservation",
        "collision",
        "package_id",
        "invalid_package",
    ],
)
def test_conflicts_block_preview(inputs, case):
    validation, selection, snapshot = inputs
    c = snapshot["channels"][0]
    if case == "actual_id":
        c["remote"]["id"] = "UCwrong"
    elif case == "binding_id":
        c["binding"]["youtube_channel_id"] = "UCwrong"
    elif case == "identity":
        c["binding"]["google_identity_id"] = "google-b"
    elif case == "enabled":
        c["enabled"] = True
    elif case == "paused":
        c["scheduler_paused"] = False
    elif case == "duplicate_id":
        snapshot["catalog"].append(copy.deepcopy(snapshot["catalog"][0]))
    elif case == "credential":
        snapshot["channels"][1]["credential_ref"] = c["credential_ref"]
    elif case == "preservation":
        snapshot["credential_files_unchanged"] = False
    elif case == "collision":
        snapshot["public_catalog"].append(
            dict(id="UCother", snippet=dict(title="Brand 0"))
        )
    elif case == "package_id":
        validation["channels"][0]["youtube_channel_id"] = "UCwrong"
    elif case == "invalid_package":
        validation["valid"] = False
    plan = module.build_plan(*inputs)
    assert plan["global_blockers"] or any(r["blockers"] for r in plan["channels"])


def test_pilot_requires_real_mapped_id_and_never_reserve(inputs):
    with pytest.raises(ValueError):
        module.build_plan(*inputs, only_channels=["uuid-0"])
    with pytest.raises(ValueError):
        module.build_plan(*inputs, only_channels=[inputs[1][-1]["youtube_id"]])
    selected = module.build_plan(*inputs, only_channels=[inputs[1][3]["youtube_id"]])
    assert len(selected["selected_preview"]) == 1 and len(selected["channels"]) == 19


def test_missing_scope_is_explicit_and_not_reauthenticated(inputs):
    inputs[2]["channels"][0]["granted_scopes"] = [
        "https://www.googleapis.com/auth/youtube.readonly"
    ]
    row = module.build_plan(*inputs)["channels"][0]
    assert not row["api_scope_ready"]
    assert "MANAGE_SCOPE_REAUTH_REQUIRED_FOR_API_WRITES" in row["warnings"]
    assert not row["execution_authorized"]


def test_server_assets_require_matching_hashes(inputs):
    v, s, snap = inputs
    assets = [a for c in v["channels"] for a in c["assets"].values()]
    snap["server_assets"] = [
        dict(
            root="/srv/staged",
            files=[
                dict(relative_path=a["relative_path"], sha256=a["sha256"])
                for a in assets
            ],
        )
    ]
    assert all(not r["sync_required"] for r in module.build_plan(*inputs)["channels"])
    snap["server_assets"][0]["files"][0]["sha256"] = "bad"
    assert module.build_plan(*inputs)["channels"][0]["sync_required"]


@pytest.fixture
def package(tmp_path, monkeypatch):
    # Byte placeholders exercise mapping/hash guards; the real package is decoded
    # through the existing ffmpeg validator in the live audit, without new imagery.
    root = tmp_path / "package"
    root.mkdir()
    channels = []
    for i in range(19):
        slug = f"identity-{i}"
        folder = root / "canais" / slug
        folder.mkdir(parents=True)
        hashes = {}
        for role in ("logo", "banner"):
            path = folder / f"{role}.png"
            path.write_bytes(f"placeholder-{i}-{role}".encode())
            hashes[role] = module.sha(path)
        channels.append(
            dict(
                lote="01",
                slug=slug,
                canal_existente=f"Old {i}",
                canal_novo=f"New {i}",
                status="PENDING",
                youtube_channel_id=None,
                logo=f"canais/{slug}/logo.png",
                banner=f"canais/{slug}/banner.png",
                sha256=hashes,
            )
        )
    (root / "branding-consolidado.json").write_text(
        json.dumps(dict(versao=1, canais=channels))
    )
    with (root / "mapeamento.csv").open("w", newline="") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "lote",
                "slug",
                "canal_existente",
                "canal_novo",
                "status",
                "youtube_channel_id",
            ],
        )
        writer.writeheader()
        for c in channels:
            writer.writerow({k: c[k] for k in writer.fieldnames})
    monkeypatch.setattr(
        module,
        "validate_brand_asset",
        lambda p, k: (1024, 1024) if k.value == "LOGO" else (2560, 1440),
    )
    return root


def test_package_hashes_and_csv_are_validated(package):
    assert module.validate_package(package)["valid"]
    p = package / "canais/identity-0/logo.png"
    p.write_bytes(b"changed")
    assert not module.validate_package(package)["valid"]


@pytest.mark.parametrize(
    "case",
    [
        "traversal",
        "symlink",
        "duplicate_slug",
        "duplicate_name",
        "csv",
        "extra",
        "size",
        "decode",
    ],
)
def test_package_rejects_corruption_and_conflicts(package, monkeypatch, case):
    path = package / "branding-consolidado.json"
    manifest = json.loads(path.read_text())
    if case == "traversal":
        manifest["canais"][0]["logo"] = "../outside.png"
    elif case == "symlink":
        p = package / "canais/identity-0/logo.png"
        p.unlink()
        p.symlink_to(package.parent / "outside.png")
    elif case == "duplicate_slug":
        manifest["canais"][1]["slug"] = manifest["canais"][0]["slug"]
    elif case == "duplicate_name":
        manifest["canais"][1]["canal_novo"] = manifest["canais"][0]["canal_novo"]
    elif case == "csv":
        manifest["canais"][0]["canal_existente"] = "Wrong"
    elif case == "extra":
        (package / "extra.png").write_bytes(b"extra")
    elif case == "size":
        p = package / "canais/identity-0/banner.png"
        p.write_bytes(b"0" * 6_000_001)
        manifest["canais"][0]["sha256"]["banner"] = module.sha(p)
    elif case == "decode":

        def invalid(*args):
            raise ValueError("Not decodable")

        monkeypatch.setattr(module, "validate_brand_asset", invalid)
    path.write_text(json.dumps(manifest))
    assert not module.validate_package(package)["valid"]


def test_cli_validation_never_opens_database_or_applies(package, tmp_path, monkeypatch):
    def prohibited(*a, **kw):
        raise AssertionError("Operational write attempted")

    monkeypatch.setattr("autoshorts.publishing_cli.StateStore", prohibited)
    monkeypatch.setattr(
        "autoshorts.youtube_branding.YouTubeBrandingService.apply", prohibited
    )
    args = [
        "branding-package-validate",
        "--package",
        str(package),
        "--output",
        str(tmp_path / "report"),
    ]
    assert main(args) == 0
    assert main(args) == 2  # Immutable report cannot be overwritten.
    assert not (tmp_path / "state.db").exists()


def test_output_inside_package_is_forbidden(package):
    assert (
        main(
            [
                "branding-package-validate",
                "--package",
                str(package),
                "--output",
                str(package / "report"),
            ]
        )
        == 2
    )


def test_preview_references_original_pngs_and_escapes_names(inputs):
    plan = module.build_plan(*inputs)
    plan["selected_preview"][0]["new_name"] = "<script>alert(1)</script>"
    page = module.preview_html(plan)
    assert "<script>" not in page
    assert "&lt;script&gt;" in page
    assert "file:///pkg/" in page
    assert page.count('class="banner"') == 19
    assert "PENDENTE_APROVACAO" in page


def test_full_offline_cli_backups_and_preview_never_touch_operational_state(
    inputs, tmp_path, monkeypatch
):
    validation, selection, snapshot = inputs
    snapshot.update(
        config_backup=dict(themes=[]), metadata_backup=dict(channel_bindings=[])
    )
    package = tmp_path / "pkg"
    package.mkdir()
    select = tmp_path / "selection.json"
    select.write_text(json.dumps(selection))
    snap = tmp_path / "snapshot.json"
    snap.write_text(json.dumps(snapshot))
    monkeypatch.setattr(module, "validate_package", lambda p: validation)

    def prohibited(*a, **kw):
        raise AssertionError("Operational mutation attempted")

    monkeypatch.setattr("autoshorts.publishing_cli.StateStore", prohibited)
    monkeypatch.setattr(
        "autoshorts.youtube_branding.YouTubeBrandingService.apply", prohibited
    )
    monkeypatch.setattr(module, "remote_snapshot", prohibited)
    output = tmp_path / "audit"
    assert (
        main(
            [
                "branding-package-dry-run",
                "--package",
                str(package),
                "--selection",
                str(select),
                "--snapshot",
                str(snap),
                "--output",
                str(output),
                "--channel",
                selection[3]["youtube_id"],
            ]
        )
        == 0
    )
    report = json.loads((output / "migration-plan.json").read_text())
    assert not report["changes_applied"]
    assert len(report["selected_preview"]) == 1
    assert (output / "backups/automation-config.json").exists()
    assert (output / "backups/channel-metadata.json").exists()
    assert (output / "preview.html").exists()
    assert not (tmp_path / "state.db").exists()


def test_title_drift_is_reported_without_renaming_or_rebinding(inputs):
    inputs[2]["channels"][0]["config_name"] = "PromptLab"
    inputs[2]["channels"][0]["remote"]["snippet"]["title"] = "Prompt Lab"
    plan = module.build_plan(*inputs)
    assert len(plan["name_differences"]) == 1
    assert plan["channels"][0]["youtube_channel_id"] == inputs[1][0]["youtube_id"]
    assert (
        "CURRENT_TITLE_DIFFERS_FROM_LOCAL_CONFIG_USE_REAL_ID"
        in plan["channels"][0]["warnings"]
    )
    assert not plan["channels"][0]["execution_authorized"]


def test_internal_preview_keeps_identity_pauses_and_policies(inputs):
    v, selection, snapshot = inputs
    original = selection[0]
    snapshot["config_backup"] = dict(
        themes=[
            dict(
                name="Old cuts",
                output_subdirectory="old-cuts",
                channels=[
                    dict(
                        channel_id=original["channel_id"],
                        name=original["name"],
                        enabled=False,
                        posting_policy=dict(timezone="America/Sao_Paulo"),
                        editorial_profile=dict(tone="old"),
                        production_profile=dict(enabled=False),
                    )
                ],
            )
        ]
    )
    snapshot["metadata_backup"] = dict(channel_brand_kits=[])
    frozen = copy.deepcopy(snapshot)
    row = module.build_plan(*inputs)["channels"][0]
    change = row["internal_preview"]
    assert (
        change["youtube_channel_id"]["before"]
        == change["youtube_channel_id"]["proposed"]
    )
    assert not change["enabled"]["proposed"] and change["scheduler_paused"]["proposed"]
    assert change["posting_policy"]["action"] == "PRESERVE"
    assert change["editorial_profile"]["proposed"] is None
    assert "OLD_CUT_THEME_REQUIRES_EXPLICIT_3D_EDITORIAL_MIGRATION" in row["warnings"]
    assert snapshot == frozen

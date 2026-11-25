import copy
import json
import shutil
from types import SimpleNamespace

import pytest
from test_branding_rollout import setup
from test_youtube_branding import Backend, _service

from autoshorts import branding_rollout as client
from autoshorts.branding_rollout_remote import (
    apply,
    checksum,
    reconcile,
    transfer_action,
)
from autoshorts.youtube_branding import (
    BrandingValidationPending,
    description_comparison,
)


@pytest.fixture(autouse=True)
def no_delays(monkeypatch):
    monkeypatch.setattr("autoshorts.youtube_branding.time.sleep", lambda _: None)


class Delayed(Backend):
    def __init__(self, old_reads=1, forever=False, unavailable=False):
        super().__init__()
        self.old_reads = old_reads
        self.pending = 0
        self.forever = forever
        self.unavailable = unavailable
        self.updated = False

    def update_branding(self, *args):
        if "image" not in args[2]:
            args = (
                args[0],
                args[1],
                {
                    **args[2],
                    "image": copy.deepcopy(self.remote["brandingSettings"]["image"]),
                },
            )
        value = super().update_branding(*args)
        self.updated = True
        self.pending = self.old_reads
        return value

    def get_channel(self, credentials):
        if self.updated and self.unavailable:
            raise TimeoutError("read interrupted")
        value = copy.deepcopy(self.remote)
        if self.updated and (self.forever or self.pending):
            self.pending = max(0, self.pending - 1)
            value["brandingSettings"]["channel"]["description"] = (
                "Old stale description"
            )
        return value


def test_immediate_and_delayed_description_validation(tmp_path):
    backend = Delayed(old_reads=1)
    target, state, channel = _service(tmp_path, backend=backend)
    checkpoints = []
    try:
        result = target.apply_banner_and_description(
            channel.channel_id,
            "Approved description",
            checkpoint=lambda s, v: checkpoints.append((s, v)),
        )
        assert result.banner_active and backend.uploads == len(backend.updates) == 1
        validation = checkpoints[-1][1]["validation"]
        assert len(validation["observations"]) == 2
        assert not validation["observations"][0]["description"]["matches"]
        assert validation["observations"][1]["description"]["matches"]
    finally:
        state.close()


@pytest.mark.parametrize("unavailable", [False, True])
def test_wrong_or_unavailable_description_never_succeeds(tmp_path, unavailable):
    backend = Delayed(forever=True, unavailable=unavailable)
    bundle, path, state, factory, _, _ = setup(tmp_path, backend)
    try:
        with pytest.raises(BrandingValidationPending):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        receipt = json.loads((bundle / "receipt.json").read_text())
        assert (
            receipt["stage"] == "NEEDS_RECONCILIATION" and not receipt["api_verified"]
        )
        assert receipt["banner_url"] and len(receipt["validation"]["observations"]) == 4
        assert not state.publications() and not state.scheduler_jobs()
        if not unavailable:
            assert receipt["validation"]["description"]["diff"]
        with pytest.raises((RuntimeError, TimeoutError)):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        assert backend.uploads == 1
    finally:
        state.close()


def test_formatting_only_is_allowed_but_content_not_changed():
    assert description_comparison(
        "A óptica\nLentes: 2.", " A o\u0301ptica\r\nLentes: 2.  \n"
    )["matches"]
    assert not description_comparison("Lentes: 2.", "Lentes: 3.")["matches"]
    assert not description_comparison("óptica", "optica")["matches"]
    assert not description_comparison("a b", "a  b")["matches"]


def test_lost_update_response_is_reconciled_without_second_write(tmp_path):
    class Lost(Backend):
        def update_branding(self, *args):
            super().update_branding(*args)
            raise TimeoutError("response lost after commit")

    backend = Lost()
    bundle, path, state, factory, _, _ = setup(tmp_path, backend)
    try:
        with pytest.raises(TimeoutError):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        assert (
            json.loads((bundle / "receipt.json").read_text())["stage"]
            == "UPDATE_STARTED"
        )
        recovered = reconcile(
            bundle,
            path,
            state,
            None,
            service_factory=factory,
            credential_loader=lambda *_: object(),
        )
        assert recovered["stage"] == "API_VERIFIED"
        assert recovered["next_safe_action"] == "RESUME_INTERNAL_CONFIGURATION_ONLY"
        result = apply(
            bundle, path, state, None, service_factory=factory, download=False
        )
        assert result["stage"] == "WAITING_STUDIO"
        assert backend.uploads == len(backend.updates) == 1
        assert list((bundle / "receipt-history").glob("*.json"))
    finally:
        state.close()


def test_banner_known_and_description_pending_never_reuploads(tmp_path):
    class Interrupted(Backend):
        def update_branding(self, *args):
            if not self.updates:
                self.updates.append("interrupted")
                raise TimeoutError("before write")
            return super().update_branding(*args)

    backend = Interrupted()
    bundle, path, state, factory, _, _ = setup(tmp_path, backend)
    try:
        with pytest.raises(TimeoutError):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        result = apply(
            bundle, path, state, None, service_factory=factory, download=False
        )
        assert result["api_verified"] and backend.uploads == 1
    finally:
        state.close()


def test_repeated_read_verification_preserves_waiting_and_other_records(tmp_path):
    backend = Backend()
    bundle, path, state, factory, _, _ = setup(tmp_path, backend)
    try:
        apply(bundle, path, state, None, service_factory=factory, download=False)
        before_config = path.read_bytes()
        versions = [(a.asset_type, a.version, a.status) for a in state.brand_assets()]
        counts = (backend.uploads, len(backend.updates))
        before_receipt = (bundle / "receipt.json").read_bytes()
        for _ in range(2):
            value = reconcile(
                bundle,
                path,
                state,
                None,
                service_factory=factory,
                credential_loader=lambda *_: object(),
            )
            assert (
                value["stage"] == "WAITING_STUDIO"
                and value["reconciliation"]["public_writes"] == 0
            )
        assert (backend.uploads, len(backend.updates)) == counts
        assert path.read_bytes() == before_config
        assert [
            (a.asset_type, a.version, a.status) for a in state.brand_assets()
        ] == versions
        assert any(
            p.read_bytes() == before_receipt
            for p in (bundle / "receipt-history").glob("*.json")
        )
        assert not state.publications() and not state.scheduler_jobs()
    finally:
        state.close()


@pytest.fixture
def transport(tmp_path):
    local = tmp_path / "local"
    local.mkdir()
    server = tmp_path / "server"
    server.mkdir()
    for name in ("logo.png", "banner.png", "profile.json"):
        (local / name).write_bytes(("fixture-" + name).encode())
    job = dict(
        job_id="branding-" + "a" * 24,
        files={
            n: checksum(local / n) for n in ("logo.png", "banner.png", "profile.json")
        },
    )
    (local / "job.json").write_text(json.dumps(job))
    calls = []

    def call(action, **kwargs):
        calls.append(action)
        return transfer_action(server, dict(job=job, action=action, **kwargs))

    def scp(args, **kwargs):
        name = args[-1].split("/")[-1]
        stage = server / ("." + job["job_id"] + ".part")
        shutil.copyfile(args[-2], stage / name)
        return SimpleNamespace(returncode=0, stdout="", stderr="")

    return local, server, job, call, scp, calls


def test_scp_error_after_full_write_is_accepted_only_by_hash(transport):
    local, server, job, call, scp, _ = transport

    def failed(args, **kw):
        scp(args, **kw)
        return SimpleNamespace(
            returncode=1, stdout="partial protocol result", stderr="fsetstat error"
        )

    result = client.synchronize_bundle(local, job, call=call, run=failed)
    assert result["target"]["valid"]
    logs = [
        json.loads(p.read_text()) for p in (local / "diagnostics").glob("*scp.json")
    ]
    assert len(logs) == 4 and all(
        r["exit_status"] == 1 and r["bytes_verified"] and not r["before"]["exists"]
        for r in logs
    )


def test_staged_hash_mismatch_replaced_with_history_preserved(transport):
    local, server, job, call, scp, _ = transport
    stage = server / ("." + job["job_id"] + ".part")
    stage.mkdir()
    for n in (*job["files"], "job.json"):
        shutil.copyfile(local / n, stage / n)
    (stage / "banner.png").write_bytes(b"corrupt-old-content")
    transfers = []

    def recorded(args, **kw):
        transfers.append(args)
        return scp(args, **kw)

    result = client.synchronize_bundle(local, job, call=call, run=recorded)
    assert result["target"]["valid"] and len(transfers) == 1
    history = server / job["job_id"] / "transfer-history"
    assert any(p.read_bytes() == b"corrupt-old-content" for p in history.iterdir())


def test_canonical_hash_mismatch_is_not_overwritten(transport):
    local, server, job, call, scp, _ = transport
    client.synchronize_bundle(local, job, call=call, run=scp)
    canonical = server / job["job_id"] / "banner.png"
    canonical.write_bytes(b"historical-corruption")
    with pytest.raises(ValueError):
        client.synchronize_bundle(
            local,
            job,
            call=call,
            run=lambda *a, **kw: pytest.fail("Unexpected transfer"),
        )
    assert canonical.read_bytes() == b"historical-corruption"


def test_verified_bundle_is_reused_without_scp(transport):
    local, server, job, call, scp, _ = transport
    client.synchronize_bundle(local, job, call=call, run=scp)
    result = client.synchronize_bundle(
        local, job, call=call, run=lambda *a, **kw: pytest.fail("Retransfer")
    )
    assert result["target"]["valid"]


def test_failed_transfer_with_bad_hash_is_never_promoted(transport):
    local, server, job, call, scp, _ = transport

    def partial(args, **kw):
        stage = server / ("." + job["job_id"] + ".part")
        (stage / args[-1].split("/")[-1]).write_bytes(b"partial")
        return SimpleNamespace(returncode=1, stdout="", stderr="broken channel")

    with pytest.raises(RuntimeError):
        client.synchronize_bundle(local, job, call=call, run=partial)
    assert not (server / job["job_id"]).exists()
    assert list((server / ("." + job["job_id"] + ".part")).glob(".upload-*"))


def test_transport_logs_redact_secrets():
    text = client.safe_diagnostic(
        "access_token=SECRET refresh_token=OTHER Authorization:Bearer JWT"
    )
    assert "SECRET" not in text and "OTHER" not in text and "JWT" not in text


def test_verify_and_reconcile_reuse_cached_bundle_without_scp_or_preparation(
    transport, monkeypatch
):
    local, server, job, call, scp, _ = transport
    job.update(youtube_id="UC-target", channel_id="channel-target")
    (local / "job.json").write_text(json.dumps(job))
    profile = SimpleNamespace(youtube_id="UC-target", channel_id="channel-target")
    # Match the real cache layout rather than derive a new ID from mutable profiles.
    root = local.parent / "cache"
    root.mkdir()
    cached = root / job["job_id"]
    shutil.copytree(local, cached)
    before = {
        p.name: (p.read_bytes(), p.stat().st_mtime_ns)
        for p in cached.iterdir()
        if p.is_file()
    }
    actions = []

    def rpc(bundle, actual, action, **kw):
        actions.append(action)
        return dict(stage="WAITING_STUDIO", job_id=actual["job_id"], api_verified=True)

    monkeypatch.setattr(client, "rpc", rpc)
    monkeypatch.setattr(
        client,
        "synchronize_bundle",
        lambda *a, **kw: pytest.fail("Read mode transferred assets"),
    )
    assert (
        client.apply_one(profile, None, root, verify_only=True)["stage"]
        == "WAITING_STUDIO"
    )
    assert (
        client.apply_one(profile, None, root, reconcile_only=True)["stage"]
        == "WAITING_STUDIO"
    )
    assert actions == ["verify", "reconcile"]
    assert all(
        (cached / name).read_bytes() == data
        and (cached / name).stat().st_mtime_ns == mtime
        for name, (data, mtime) in before.items()
    )


def test_manual_changes_cannot_complete_uncommitted_internal_profile(tmp_path):
    class Lost(Backend):
        def update_branding(self, *args):
            super().update_branding(*args)
            raise TimeoutError("lost response")

    backend = Lost()
    bundle, path, state, factory, _, _ = setup(tmp_path, backend)
    try:
        with pytest.raises(TimeoutError):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        backend.remote["snippet"].update(
            title="Canal A 3D",
            thumbnails=dict(default=dict(url="https://avatar/new-logo")),
        )
        result = reconcile(
            bundle,
            path,
            state,
            None,
            service_factory=factory,
            credential_loader=lambda *_: object(),
        )
        assert (
            result["api_verified"]
            and result["name_complete"]
            and not result["profile_picture_pending"]
        )
        assert result["stage"] == "API_VERIFIED"
        assert not result["reconciliation"]["internal_configuration_complete"]
    finally:
        state.close()


def test_missing_thumbnail_never_counts_as_new_picture(tmp_path):
    backend = Backend()
    bundle, path, state, factory, _, _ = setup(tmp_path, backend)
    try:
        apply(bundle, path, state, None, service_factory=factory, download=False)
        backend.remote["snippet"].update(title="Canal A 3D", thumbnails={})
        result = reconcile(
            bundle,
            path,
            state,
            None,
            service_factory=factory,
            credential_loader=lambda *_: object(),
        )
        assert result["stage"] == "WAITING_STUDIO" and result["profile_picture_pending"]
    finally:
        state.close()


def test_failed_channel_preserves_other_channel_config(tmp_path):
    bundle, path, state, factory, backend, _ = setup(tmp_path, Delayed(forever=True))
    data = json.loads(path.read_text())
    other = copy.deepcopy(data["themes"][0]["channels"][0])
    other.update(
        channel_id="channel-b",
        youtube_channel_id="UC-B",
        name="Reserved channel",
        enabled=False,
    )
    data["themes"][0]["channels"].append(other)
    path.write_text(json.dumps(data))
    before = path.read_bytes()
    try:
        with pytest.raises(BrandingValidationPending):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        assert path.read_bytes() == before
        assert not state.publications() and not state.scheduler_jobs()
    finally:
        state.close()


def test_reserve_selector_rejected_and_read_mode_cannot_confirm_writes(monkeypatch):
    known = SimpleNamespace(youtube_id="UC-known", name="Known")
    monkeypatch.setattr(
        client, "ChannelLibrary", lambda *a: SimpleNamespace(list=lambda: [known])
    )
    monkeypatch.setattr(client, "validate_package", lambda *a: dict(valid=True))
    monkeypatch.setattr(
        client, "apply_one", lambda *a, **kw: pytest.fail("Unexpected operation")
    )
    assert client.main(["--channel", "UC-reserve", "--reconcile"]) == 2
    assert (
        client.main(["--channel", "UC-known", "--reconcile", "--confirm-branding"]) == 2
    )


def test_empty_expected_description_is_not_accepted():
    assert not description_comparison(None, "Any text")["matches"]

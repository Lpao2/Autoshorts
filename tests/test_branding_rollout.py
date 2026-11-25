import json
import shutil
from dataclasses import replace

import pytest
from test_youtube_branding import Backend
from test_youtube_publishing import configured_service

from autoshorts.automation_store import AutomationStore
from autoshorts.branding_rollout_remote import apply, checksum
from autoshorts.youtube_branding import YouTubeBrandingService


def setup(tmp_path, backend=None):
    publishing, state, channel, _, _, _, _ = configured_service(tmp_path / "service")
    channel = next(
        c
        for t in publishing.config.themes
        for c in t.channels
        if c.channel_id == channel.channel_id
    )
    themes = tuple(
        replace(t, channels=tuple(replace(c, enabled=False, youtube_channel_id="UC-A") for c in t.channels))  # noqa: E501
        for t in publishing.config.themes
    )
    config = replace(publishing.config, themes=themes)
    channel = config.themes[0].channels[0]
    path = tmp_path / "config.json"
    AutomationStore(path).save(config)
    state.set_scheduler_channel_paused(channel.channel_id, True)
    bundle = tmp_path / "bundle"
    bundle.mkdir()
    assets = state.brand_assets(
        state.get_approved_brand_kit(channel.channel_id).source_plan_id
    )
    for role in ("logo", "banner"):
        a = next(a for a in assets if a.asset_type.value.lower() == role)
        shutil.copyfile(a.file_path, bundle / (role + ".png"))
        (bundle / (role + ".png")).write_bytes((bundle / (role + ".png")).read_bytes() + b"new-version")  # noqa: E501
    p = dict(
        youtube_id=channel.youtube_channel_id,
        uuid=channel.channel_id,
        conta_oauth=channel.google_identity_id,
        canal_novo="Canal A 3D",
        descricao_proposta="Máquinas explicadas em animação 3D.",
        nicho="mecanismos",
        perfil_editorial=dict(instrucao_roteiro="Prompt integral preservado."),
    )
    (bundle / "profile.json").write_text(json.dumps(p))
    job = dict(
        job_id="branding-test",
        youtube_id=channel.youtube_channel_id,
        channel_id=channel.channel_id,
        source_package_sha256="a" * 64,
        files={
            n: checksum(bundle / n) for n in ("logo.png", "banner.png", "profile.json")
        },
    )
    (bundle / "job.json").write_text(json.dumps(job))
    backend = backend or Backend()

    def factory(config, state, creds, **kw):
        return YouTubeBrandingService(
            config,
            state,
            creds,
            connection_service=publishing.connection_service,
            backend=backend,
            **kw,
        )

    return bundle, path, state, factory, backend, channel


def test_rollout_preserves_pauses_and_is_idempotent(tmp_path):
    bundle, path, state, factory, backend, channel = setup(tmp_path)
    try:
        first = apply(
            bundle, path, state, None, service_factory=factory, download=False
        )
        second = apply(
            bundle, path, state, None, service_factory=factory, download=False
        )
        assert first["api_verified"] and second["stage"] == "WAITING_STUDIO"
        assert (
            backend.uploads == 1
            and len(backend.updates) == 1
            and not backend.watermarks
        )
        current = AutomationStore(path).load().themes[0].channels[0]
        assert not current.enabled and state.scheduler_channel_paused(
            channel.channel_id
        )
        assert (
            current.production_profile.editorial_line == "Prompt integral preservado."
        )
        assert current.production_profile.recipes == ("original-3d",)
        assert not state.scheduler_jobs() and not state.publications()
        assert (bundle / "backup/state.db").is_file()
        assert len(list((bundle / "backup").glob("old-*"))) == 2
    finally:
        state.close()


def test_wrong_oauth_stops_before_changes(tmp_path):
    bundle, path, state, factory, backend, _ = setup(
        tmp_path, Backend(channel_id="wrong")
    )
    before = path.read_bytes()
    try:
        with pytest.raises(ValueError, match="OAuth"):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        assert backend.uploads == 0 and path.read_bytes() == before
    finally:
        state.close()


def test_uncertain_upload_cannot_repeat(tmp_path):
    class Interrupted(Backend):
        def upload_banner(self, *args):
            self.uploads += 1
            raise TimeoutError("lost")

    bundle, path, state, factory, backend, _ = setup(tmp_path, Interrupted())
    try:
        with pytest.raises(TimeoutError):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        with pytest.raises(RuntimeError, match="uncertain"):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        assert backend.uploads == 1
    finally:
        state.close()


def test_known_upload_url_resumes_without_upload(tmp_path):
    class Interrupted(Backend):
        def __init__(self):
            super().__init__()
            self.fail = True

        def update_branding(self, *args):
            if self.fail:
                self.fail = False
                raise TimeoutError("lost")
            return super().update_branding(*args)

    bundle, path, state, factory, backend, _ = setup(tmp_path, Interrupted())
    try:
        with pytest.raises(TimeoutError):
            apply(bundle, path, state, None, service_factory=factory, download=False)
        assert apply(
            bundle, path, state, None, service_factory=factory, download=False
        )["api_verified"]
        assert backend.uploads == 1
    finally:
        state.close()

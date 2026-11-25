import copy
import json
import subprocess
import sys
from types import SimpleNamespace

import pytest

from autoshorts.channel_library import ChannelLibrary, default_profiles
from autoshorts.local_editorial import LocalEditorial


@pytest.fixture
def library(tmp_path):
    source = default_profiles()
    target = tmp_path / "profiles.json"
    target.write_bytes(source.read_bytes())
    (tmp_path / "mapeamento-com-ids.csv").write_bytes(
        source.with_name("mapeamento-com-ids.csv").read_bytes()
    )
    return ChannelLibrary(target)


@pytest.fixture
def service(library, tmp_path):
    return LocalEditorial(library, tmp_path / "state")


class Client:
    def __init__(self, error=None):
        self.models = self
        self.calls = []
        self.error = error

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        if self.error:
            raise self.error
        return SimpleNamespace(
            parsed=dict(
                feasible=True,
                topic="Como o virabrequim transforma o movimento dos pistões?",
                title="O caminho do movimento no virabrequim",
                angle="Conversão de movimento",
                reason="Mostra um mecanismo acessível",
                recipe="original-3d",
            ),
            usage_metadata=SimpleNamespace(
                prompt_token_count=100, total_token_count=300
            ),
        )


def envelope(library, slug, topic="Como funciona um pistão?"):
    p = library.get(slug)
    return dict(
        channel_slug=slug, youtube_id=p.youtube_id, proposals=[dict(topic=topic)]
    )


def test_exact_19_and_prompts_remain_byte_identical(library):
    source = json.loads(library.path.read_text())
    assert len(library.list()) == 19 and library.mapping_verified
    for row in source["canais"]:
        p = library.get(row["slug"])
        assert p.prompt == row["perfil_editorial"]["instrucao_roteiro"]
        assert (p.youtube_id, p.channel_id) == (row["youtube_id"], row["uuid"])
        detached = p.record
        detached["perfil_editorial"]["instrucao_roteiro"] = "changed"
        assert p.prompt == row["perfil_editorial"]["instrucao_roteiro"]
    with pytest.raises(ValueError):
        library.get("offthefeed")


@pytest.mark.parametrize(
    "change", ["count", "slug", "id", "uuid", "prompt", "empty", "mapping"]
)
def test_invalid_data_fails_closed(library, change):
    path = library.path
    data = json.loads(path.read_text())
    if change == "count":
        data["canais"].pop()
    elif change == "slug":
        data["canais"][1]["slug"] = data["canais"][0]["slug"]
    elif change == "id":
        data["canais"][1]["youtube_id"] = data["canais"][0]["youtube_id"]
    elif change == "uuid":
        data["canais"][1]["uuid"] = data["canais"][0]["uuid"]
    elif change == "prompt":
        data["canais"][0]["perfil_editorial"]["instrucao_roteiro"] = ""
    elif change == "empty":
        data["canais"][0]["canal_novo"] = ""
    elif change == "mapping":
        data["canais"][0]["youtube_id"] = "UC" + "x" * 22
    path.write_text(json.dumps(data))
    with pytest.raises(ValueError):
        ChannelLibrary(path)


def test_missing_and_invalid_json(tmp_path):
    p = tmp_path / "missing.json"
    with pytest.raises(ValueError):
        ChannelLibrary(p)
    p.write_text("{")
    with pytest.raises(ValueError):
        ChannelLibrary(p)


def test_active_selection_never_changes_source(service):
    before = service.library.path.read_bytes()
    p = service.library.select("motor-aberto", service.root)
    assert service.library.active(service.root) == p
    service.library.select("biomecanica-em-foco", service.root)
    assert service.library.active(service.root).slug == "biomecanica-em-foco"
    assert service.library.path.read_bytes() == before


def test_prepare_is_offline_and_contains_only_selected_prompt(service, monkeypatch):
    monkeypatch.setattr(
        "autoshorts.topic_planner.create_gemini_client",
        lambda **kw: pytest.fail("Network call"),
    )
    a = service.prepare("motor-aberto", "foco em virabrequim")
    b = service.prepare("biomecanica-em-foco")
    assert (
        a["perfil_editorial"]["instrucao_roteiro"]
        == service.library.get("motor-aberto").prompt
    )
    assert (
        b["perfil_editorial"]["instrucao_roteiro"]
        == service.library.get("biomecanica-em-foco").prompt
    )
    assert a["profile_sha256"] != b["profile_sha256"]
    assert a["preferences"] == "foco em virabrequim" and b["preferences"] == ""


def test_import_is_idempotent_and_history_is_channel_scoped(service):
    value = envelope(service.library, "motor-aberto")
    a = service.import_proposals("motor-aberto", value)
    b = service.import_proposals("motor-aberto", value)
    assert a[0]["plan_id"] == b[0]["plan_id"]
    assert len(service.history("motor-aberto")) == 1
    assert service.history("biomecanica-em-foco") == []
    with pytest.raises(ValueError):
        service.import_proposals("biomecanica-em-foco", value)


def test_duplicate_and_stale_profile_are_rejected(service):
    value = envelope(service.library, "motor-aberto")
    service.import_proposals("motor-aberto", value)
    changed = copy.deepcopy(value)
    changed["proposals"][0]["title"] = "Um título diferente"
    assert (
        service.import_proposals("motor-aberto", changed)[0]["state"]
        == "REJECTED_DUPLICATE"
    )
    value["profile_sha256"] = "wrong"
    with pytest.raises(ValueError):
        service.import_proposals("motor-aberto", value)


def test_import_is_atomic(service):
    value = envelope(service.library, "motor-aberto")
    value["proposals"].append(dict(topic=""))
    with pytest.raises(ValueError):
        service.import_proposals("motor-aberto", value)
    assert service.history("motor-aberto") == []


def test_generate_uses_existing_planner_once_and_exact_profile(service):
    client = Client()
    source_before = service.library.path.read_bytes()
    a = service.generate(
        "motor-aberto", "virabrequim", "local-test", "gemini-3.8-flash", client
    )
    b = service.generate(
        "motor-aberto", "virabrequim", "local-test", "gemini-3.8-flash", client
    )
    assert a["plan_id"] == b["plan_id"] and len(client.calls) == 1
    assert a["state"] == "AWAITING_LOCAL_REVIEW"
    context = json.loads(client.calls[0]["contents"])
    assert (
        context["perfil_editorial"]["instrucao_roteiro"]
        == service.library.get("motor-aberto").prompt
    )
    assert "Não repita" in client.calls[0]["config"]["system_instruction"]
    assert service.library.path.read_bytes() == source_before
    assert service.history("biomecanica-em-foco") == []
    with pytest.raises(ValueError):
        service.generate(
            "biomecanica-em-foco",
            "virabrequim",
            "local-test",
            "gemini-3.8-flash",
            client,
        )
    with pytest.raises(ValueError):
        service.generate(
            "motor-aberto", "different", "local-test", "gemini-3.8-flash", client
        )


def test_failed_call_is_not_repeated(service):
    client = Client(error=TimeoutError("interrupted"))
    from autoshorts.gemini_calls import GeminiRecoverableError

    with pytest.raises(GeminiRecoverableError):
        service.generate("motor-aberto", "", "interrupted", "gemini-3.8-flash", client)
    saved = service.generate(
        "motor-aberto", "", "interrupted", "gemini-3.8-flash", client
    )
    assert len(client.calls) == 1 and saved["state"] == "NEEDS_RECONCILIATION"


def test_cli_works_outside_repository(library, tmp_path):
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "autoshorts.main",
            "editorial-local",
            "--profiles",
            str(library.path),
            "--state-root",
            str(tmp_path / "other-state"),
            "listar",
        ],
        cwd=tmp_path,
        capture_output=True,
        text=True,
        check=True,
    )
    assert len(json.loads(result.stdout)) == 19


@pytest.mark.parametrize("value", [None, [], 42])
def test_non_object_editorial_reports_a_validation_error(library, value):
    data = json.loads(library.path.read_text())
    data["canais"][0]["perfil_editorial"] = value
    library.path.write_text(json.dumps(data))
    with pytest.raises(ValueError):
        ChannelLibrary(library.path)


def test_corrupt_mapping_and_active_state_fail_cleanly(library, tmp_path):
    (tmp_path / "active-channel.json").write_text("[]")
    with pytest.raises(ValueError):
        library.active(tmp_path)
    library.path.with_name("mapeamento-com-ids.csv").write_text("wrong\nvalue\n")
    with pytest.raises(ValueError):
        ChannelLibrary(library.path)


@pytest.mark.parametrize("command", ["listar", "perfil"])
def test_readonly_library_cli_does_not_create_history(
    library, tmp_path, monkeypatch, command
):
    from autoshorts import local_editorial

    def prohibited(*args, **kwargs):
        raise AssertionError("History service should not be created")

    monkeypatch.setattr(local_editorial, "LocalEditorial", prohibited)
    args = [
        "--profiles",
        str(library.path),
        "--state-root",
        str(tmp_path / "absent-state"),
        command,
    ]
    if command == "perfil":
        args += ["--canal", "motor-aberto"]
    assert local_editorial.main(args) == 0
    assert not (tmp_path / "absent-state").exists()

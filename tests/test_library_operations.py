import base64
import copy
import hashlib
import json
from types import SimpleNamespace

import pytest

from autoshorts.library_archive import sha
from autoshorts.library_branding import resolve
from autoshorts.library_operations import validate_native
from autoshorts.recipe_compiler import compile_native_library_plan


@pytest.fixture(autouse=True)
def _base_format_heuristic(monkeypatch):
    """These tests cover the per-demonstration format choice; long_form_v1 overrides it."""
    from autoshorts import library_runtime_policy as runtime

    original = runtime.settings
    monkeypatch.setattr(runtime, "settings", lambda: {**original(), "long_form_v1": False})


def plan():
    text = (
        "Observe como o movimento passa por este componente do sistema e chega "
        "ao próximo conjunto, enquanto as partes trabalham juntas para realizar "
        "uma função importante."
    )
    return {
        "version": 1,
        "title": "Como funciona?",
        "cover": "Por dentro",
        "shots": [
            {
                "id": f"s{i}",
                "text": text,
                "camera": "ator" if i == 0 else "cta" if i == 9 else "detalhe",
                "action": "default",
                "gesture": "explicar",
                "target": "rotor",
                "events": [],
            }
            for i in range(10)
        ],
    }


def test_native_plan_cannot_invent_controls_targets_or_code():
    p = plan()
    descriptor = {
        "status": "READY",
        "targets": [{"id": "rotor", "keys": ["pecas", "rotor"]}],
    }
    validate_native(p, descriptor)
    bad = copy.deepcopy(p)
    bad["shots"][2]["target"] = "exec"
    with pytest.raises(ValueError, match="target"):
        validate_native(bad, descriptor)
    bad = copy.deepcopy(p)
    bad["shots"][2]["action"] = "mudar_velocidade"
    with pytest.raises(ValueError, match="capability"):
        validate_native(bad, descriptor)
    bad = copy.deepcopy(p)
    bad["shots"][0]["events"] = [
        {"word": "Observe", "label": "<img src=x onerror=alert(1)>"}
    ]
    with pytest.raises(ValueError, match="plain text"):
        validate_native(bad, descriptor)
    scene = compile_native_library_plan(
        p,
        descriptor,
        {"name": "Canal", "handle": "@canal", "logo": "data:image/png;base64,a"},
    )
    assert "native-library-v1" in scene and "eval(" not in scene


def test_editorial_cut_can_make_a_regular_model_compact():
    descriptor = {"status": "READY", "targets": [{"id": "rotor", "keys": ["pecas", "rotor"]}]}
    original = plan()
    shortened = original | {"shots": [*original["shots"][:5], original["shots"][-1]]}
    branding = {"name": "Canal", "handle": "@canal", "logo": "data:image/png;base64,a"}

    assert "tl.total<60" in compile_native_library_plan(original, descriptor, branding)
    with pytest.raises(ValueError, match="Expected 9"):
        validate_native(shortened, descriptor)
    for editorial_format in ("standard", "compact"):
        scene = compile_native_library_plan(
            shortened, descriptor, branding, editorial_format=editorial_format,
        )
        assert "tl.total<55" in scene


def test_new_discovery_policy_reserves_time_for_assembly_and_preserves_saved_format(tmp_path):
    from autoshorts import library_creative_v1 as creative
    from autoshorts.library_runtime_policy import episode_length, preview_warnings

    slug = "engenharia-em-3d"
    descriptor = {"slug": slug, "status": "READY", "targets": [{"id": "rotor", "keys": ["pecas", "rotor"]}]}
    branding = {"name": "Canal", "handle": "@canal", "logo": "data:image/png;base64,a"}
    demonstration = {"steps": [{"id": step} for step in ("peca", "trava", "liberacao")]}
    (tmp_path / "asset-direction.json").write_text('{"episode_format":"compact"}')

    policy = creative.policy(slug, tmp_path, descriptor, demonstration=demonstration)
    assert policy["writing_version"] == 4
    assert policy["episode_format"] == "extended"
    duration = episode_length(demonstration, policy["episode_format"]).duration
    assert duration == (90, 120)
    assert preview_warnings("RESULTADO: APROVADO", 59.16, True, duration_range=duration)
    scene = compile_native_library_plan(plan(), descriptor, branding, editorial_format=policy["episode_format"])
    assert "tl.total<90" in scene
    preview_scene = compile_native_library_plan(
        plan(), descriptor, branding, editorial_format=policy["episode_format"], writing_version=4,
    )
    assert "tl.total<=0" in preview_scene

    legacy = {key: value for key, value in policy.items() if key != "writing_version"}
    legacy["episode_format"] = "standard"
    (tmp_path / creative.MARKER).write_text(json.dumps(legacy))
    assert creative.policy(slug, tmp_path, descriptor, demonstration=demonstration) == legacy
    assert episode_length(demonstration, legacy["episode_format"]).duration == (55, 120)


@pytest.mark.parametrize(("spec", "decision", "expected"), [
    (None, {"episode_format": "compact"}, (45, 65)),
    (None, {"episode_format": "standard"}, (65, 90)),
    (None, {"episode_format": "standard", "pacing_evidence": [1, 2, 3]}, (90, 120)),
    ({"states": [{"sombra": 0}, {"sombra": 1}]}, {"episode_format": "standard"}, (45, 65)),
    ({"beats": [1, 2, 3]}, {"episode_format": "compact"}, (90, 120)),
])
def test_pacing_for_one_cause_and_multiple_observations(tmp_path, spec, decision, expected):
    from autoshorts import library_creative_v1 as creative
    from autoshorts.library_runtime_policy import episode_length

    (tmp_path / "asset-direction.json").write_text(json.dumps(decision))
    policy = creative.policy("motor-aberto", tmp_path, {"slug": "motor-aberto"}, demonstration=spec)
    assert episode_length(spec, policy["episode_format"]).duration == expected


def test_conversational_guidance_is_pinned_to_fresh_motor_episodes(tmp_path):
    from autoshorts import library_creative_v1 as creative

    descriptor = {"slug": "motor-aberto"}
    policy = creative.policy("motor-aberto", tmp_path, descriptor)
    assert policy["language_version"] == 1
    system = (
        "Primeira camera ator; última cta com convite a seguir o canal e events vazio. "
        "Use planos abertos e detalhes variados, ao menos três targets distintos quando disponíveis. "
    )
    older = {key: value for key, value in policy.items() if key != "language_version"}
    writing, review = creative.instructions(system, policy)
    saved_writing, saved_review = creative.instructions(system, older)
    assert creative.CONVERSATION_WRITING in writing and creative.CONVERSATION_REVIEW in review
    assert "com a palavra like e um trocadilho do tema" not in writing
    assert "com a palavra like e um trocadilho do tema" in saved_writing
    assert creative.CONVERSATION_REVIEW not in saved_review
    (tmp_path / creative.MARKER).write_text(json.dumps(older))
    assert creative.policy("motor-aberto", tmp_path, descriptor) == older


def test_like_moves_after_first_visible_action_inside_the_machine_shot():
    from autoshorts.library_creative_v1 import retime_like

    shots = plan()["shots"][:4]
    shots[-1]["camera"] = "cta"
    invitation = "Se a ideia engrenou, deixa o like."
    shots[0]["text"] += " " + invitation
    shots[1]["text"] = "A primeira roda gira e empurra a outra. Essa ligação leva o movimento até a saída."
    shots[1]["events"] = [{"word": "gira", "label": "Roda em movimento"}]
    shots[2]["text"] = "O eixo continua rodando para levar o movimento do conjunto até o seu destino."
    words_before = sum(len(shot["text"].split()) for shot in shots)
    repairs = []

    assert retime_like(shots, None, {"target": "rotor", "camera": "detalhe"}, repairs)
    assert invitation not in shots[0]["text"]
    assert shots[1]["text"] == (
        "A primeira roda gira e empurra a outra. " + invitation + " Essa ligação leva o movimento até a saída."
    )
    assert sum(len(shot["text"].split()) for shot in shots) == words_before
    assert not retime_like(shots, None, None, repairs)


def test_music_admission_falls_back_if_native_would_pick_a_different_file(tmp_path, monkeypatch):
    from autoshorts import library_audio as audio

    sound = tmp_path / audio.SOUNDTRACK["path"]
    sound.parent.mkdir(parents=True)
    sound.write_bytes(b"synthesized track fixture")
    verified = audio.SOUNDTRACK | {"sha256": sha(sound.read_bytes())}
    monkeypatch.setattr(audio, "SOUNDTRACK", verified)
    script = {}
    assert audio.configure_music(script, tmp_path) == verified
    assert script["trilha"]["arquivo"] == "trilha"
    (sound.parent / "trilha-1.wav").write_bytes(b"other track")
    assert audio.configure_music(script, tmp_path) is None
    assert "trilha" not in script

    report = tmp_path / "testes/mix-relatorio.json"
    report.parent.mkdir()
    report.write_text(json.dumps({"music": {key: verified[key] for key in ("path", "sha256")}}))
    audio.verify_music_mix(tmp_path, verified)
    with pytest.raises(ValueError, match="admitted soundtrack"):
        audio.verify_music_mix(tmp_path, None)


def test_native_normalization_repairs_only_opaque_shot_ids():
    from autoshorts.library_operations import normalize_native

    p = plan()
    p["shots"][0]["id"] = "cena-01"
    fixed, repairs = normalize_native(json.dumps(p))
    assert fixed["shots"][0] == p["shots"][0] | {"id": "cena_01"}
    assert repairs == ["shot_id_hyphen_to_underscore:cena-01"]
    duplicate = copy.deepcopy(fixed)
    duplicate["shots"][1]["id"] = "cena_01"
    with pytest.raises(ValueError, match="ID"):
        validate_native(duplicate, {"targets": [{"id": "rotor"}]})


def test_native_normalization_restores_an_omitted_plan_version():
    from autoshorts.library_operations import normalize_native

    original = plan()
    incomplete = {key: value for key, value in original.items() if key != "version"}
    restored, repairs = normalize_native(json.dumps(incomplete))
    assert restored == original
    assert repairs == ["restore_plan_version"]


def test_native_normalization_restores_camera_on_explicit_closing_cta():
    from autoshorts.library_operations import normalize_native

    draft = plan()
    draft["shots"][-1].update(id="cta", camera="ator", events=[])
    fixed, repairs = normalize_native(json.dumps(draft))
    assert fixed["shots"][-1] == draft["shots"][-1] | {"camera": "cta"}
    assert repairs == ["normalize_cta_camera"]


def test_native_normalization_updates_references_to_an_accented_shot_id():
    from autoshorts.library_operations import normalize_native

    draft = plan()
    draft["shots"][1]["id"] = "cama_de_pó"
    draft["expandedEffects"] = [{"shot_id": "cama_de_pó", "kind": "camera_push", "target": "rotor"}]
    normalized, _ = normalize_native(json.dumps(draft))
    assert normalized["shots"][1]["id"] == "cama_de_po"
    assert normalized["expandedEffects"][0]["shot_id"] == "cama_de_po"


def test_native_draft_can_reach_review_before_meeting_the_final_word_budget():
    p = plan()
    p["shots"] = [*p["shots"][:4], p["shots"][-1]]
    descriptor = {"targets": [{"id": "rotor"}]}
    validate_native(p, descriptor, editorial_format="compact", draft=True)
    with pytest.raises(ValueError, match="Speech word count outside"):
        validate_native(p, descriptor, editorial_format="compact")


def test_question_cover_keeps_the_answerable_title_and_the_episode_version(tmp_path):
    from autoshorts import library_cover as cover

    assert cover.prepare(tmp_path) == cover.QUESTION_VERSION
    plan = {
        "title": "Como o aspirador puxa a sujeira #shorts",
        "cover": "O filtro faz espuma?",
        "shots": [{"text": "Como o aspirador puxa o pó?"}],
    }
    title = "Como o aspirador puxa a sujeira?"
    assert cover.questions(plan) == {"title": title, "cover": title}
    plan["cover"] = "Como o aspirador puxa o pó?"
    assert cover.questions(plan) == {"title": title, "cover": plan["cover"]}

    (tmp_path / cover.MARKER).write_text('{"version": 3}')
    assert cover.prepare(tmp_path) == 3


def test_pending_native_scene_gets_question_cover_at_capture_time(tmp_path):
    import hashlib
    from autoshorts import library_cover as cover

    scene = tmp_path / "cena.js"
    scene.write_text("window.CENA = {};")
    build_path = tmp_path / "testes/library-build.json"
    build_path.parent.mkdir()
    build = {
        "adapter": "native-library-v1",
        "scene_sha256": hashlib.sha256(scene.read_bytes()).hexdigest(),
        "cover_portrait_version": 3,
        "branding": {"name": "Fábrica Aberta", "handle": "@fabricaaberta"},
        "plan": {
            "title": "Por que a fresa corta de lado?",
            "cover": "LASCA FINA",
            "shots": [{"id": "gancho", "camera": "detalhe", "target": "fresa",
                       "action": "default", "gesture": "explicar"}],
        },
    }
    build_path.write_text(json.dumps(build))
    contract = cover.render_contract(tmp_path)
    assert contract["version"] == cover.QUESTION_VERSION
    assert '"headline": "Por que a fresa corta de lado?"' in contract["addon"]
    assert scene.read_text() == "window.CENA = {};"

    build_path.write_text(json.dumps(build | {"cover_portrait_version": contract["version"]}))
    assert cover.render_contract(tmp_path)["addon"] is None
    scene.write_text("window.CENA = null;")
    with pytest.raises(ValueError, match="approved scene"):
        cover.render_contract(tmp_path)


def test_saved_motor_brand_has_actual_photo_and_identifier(tmp_path):
    from autoshorts.channel_library import ChannelLibrary

    channel = ChannelLibrary().get("motor-aberto")
    profiles = tmp_path / "channels.json"
    profiles.write_text(
        json.dumps(
            {
                "schema_version": 1,
                "channels": {
                    channel.channel_id: {
                        "handle": "@motorabertooficial1",
                        "logo_data_url": "data:image/png;base64,"
                        + base64.b64encode(b"\x89PNG\r\n\x1a\nfixture").decode(),
                    }
                },
            }
        )
    )
    brand = resolve("motor-aberto", profiles)
    assert brand["handle"] == "@motorabertooficial1"
    assert brand["name"] == "Motor Aberto"
    assert brand["logo"].startswith("data:image/png;base64,")
    assert len(brand["logo_sha256"]) == 64


def test_runtime_admission_blocks_failed_channels_and_changed_evidence(
    tmp_path, monkeypatch
):
    from autoshorts import library_operations as operations
    from autoshorts.library_production import ASSET

    profiles = tmp_path / "profiles.json"
    results = tmp_path / "results.json"
    evidence = tmp_path / "admission.json"
    descriptor = {
        "slug": "test",
        "status": "READY",
        "runtime_files": [],
        "actor_runtime_files": [],
    }
    profiles.write_text(json.dumps([descriptor]))
    monkeypatch.setattr(operations, "PROBES", profiles)
    monkeypatch.setattr(operations, "RUNTIME_CHECKS", tmp_path)

    def seal(status):
        results.write_text(json.dumps([{"slug": "test", "status": status}]))
        evidence.write_text(
            json.dumps(
                {
                    "profiles_sha256": sha(profiles.read_bytes()),
                    "executor_sha256": sha(ASSET.read_bytes()),
                    "results_sha256": sha(results.read_bytes()),
                }
            )
        )

    seal("FAILED")
    with pytest.raises(ValueError, match="not admitted"):
        operations.pinned_descriptor("test", tmp_path)
    seal("PASS")
    assert operations.pinned_descriptor("test", tmp_path) == descriptor
    results.write_text("[]")
    with pytest.raises(ValueError, match="stale"):
        operations.pinned_descriptor("test", tmp_path)


def test_delivery_rejects_episode_changed_after_validation(tmp_path):
    from autoshorts.library_operations import package_and_schedule

    (tmp_path / "testes").mkdir()
    (tmp_path / "roteiro.json").write_text('{"changed":true}')
    (tmp_path / "cena.js").write_text("// changed")
    (tmp_path / "testes/library-run.json").write_text(
        json.dumps({"status": "READY_FOR_HUMAN_REVIEW", "fingerprint": "old"})
    )
    with pytest.raises(ValueError, match="changed after native validation"):
        package_and_schedule(tmp_path, "motor-aberto", "test")


@pytest.mark.parametrize(("target", "encoded_duration", "warnings"), [
    ([45, 65], 44.2, ["visual_review_requires_correction"]),
    ([45, 65], 43.999, ["duration_outside_target:44.200s"]),
    ([55, 75], 44.2, ["duration_outside_target:44.200s"]),
    ([45, 65], 44.2, ["duration_outside_target:44.200s", "speech_in_mix_requires_correction"]),
])
def test_local_preview_with_warnings_cannot_enter_automatic_delivery(tmp_path, monkeypatch, target, encoded_duration, warnings):
    from autoshorts import library_operations as operations

    (tmp_path / "testes").mkdir()
    (tmp_path / "testes/library-run.json").write_text(json.dumps({
        "status": "READY_FOR_HUMAN_REVIEW",
        "preview_only": True,
        "warnings": warnings,
        "duration": 44.2,
        "video": str(tmp_path / "video.mp4"),
    }))
    (tmp_path / "testes/library-video-qa.json").write_text(json.dumps({
        "target_duration": target,
        "warnings": warnings,
    }))
    monkeypatch.setattr(operations, "probe_media", lambda path: SimpleNamespace(duration_seconds=encoded_duration))
    with pytest.raises(ValueError, match="warnings requiring human review"):
        operations.package_and_schedule(tmp_path, "motor-aberto", "test")


@pytest.mark.parametrize("short_preview", [False, True])
def test_recovery_delivers_only_validated_library_jobs_once(tmp_path, monkeypatch, short_preview):
    from autoshorts import library_operations as operations
    from autoshorts.channel_library import ChannelLibrary

    profile = SimpleNamespace(slug="test", channel_id="channel")
    monkeypatch.setattr(ChannelLibrary, "list", lambda self: [profile])
    monkeypatch.setattr(operations, "MACHINE", tmp_path / "machine")
    day = "2026-11-16"
    journal = tmp_path / day / "test.json"
    journal.parent.mkdir()
    journal.write_text(
        json.dumps(
            {
                "state": "NEEDS_RECONCILIATION",
                "plan": {"library_ai_dir": "checkpoint", "topic": "topic"},
                "revision": "daily",
            }
        )
    )
    key = hashlib.sha256(
        json.dumps(["channel", "topic", "daily"]).encode()
    ).hexdigest()[:24]
    artifact = (
        operations.MACHINE / "videos" / ("original-" + key) / "testes/automation.json"
    )
    artifact.parent.mkdir(parents=True)
    calls = []
    monkeypatch.setattr(
        operations,
        "package_and_schedule",
        lambda *args: (
            calls.append(args) or {"status": "SCHEDULED", "publication_id": 602}
        ),
    )
    artifact.write_text(json.dumps({"backend": "library", "status": "FAILED"}))
    operations.resume_ready_deliveries(tmp_path, day)
    assert not calls
    artifact.write_text(
        json.dumps({"backend": "library", "status": "READY_FOR_HUMAN_REVIEW"})
    )
    run_path = artifact.with_name("library-run.json")
    run_path.write_text(json.dumps({
        "preview_only": True, "warnings": ["duration_outside_target:51.730s"],
    }))
    operations.resume_ready_deliveries(tmp_path, day)
    assert not calls
    assert json.loads(journal.read_text())["state"] == "READY_FOR_REVIEW"
    run = {"preview_only": False, "warnings": []}
    if short_preview:
        warnings = ["duration_outside_target:44.000s"]
        run.update(preview_only=True, warnings=warnings, duration=44.0, video="video.mp4")
        artifact.with_name("library-video-qa.json").write_text(json.dumps({
            "target_duration": [45, 65], "warnings": warnings,
        }))
        monkeypatch.setattr(operations, "probe_media", lambda path: SimpleNamespace(duration_seconds=44.0))
    run_path.write_text(json.dumps(run))
    operations.resume_ready_deliveries(tmp_path, day)
    operations.resume_ready_deliveries(tmp_path, day)
    assert len(calls) == 1
    assert json.loads(journal.read_text())["state"] == "SCHEDULED"


def test_interrupted_native_work_reuses_reviewed_checkpoint_and_rejects_changed_scene(
    tmp_path, monkeypatch
):
    from autoshorts import library_operations as operations
    from autoshorts.channel_library import ChannelLibrary

    profile = SimpleNamespace(slug="test", channel_id="channel")
    monkeypatch.setattr(ChannelLibrary, "list", lambda self: [profile])
    monkeypatch.setattr(operations, "MACHINE", tmp_path / "machine")
    day = "2026-11-16"
    ai = tmp_path / day / "test-library-ai"
    ai.mkdir(parents=True)
    (ai / "plan-reviewed.json").write_text(json.dumps(plan()))
    journal = ai.parent / "test.json"
    journal.write_text(
        json.dumps(
            {
                "state": "PRODUCING",
                "revision": "daily",
                "plan": {"topic": "topic", "library_ai_dir": str(ai)},
            }
        )
    )
    key = hashlib.sha256(
        json.dumps(["channel", "topic", "daily"]).encode()
    ).hexdigest()[:24]
    episode = operations.MACHINE / "videos" / ("original-" + key)
    (episode / "testes").mkdir(parents=True)
    (episode / "cena.js").write_text("trusted scene")
    (episode / "testes/library-build.json").write_text(
        json.dumps({"scene_sha256": sha(b"trusted scene")})
    )
    (episode / "testes/automation.json").write_text(
        json.dumps({"status": "RUNNING", "backend": "library"})
    )
    builds = []
    monkeypatch.setattr(
        operations, "build_native_episode", lambda *args, **kwargs: builds.append(args)
    )
    monkeypatch.setattr(
        operations,
        "package_and_schedule",
        lambda *args: pytest.fail("Not validated yet"),
    )
    operations.resume_ready_deliveries(tmp_path, day)
    assert json.loads(journal.read_text())["state"] == "BACKLOG"
    assert builds[0] == (plan(), "test", episode)
    (episode / "cena.js").write_text("changed")
    with pytest.raises(ValueError, match="scene changed"):
        operations.resume_ready_deliveries(tmp_path, day)


def test_native_speech_repair_changes_only_failed_phrase_and_cues(
    tmp_path, monkeypatch
):
    from autoshorts import library_production as production

    original = plan()
    tests = tmp_path / "testes"
    tests.mkdir()
    (tests / "qa-narracao.json").write_text(
        json.dumps(
            {"frases": [{"frase": 1, "passed": False, "heard": "bad recognition"}]}
        )
    )
    (tests / "library-build.json").write_text(
        json.dumps({"native": {"targets": [{"id": "rotor"}], "gestures": ["explicar"]}})
    )
    patch = {
        "id": "s0",
        "text": original["shots"][0]["text"],
        "events": [{"word": "movimento", "label": "Movimento"}],
    }
    monkeypatch.setattr(
        production, "agent_checkpoint", lambda *a: {"content": json.dumps(patch)}
    )
    fixed = production.repair_speech_plan(original, tmp_path, tmp_path)
    assert fixed["shots"][1:] == original["shots"][1:]
    assert fixed["shots"][0] == original["shots"][0] | {"events": patch["events"]}


@pytest.mark.parametrize(
    "enabled,expected_runs,expected_repairs", [(False, 1, 0), (True, 2, 1)]
)
def test_creator_stops_after_single_speech_variant(
    tmp_path, monkeypatch, enabled, expected_runs, expected_repairs
):
    from autoshorts import library_operations as operations
    from autoshorts import library_production as production

    monkeypatch.setenv("AUTOSHORTS_3D_SPEECH_REPAIR", "1" if enabled else "0")

    monkeypatch.setattr(operations, "MACHINE", tmp_path / "machine")
    ai = tmp_path / "ai"
    ai.mkdir()
    (ai / "plan-reviewed.json").write_text(json.dumps(plan()))
    monkeypatch.setattr(
        operations,
        "build_native_episode",
        lambda p, s, ep, **kwargs: (ep / "testes").mkdir(parents=True, exist_ok=True),
    )
    monkeypatch.setattr(operations.subprocess, "run", lambda *a, **k: None)
    calls = []

    def reject(episode, machine):
        calls.append(episode)
        raise RuntimeError("Speech fidelity requires correction")

    monkeypatch.setattr(operations, "run_native", reject)
    repairs = []

    def repair(p, episode, out):
        repairs.append(episode)
        (out / "plan-speech-repaired.json").write_text(json.dumps(p))

    monkeypatch.setattr(production, "repair_speech_plan", repair)
    monkeypatch.setattr(
        operations,
        "package_and_schedule",
        lambda *a: pytest.fail("Rejected speech cannot publish"),
    )
    _, create = operations.backend(tmp_path)
    profile = SimpleNamespace(channel_id="channel", youtube_id="youtube", slug="test")
    code = create(
        profile,
        {"topic": "topic", "library_ai_dir": str(ai)},
        "daily",
        tmp_path / "log",
        operations.FREE_MODEL,
        "high",
    )
    assert (
        code == 2 and len(calls) == expected_runs and len(repairs) == expected_repairs
    )
    if enabled:
        assert calls[1].name == calls[0].name + "-speechfix1"


def test_twentieth_channel_requires_enabled_canonical_original_production(
    tmp_path, monkeypatch
):
    from autoshorts.channel_library import ChannelLibrary
    from autoshorts.creative_channels import ENGINEERING

    config = tmp_path / "central.json"
    config.write_text("{}")
    production = SimpleNamespace(
        enabled=False,
        recipes=["engrenagens-14"],
        description="Mecanismos",
        editorial_line="Explicar com rigor técnico.",
        audience="Curiosos",
    )
    channel = SimpleNamespace(
        channel_id=ENGINEERING,
        enabled=True,
        youtube_channel_id="UC" + "a" * 22,
        google_identity_id="google-a",
        name="Engenharia em 3D",
        production_profile=production,
    )
    monkeypatch.setattr(
        "autoshorts.automation_config.load_automation_config",
        lambda p: SimpleNamespace(themes=[SimpleNamespace(channels=[channel])]),
    )
    base = ChannelLibrary().list()
    assert len(base) == 19
    assert len(ChannelLibrary(include_legacy=True, catalog_path=config).list()) == 19
    production.enabled = True
    assert len(ChannelLibrary(include_legacy=True, catalog_path=config).list()) == 19
    production.recipes.append("original-3d")
    library = ChannelLibrary(include_legacy=True, catalog_path=config)
    assert len(library.list()) == 20 and library.list()[:19] == base
    engineer = library.get("engenharia-em-3d")
    assert engineer.channel_id == ENGINEERING and engineer.oauth_identity == "google-a"
    assert "rigor técnico" in engineer.prompt


def test_rollout_preserves_legacy_drafts_and_still_blocks_live_deliveries(tmp_path):
    import sqlite3

    from autoshorts.library_operations import library_backlog
    from autoshorts.original_cycle import review_backlog

    db = sqlite3.connect(":memory:")
    db.execute(
        "CREATE TABLE publications(id INTEGER, video_path TEXT, video_checksum TEXT, "
        "publishing_channel_id TEXT, status TEXT, created_at TEXT)"
    )
    statuses = [
        "READY_FOR_REVIEW",
        "READY_FOR_REVIEW",
        "APPROVED_FOR_PUBLISH",
        "SCHEDULED",
    ]
    for i, status in enumerate(statuses):
        folder = tmp_path / str(i)
        folder.mkdir()
        (folder / "manifest.json").write_text(
            json.dumps(
                {
                    "pipeline": "maquina-preguica-3d",
                    "channel_id": "channel",
                    "checksums": {"video": "sha"},
                }
            )
        )
        when = "2026-11-17T00:00:00+00:00" if i == 1 else "2026-11-01T00:00:00+00:00"
        db.execute(
            "INSERT INTO publications VALUES(?,?,?,?,?,?)",
            (i, str(folder / "video.mp4"), "sha", "channel", status, when),
        )
    assert review_backlog(db, "channel") == 4
    scoped = library_backlog(db, "channel", "2026-11-16T22:00:00+00:00")
    assert scoped == {"backlog": 3, "preserved_legacy_drafts": [0]}
    assert (
        db.execute("SELECT status FROM publications WHERE id=0").fetchone()[0]
        == "READY_FOR_REVIEW"
    )

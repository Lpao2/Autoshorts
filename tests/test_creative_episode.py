import copy
import json

import pytest

from autoshorts.creative_episode import materialize, validate


@pytest.fixture(autouse=True)
def local_channel_selection(monkeypatch):
    from autoshorts import creative_channels

    monkeypatch.setattr(
        creative_channels,
        "load",
        lambda *a, **kw: dict(
            channel_id=creative_channels.ENGINEERING,
            youtube_channel_id="UCBQp-H6k8qxvtQOwMIWizYg",
            google_identity_id="google-a",
            narrator="test",
        ),
    )


def episode():
    scenes = [
        dict(
            plano=f"cena_{i}",
            texto=(
                "Por que isso funciona? Veja como as peças se movem "
                "juntas e explicam o mecanismo."
            ),
            mostra=["mecanismo"],
            camera="perto",
            acao="apontar",
        )
        for i in range(7)
    ]
    return dict(
        schema_version=1,
        title="Como funciona?",
        description="Engenharia em 3D.",
        cover_text="Como funciona?",
        tags=["engenharia"],
        scene_plan=" ".join(p["plano"] for p in scenes),
        scene_js="const planos = " + json.dumps([p["plano"] for p in scenes]),
        script_json=json.dumps(dict(frases=scenes)),
    )


def test_original_has_variable_scene_count():
    assert len(validate(episode())["frases"]) == 7


@pytest.mark.parametrize("change", ["network", "duplicate", "missing", "words"])
def test_rejects_invalid_original(change):
    value = episode()
    script = json.loads(value["script_json"])
    if change == "network":
        value["scene_js"] += '; fetch("https://example.com")'
    elif change == "duplicate":
        script["frases"][1]["plano"] = script["frases"][0]["plano"]
    elif change == "missing":
        script["frases"][1]["mostra"] = []
    else:
        for p in script["frases"]:
            p["texto"] = "Uma frase curta."
    value["script_json"] = json.dumps(script)
    with pytest.raises(ValueError):
        validate(value)


def test_forces_approved_voice_and_private_metadata(tmp_path):
    machine = tmp_path / "machine"
    (machine / "canal").mkdir(parents=True)
    source = machine / "videos/engrenagens-chatterbox-teste"
    source.mkdir(parents=True)
    (source / "metadata.json").write_text(json.dumps(dict(privacy_status="public")))
    voice = dict(
        motor="chatterbox",
        preset="custom",
        exaggeration=0.95,
        temperature=0.65,
        cfg_weight=0.7,
        avaliacao="aprovada",
    )
    (machine / "canal/vozes.json").write_text(
        json.dumps(dict(narradores={"engenharia-expressiva-aprovada-v1": voice}))
    )
    output = tmp_path / "new"
    output.mkdir()
    value = episode()
    before = copy.deepcopy(value)
    materialize(output, machine, value, topic="Irrigação por gotejamento")
    saved = json.loads((output / "roteiro.json").read_text())
    assert saved["frases"][-1]["texto"].endswith("Segue a gente!")
    assert saved["encerramentoAutoShorts"]["plano"] == saved["frases"][-1]["plano"]
    editorial = json.loads((output / "testes/editorial-direction.json").read_text())
    assert editorial["direction_version"] == "editorial-guided-v2"
    assert saved["direcaoVisual"]["cameraPath"] == "shot-anchors-v1"
    assert saved["espacoSeguro"] == {
        "version": 1,
        "required": True,
        "groundRequired": True,
        "environmentRequired": True,
    }
    assert saved["direcaoVisual"] == {
        "version": 1,
        "cameraMotion": "steady",
        "lightingPreset": "depth",
        "annotations": "readable-v2",
        "background": "contextual-v2",
        "editing": "motivated",
        "actorContinuity": "physical",
        "actorFacing": "presentation-v2",
        "acting": "beats",
        "transitions": "continuous-v1",
        "cameraPath": "shot-anchors-v1",
    }
    assert saved["voz"]["motor"] == "chatterbox"
    assert saved["ambienteAutoShorts"]["scenario"] == "fazenda"
    assert saved["trilha"] == {"arquivo": "trilha", "ganho": 0.15}
    assert saved["voz"]["modelo"] == "chatterbox-ptbr-v03"
    assert saved["voz"]["limiteAceleracao"] == 1
    assert "preset" not in saved["voz"]
    assert (
        json.loads((output / "metadata.json").read_text())["privacy_status"]
        == "private"
    )
    assert value == before


def test_fidelity_rejects_extra_words_and_missing_words():
    from autoshorts.creative_speech import fidelity

    record = dict(
        frase=1,
        passed=True,
        expected="A corrente aquece a lâmina e libera a trava do disjuntor.",
        heard="A corrente aquece a lâmina e libera a trava do disjuntor.",
    )
    assert fidelity(record)["passed"]
    record["heard"] += " Uau uau uau!"
    assert not fidelity(record)["passed"]
    record["heard"] = "A corrente libera a trava."
    assert not fidelity(record)["passed"]


@pytest.mark.parametrize("fallback", ["none", None, False, "kokoro", "elevenlabs"])
def test_voice_fallback_matches_local_adapter_contract(tmp_path, fallback):
    from autoshorts.creative_episode import production_voice

    (tmp_path / "canal").mkdir()
    (tmp_path / "canal/vozes.json").write_text(
        json.dumps({"narradores": {"test": {"motor": "chatterbox"}}})
    )
    profile = dict(narrator="test", voice=dict(fallback=fallback), max_speedup=1.05)
    if fallback == "elevenlabs":
        with pytest.raises(ValueError, match="local"):
            production_voice(tmp_path, profile)
    else:
        voice = production_voice(tmp_path, profile)
        if fallback == "kokoro":
            assert voice["fallback"] == dict(motor="kokoro", id="pm_alex")
        else:
            assert "fallback" not in voice


def test_tts_readiness_retries_connection_refused(monkeypatch):
    import urllib.request
    from contextlib import nullcontext

    from autoshorts.creative_episode import wait_for_local_tts

    attempts = []

    def health(url, timeout):
        attempts.append(url)
        if len(attempts) == 1:
            raise ConnectionRefusedError()
        return nullcontext(type("Response", (), {"status": 200})())

    monkeypatch.setattr(urllib.request, "urlopen", health)
    monkeypatch.setattr("autoshorts.creative_episode.time.sleep", lambda _: None)
    wait_for_local_tts("chatterbox")
    assert attempts == ["http://127.0.0.1:3910/health"] * 2


def test_tts_readiness_has_bounded_failure(monkeypatch):
    import urllib.request

    from autoshorts.creative_episode import wait_for_local_tts

    def unavailable(*args, **kwargs):
        raise ConnectionRefusedError()

    monkeypatch.setattr(urllib.request, "urlopen", unavailable)
    with pytest.raises(RuntimeError, match="kokoro service not ready"):
        wait_for_local_tts("kokoro", timeout=0)


def test_failed_paid_call_is_not_repeated(tmp_path, monkeypatch):
    from argparse import Namespace

    from autoshorts import creative_episode as module

    machine = tmp_path / "machine"
    (machine / "videos").mkdir(parents=True)
    (machine / "canal").mkdir()
    (machine / "canal/vozes.json").write_text(
        json.dumps(dict(narradores={"test": dict(motor="kokoro")}))
    )
    (machine / "motor/sons").mkdir(parents=True)
    (machine / "motor/sons/trilha.wav").write_bytes(b"test")
    from autoshorts import creative_channels

    monkeypatch.setattr(
        creative_channels,
        "load",
        lambda *a, **kw: dict(
            music=dict(arquivo="trilha"),
            max_speedup=1.05,
            channel_id=module.CHANNEL,
            youtube_channel_id=module.YOUTUBE,
            google_identity_id="google-a",
            narrator="test",
            voice={},
        ),
    )
    monkeypatch.setattr(module, "context", lambda *_, **kw: "contexto compacto")
    monkeypatch.setattr(
        "autoshorts.visual_catalog.bundle",
        lambda *a, **kw: dict(version=1, environment=None, shared=None),
    )
    calls = []

    def uncertain(*a, **kw):
        calls.append(1)
        raise TimeoutError("uncertain response")

    monkeypatch.setattr(module, "run_codex", uncertain)
    args = Namespace(
        machine=machine,
        canal="engenharia-em-3d",
        tema="Disjuntor",
        revision="1",
        model="explicit-model",
        prepare_only=False,
    )
    with pytest.raises(TimeoutError):
        module.run(args)
    with pytest.raises(RuntimeError, match="no automatic billed retry"):
        module.run(args)
    assert len(calls) == 1


def test_remote_delivery_code_compiles():
    from autoshorts.creative_delivery import REMOTE

    compile(REMOTE, "<remote-delivery>", "exec")


def test_human_rejected_episode_never_reenters_delivery(tmp_path, monkeypatch):
    import hashlib
    from argparse import Namespace

    from autoshorts import creative_episode as module

    machine = tmp_path / "machine"
    (machine / "videos").mkdir(parents=True)
    key = hashlib.sha256(
        json.dumps(["engenharia-em-3d", "topic", "1"], ensure_ascii=False).encode()
    ).hexdigest()[:24]
    tests = machine / "videos" / ("original-" + key) / "testes"
    tests.mkdir(parents=True)
    (tests / "automation.json").write_text(
        json.dumps(
            dict(
                channel_id=module.CHANNEL,
                youtube_channel_id=module.YOUTUBE,
                model="model",
                reasoning_effort="high",
                completed=[],
                human_review=dict(status="REJECTED"),
                receipt=dict(human_review_status="REJECTED"),
            )
        )
    )
    monkeypatch.setattr(
        "autoshorts.creative_delivery.deliver",
        lambda *a, **kw: pytest.fail("Rejected video must not reach delivery"),
    )
    args = Namespace(
        machine=machine,
        canal="engenharia-em-3d",
        tema="topic",
        revision="1",
        model="model",
        reasoning_effort="high",
        deliver=True,
    )
    with pytest.raises(ValueError, match="rejected by human"):
        module.run(args)


def test_speech_repair_changes_only_failed_phrase_and_preserves_attempt(
    tmp_path, monkeypatch
):
    from autoshorts.creative_speech import repair

    monkeypatch.setattr("autoshorts.speech_confirmation.confirm", lambda *_: False)

    (tmp_path / "testes").mkdir()
    text = "A corrente aquece a lâmina e libera a trava do disjuntor."
    good = dict(frase=1, expected=text, heard=text, passed=True)
    bad = dict(frase=2, expected=text, heard="A corrente acabou.", passed=False)
    script = dict(
        voz=dict(seed=42, alinhamento="stale.json"),
        frases=[dict(texto=text), dict(texto=text)],
    )
    (tmp_path / "roteiro.json").write_text(json.dumps(script))
    (tmp_path / "narracao-relatorio.json").write_text("{}")
    calls = []

    def command(root, name, argv, cwd):
        calls.append(name)
        if name.startswith("narration-repair"):
            current = json.loads((root / "roteiro.json").read_text())
            assert "alinhamento" not in current["voz"]
        if name == "speech_qa":
            records = [good, bad] if len(calls) == 1 else [good, dict(good, frase=2)]
            (root / "testes/qa-narracao.json").write_text(
                json.dumps(dict(frases=records, passed=len(calls) != 1))
            )

    repair(tmp_path, ["render"], ["qa"], tmp_path, command)
    saved = json.loads((tmp_path / "roteiro.json").read_text())
    assert "seed" not in saved["frases"][0]
    assert saved["frases"][1]["seed"] == 43
    assert calls == ["speech_qa", "narration-repair-1", "speech_qa"]
    assert (tmp_path / "versoes/speech-attempt-1/qa-narracao.json").exists()


def test_partial_confirmation_does_not_retry_confirmed_segments(tmp_path, monkeypatch):
    from autoshorts.creative_speech import repair

    (tmp_path / "testes").mkdir()
    text = "Você observa uma estrela brilhante e ajusta o instrumento com cuidado."
    bad = [
        dict(frase=i + 1, expected=text, heard="Uma coisa diferente.", passed=False)
        for i in range(2)
    ]
    (tmp_path / "roteiro.json").write_text(
        json.dumps(dict(voz=dict(seed=42), frases=[dict(texto=text), dict(texto=text)]))
    )
    (tmp_path / "narracao-relatorio.json").write_text("{}")
    report = tmp_path / "testes/qa-narracao.json"
    calls = []

    def confirm(root, failed):
        data = json.loads(report.read_text())
        data["frases"][0].update(heard=text, passed=True)
        report.write_text(json.dumps(data))
        return False  # Only one of two was confirmed.

    def command(root, name, argv, cwd):
        calls.append(name)
        if name == "speech_qa":
            data = (
                bad
                if len(calls) == 1
                else [dict(r, heard=text, passed=True) for r in bad]
            )
            report.write_text(json.dumps(dict(passed=False, frases=data)))

    monkeypatch.setattr("autoshorts.speech_confirmation.confirm", confirm)
    repair(tmp_path, ["render"], ["qa"], tmp_path, command)
    saved = json.loads((tmp_path / "roteiro.json").read_text())
    assert "seed" not in saved["frases"][0]
    assert saved["frases"][1]["seed"] == 43
    assert json.loads((tmp_path / "testes/speech-repairs.json").read_text())[
        "attempts"
    ][0]["phrases"] == [2]


def test_public_flag_is_explicit_and_enables_complete_flow(monkeypatch, tmp_path):
    from autoshorts import creative_episode as module

    captured = []
    monkeypatch.setattr(module, "run", lambda args: captured.append(args) or tmp_path)
    assert (
        module.main(
            [
                "--canal",
                "engenharia-em-3d",
                "--tema",
                "Teste de telescópio",
                "--model",
                "test-model",
                "--publicar",
            ]
        )
        == 0
    )
    args = captured[-1]
    assert args.publish_public and args.deliver and args.render
    assert not args.upload_private and args.speech_policy == "balanced"
    assert (
        module.main(
            [
                "--canal",
                "engenharia-em-3d",
                "--tema",
                "Teste de telescópio",
                "--model",
                "test-model",
            ]
        )
        == 0
    )
    assert not captured[-1].publish_public and not captured[-1].deliver
    with pytest.raises(SystemExit):
        module.main(
            [
                "--canal",
                "engenharia-em-3d",
                "--tema",
                "Teste de telescópio",
                "--model",
                "test-model",
                "--publicar",
                "--upload-private",
            ]
        )


def test_visual_review_failure_blocks_even_when_process_returned_success(tmp_path):
    from autoshorts.creative_episode import assert_visual_review

    (tmp_path / "testes").mkdir()
    report = tmp_path / "testes/revisao.txt"
    report.write_text("RESULTADO: CORRIGIR (7 coisas pra corrigir)")
    with pytest.raises(RuntimeError, match="requires corrections"):
        assert_visual_review(tmp_path)
    report.write_text("RESULTADO: APROVADO (avisos para conferir)")
    assert_visual_review(tmp_path)


def test_delivered_episode_is_not_rewritten_when_layout_rules_change(tmp_path):
    import hashlib
    from argparse import Namespace

    from autoshorts.creative_episode import run

    machine = tmp_path / "machine"
    args = Namespace(
        machine=machine,
        canal="engenharia-em-3d",
        tema="Tema antigo",
        revision="1",
        model="saved-model",
        deliver=False,
    )
    key = hashlib.sha256(
        json.dumps([args.canal, args.tema, args.revision], ensure_ascii=False).encode()
    ).hexdigest()[:24]
    root = machine / "videos" / ("original-" + key)
    (root / "testes").mkdir(parents=True)
    (root / "cena.js").write_text("immutable delivered scene")
    (root / "testes/automation.json").write_text(
        json.dumps(
            dict(
                model=args.model,
                completed=["package"],
                receipt=dict(publication_id=100),
            )
        )
    )
    assert run(args) == root
    assert (root / "cena.js").read_text() == "immutable delivered scene"
    assert not (machine / "canal/pecas/autoshorts-layout-seguro.js").exists()


def test_plan_accepts_portuguese_heading_accents_but_code_id_is_exact():
    value = episode()
    script = json.loads(value["script_json"])
    script["frases"][0]["plano"] = "distincao"
    value["script_json"] = json.dumps(script)
    value["scene_js"] = value["scene_js"].replace("cena_0", "distincao")
    value["scene_plan"] = value["scene_plan"].replace("cena_0", "DISTINÇÃO")
    assert validate(value)["frases"][0]["plano"] == "distincao"
    value["scene_js"] = value["scene_js"].replace("distincao", "other")
    with pytest.raises(ValueError, match="Scene missing"):
        validate(value)


def test_local_tts_busy_is_retried_without_reauthoring(tmp_path, monkeypatch):
    from autoshorts.creative_episode import command

    (tmp_path / "testes").mkdir()
    monkeypatch.setenv("AUTOSHORTS_TTS_LOCK", str(tmp_path / "queue.lock"))
    calls = []
    waits = []

    def once(root, name, argv, cwd, timeout):
        calls.append(1)
        if len(calls) == 1:
            (root / "testes" / f"{name}.log").write_text(
                'Error: chatterbox: HTTP 429: {"error": "busy", "retryable": true}'
            )
            raise RuntimeError("worker busy")

    monkeypatch.setattr("autoshorts.creative_episode._command_once", once)
    monkeypatch.setattr("autoshorts.creative_episode.time.sleep", waits.append)
    command(tmp_path, "narration", ["node", "/machine/motor/render.js"], tmp_path)
    assert len(calls) == 2 and waits == [15]
    assert (tmp_path / "testes/narration-busy-1.log").is_file()


def test_other_429_errors_are_not_retried(tmp_path, monkeypatch):
    from autoshorts.creative_episode import command

    (tmp_path / "testes").mkdir()
    monkeypatch.setenv("AUTOSHORTS_TTS_LOCK", str(tmp_path / "queue.lock"))
    calls = []

    def once(root, name, argv, cwd, timeout):
        calls.append(1)
        (root / "testes" / f"{name}.log").write_text("HTTP 429: usage limit")
        raise RuntimeError("not local busy")

    monkeypatch.setattr("autoshorts.creative_episode._command_once", once)
    with pytest.raises(RuntimeError):
        command(tmp_path, "narration", ["node", "/machine/motor/render.js"], tmp_path)
    assert len(calls) == 1


def test_two_local_tts_commands_are_serialized(tmp_path, monkeypatch):
    import concurrent.futures
    import threading
    import time

    from autoshorts.creative_episode import command

    monkeypatch.setenv("AUTOSHORTS_TTS_LOCK", str(tmp_path / "queue.lock"))
    active = 0
    peak = 0
    guard = threading.Lock()

    def once(*args):
        nonlocal active, peak
        with guard:
            active += 1
            peak = max(peak, active)
        time.sleep(0.03)
        with guard:
            active -= 1

    monkeypatch.setattr("autoshorts.creative_episode._command_once", once)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        futures = [
            pool.submit(
                command,
                tmp_path,
                str(i),
                ["node", "/machine/motor/render.js"],
                tmp_path,
            )
            for i in range(2)
        ]
        for f in futures:
            f.result()
    assert peak == 1


@pytest.mark.parametrize(
    "heading", ["PLANO {n} —", "## {n:02d} ·", "CENA {n}:", "{n})"]
)
def test_numbered_visual_plan_binds_exact_narration_not_editorial_heading(heading):
    value = episode()
    script = json.loads(value["script_json"])
    # Use unique lines, so a duplicate/unrelated block cannot masquerade as a match.
    for i, phrase in enumerate(script["frases"]):
        phrase["texto"] += f" Exemplo número {i}."
    value["script_json"] = json.dumps(script)
    value["scene_plan"] = "\n".join(
        f"{heading.format(n=i + 1)} Título editorial\nFala: “{f['texto']}”\n"
        "Ação e câmera documentadas."
        for i, f in enumerate(script["frases"])
    )
    assert validate(value)
    wrong = copy.deepcopy(value)
    wrong["scene_plan"] = wrong["scene_plan"].replace(
        script["frases"][2]["texto"], "Outra fala sem relação."
    )
    with pytest.raises(ValueError, match="cena_2"):
        validate(wrong)
    wrong = copy.deepcopy(value)
    wrong["scene_js"] = wrong["scene_js"].replace("cena_2", "unrelated")
    with pytest.raises(ValueError, match="code"):
        validate(wrong)


@pytest.mark.parametrize(
    "problem", [None, "incomplete", "changed_response", "wrong_model", "wrong_usage"]
)
def test_only_provider_confirmed_completed_authoring_can_resume(tmp_path, problem):
    from autoshorts.creative_episode import completed_authoring

    tests = tmp_path / "testes"
    tests.mkdir()
    value = episode()
    usage = dict(
        provider="codex-cli-chatgpt",
        model="model",
        reasoning_effort="high",
        usage=dict(input_tokens=100, output_tokens=20),
    )
    events = [
        dict(
            type="item.completed",
            item=dict(type="agent_message", text=json.dumps(value)),
        ),
        dict(type="turn.completed", usage=usage["usage"]),
    ]
    if problem == "incomplete":
        events[-1] = dict(type="turn.failed", error=dict(message="usage limit"))
    elif problem == "changed_response":
        value["title"] = "Edited after response"
    elif problem == "wrong_model":
        usage["model"] = "other"
    elif problem == "wrong_usage":
        events[-1]["usage"] = dict(input_tokens=999)
    (tests / "model-response.json").write_text(json.dumps(value))
    (tests / "model-usage.json").write_text(json.dumps(usage))
    (tests / "codex-events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
    result = completed_authoring(tmp_path, "model", "high")
    assert bool(result) is (problem is None)


def test_complex_didactic_word_budget_and_materialized_policy(tmp_path):
    value = episode()
    script = json.loads(value["script_json"])
    # 245 words: accepted for explicit complexity; rejected by the legacy budget.
    for p in script["frases"]:
        p["texto"] = " ".join(["Veja como esta força dobra a peça"] * 5)
    script["didatica"] = dict(
        version=1,
        complexidade="complexa",
        ideiaCentral="A força aumenta uma deformação inicial.",
        ancoraConcreta="Veja como esta força dobra a peça",
        ponteParaMecanismo="Veja como esta força dobra a peça",
        justificativaComplexidade="Duas condições exigem demonstração e comparação.",
        termosEssenciais=[],
    )
    value["script_json"] = json.dumps(script)
    assert len(" ".join(p["texto"] for p in validate(value)["frases"]).split()) == 245
    machine = tmp_path / "machine"
    (machine / "canal").mkdir(parents=True)
    (machine / "canal/vozes.json").write_text(
        json.dumps(
            dict(
                narradores={
                    "engenharia-expressiva-aprovada-v1": dict(
                        motor="chatterbox", preset="custom"
                    )
                }
            )
        )
    )
    root = tmp_path / "new"
    root.mkdir()
    materialize(root, machine, value)
    manifest = json.loads((root / "testes/editorial-direction.json").read_text())
    assert manifest["direction_version"] == "editorial-cinematic-v4"
    assert manifest["educational_policy"]["target_seconds"] == [90, 120]
    script.pop("didatica")
    value["script_json"] = json.dumps(script)
    with pytest.raises(ValueError, match="100..230"):
        validate(value)


def test_missing_mechanism_is_reported_as_resource_gap():
    value = episode()
    value["scene_js"] = (
        "window.CENA={statusProducao:'bloqueado_por_incompatibilidade_de_recurso'};"
    )
    with pytest.raises(ValueError, match="VISUAL_RESOURCE_UNAVAILABLE"):
        validate(value)

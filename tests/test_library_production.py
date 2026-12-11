import copy
import json
from pathlib import Path

import pytest

from autoshorts.library_production import normalize, validate
from autoshorts.recipe_compiler import compile_library_plan


def fixture():
    shots = []
    for i in range(10):
        shots.append(
            {
                "id": f"shot_{i}",
                "text": (
                    "Nesta demonstração observamos o caminho do movimento entre os "
                    "componentes do conjunto e comparamos as duas saídas para "
                    "compreender melhor o funcionamento em curva."
                ),
                "camera": "ator" if i == 0 else "cta" if i == 9 else "interior",
                "action": "curva",
                "gesture": "explicar",
                "events": [],
            }
        )
    return {"version": 1, "title": "Teste", "cover": "Teste", "shots": shots}


def test_unknown_model_code_and_ambiguous_cues_rejected():
    plan = fixture()
    validate(plan)
    bad = copy.deepcopy(plan)
    bad["shots"][2]["javascript"] = "alert(1)"
    with pytest.raises(ValueError, match="fields"):
        validate(bad)
    bad = copy.deepcopy(plan)
    bad["shots"][2]["camera"] = "invented"
    with pytest.raises(ValueError, match="capability"):
        validate(bad)
    bad = copy.deepcopy(plan)
    bad["shots"][2]["events"] = [{"word": "do", "label": "X"}]
    with pytest.raises(ValueError, match="Ambiguous"):
        validate(bad)


def test_short_question_is_allowed_only_at_the_requested_opening():
    plan = fixture()
    plan["shots"][0]["text"] = "Por que a base do pilar é mais larga?"
    plan["shots"][1]["text"] += " Assim, a base distribui o peso sobre uma área maior."
    validate(plan, allow_short_opening=True)
    with pytest.raises(ValueError, match="Speech invalid"):
        validate(plan)
    plan["shots"][1]["text"] = plan["shots"][0]["text"]
    with pytest.raises(ValueError, match="Speech invalid"):
        validate(plan, allow_short_opening=True)


def test_native_compiler_is_data_only_and_keeps_cinematic_contract():
    plan = fixture()
    plan["title"] = '</script>"; evil()'
    text = compile_library_plan(
        plan, adapter="transmission-differential-v1", channel_name="Motor Aberto"
    )
    assert "__LIBRARY_PLAN__" not in text
    assert "planPose" in text and "room.frame(K.camera)" in text
    assert "K.MPCozyMecanicaManutencaoV1.criar" in text
    assert json.dumps(plan["title"]) in text
    with pytest.raises(ValueError, match="adapter"):
        compile_library_plan(plan, adapter="eval", channel_name="Motor Aberto")


def test_repairs_preserve_semantics_and_raw_fields():
    plan, repairs = normalize(
        "```json\n" + json.dumps(fixture()).replace('"shots"', '"scenes"') + "\n```"
    )
    validate(plan)
    assert repairs == ["removed_json_fence", "scenes_to_shots"]


def test_paid_route_rejected_before_any_network(monkeypatch):
    from autoshorts import library_production as module

    called = []
    monkeypatch.setattr(module, "remote", lambda *a, **k: called.append(a))
    with pytest.raises(ValueError, match="free model"):
        module.complete([], model="deepseek/paid-model")
    assert called == []


@pytest.mark.parametrize(
    "source,headers,expected,delay",
    [
        ("upstream_provider_shared_pool", {}, ["primary", "alternate"], []),
        ("openrouter_free_tier_per_minute", {"Retry-After": "12"}, ["primary", "primary"], [13]),
        ("openrouter_free_tier_daily", {}, ["primary"], []),
        (None, {}, ["primary"], []),
    ],
)
def test_only_confirmed_openrouter_capacity_limits_trigger_recovery(
    monkeypatch, source, headers, expected, delay
):
    from autoshorts import ai_openrouter as client

    called, waited = [], []
    rejection = client.rate_limit({"limit_source": source}, headers)

    def request(model, messages, *, max_tokens, bounded_reasoning):
        assert bounded_reasoning
        called.append(model)
        if len(called) == 1:
            raise rejection
        return {"requested_model": model}

    monkeypatch.setattr(client, "complete_free", request)
    monkeypatch.setattr(client.time, "sleep", waited.append)
    if len(expected) == 1:
        with pytest.raises(client.RateLimited):
            client.complete_with_capacity_recovery("primary", "alternate", [])
    else:
        result = client.complete_with_capacity_recovery("primary", "alternate", [])
        assert result["requested_model"] == expected[-1]
    assert called == expected
    assert waited == delay


def test_second_free_alternative_requires_a_second_rejection(monkeypatch):
    from autoshorts import ai_openrouter as client

    calls = []

    def request(model, messages, **options):
        assert options["max_tokens"] == (100_000 if model == "primary" else 8192)
        calls.append(model)
        if model != "third":
            raise client.RateLimited(client.UPSTREAM_LIMIT)
        return {"requested_model": model}

    monkeypatch.setattr(client, "complete_free", request)
    result = client.complete_with_capacity_recovery(
        "primary", ("second", "third"), [], max_tokens=100_000
    )
    assert calls == ["primary", "second", "third"]
    assert result["requested_model"] == "third"

    def interrupted(model, messages, **options):
        if model == "second":
            calls.append(model)
            raise client.StreamIncomplete("EOF during content")
        return request(model, messages, **options)

    calls.clear()
    monkeypatch.setattr(client, "complete_free", interrupted)
    with pytest.raises(client.StreamIncomplete):
        client.complete_with_capacity_recovery(
            "primary", ("second", "third"), [], max_tokens=100_000
        )
    assert calls == ["primary", "second"]


def test_stream_reports_cutoff_separately_from_missing_terminator():
    from autoshorts import ai_openrouter as client

    terminal = b'data: {"choices":[{"finish_reason":"length"}],"usage":{"cost":0}}\n'
    with pytest.raises(client.StreamIncomplete, match="fim=length"):
        client.collect_sse([terminal, b"data: [DONE]\n"])
    with pytest.raises(client.StreamIncomplete, match=r"antes de \[DONE\]"):
        client.collect_sse([terminal.replace(b"length", b"stop")])


@pytest.mark.parametrize("outcome", ["zero-cost", "unknown-cost", "partial-text", "interrupted"])
def test_empty_terminal_response_can_use_one_alternate(monkeypatch, outcome):
    from autoshorts import ai_openrouter as client

    event = {"choices": [{"finish_reason": "length"}]}
    if outcome != "unknown-cost":
        event["usage"] = {"cost": 0}
    if outcome == "partial-text":
        event["choices"][0]["delta"] = {"content": "partial"}
    frames = [b"data: " + json.dumps(event).encode()]
    if outcome != "interrupted":
        frames.append(b"data: [DONE]")
    calls = []

    def request(model, messages, **options):
        calls.append(model)
        return client.collect_sse(frames)

    monkeypatch.setattr(client, "complete_free", request)
    with pytest.raises(client.StreamIncomplete):
        client.complete_with_capacity_recovery("primary", ("second", "third"), [])
    assert calls == (["primary", "second"] if outcome == "zero-cost" else ["primary"])


def test_production_accepts_zero_cost_alternate_after_empty_output(monkeypatch):
    from autoshorts import library_production as module

    alternate = module.FREE_CAPACITY_FALLBACKS[0]
    result = {
        "requested_model": alternate,
        "model": alternate,
        "primary_model": module.MODEL,
        "capacity_fallback_reason": module.EMPTY_OUTPUT_FALLBACK,
        "cost_confirmed_zero": True,
        "finish_reason": "stop",
        "usage": {"cost": 0},
    }
    monkeypatch.setattr(module, "remote", lambda *args, **kwargs: result)
    assert module.complete([]) == result
    result["usage"] = {"cost": 1}
    with pytest.raises(ValueError, match="zero cost"):
        module.complete([])


def test_free_route_preserves_models_reasoning_defaults():
    from autoshorts import ai_openrouter as client

    model = {
        "id": "example/model:free",
        "architecture": {"output_modalities": ["text"]},
        "pricing": {"prompt": 0, "completion": 0},
        "supported_parameters": ["reasoning"],
    }
    direct, = client.free_catalog([{**model, "reasoning": {"default_enabled": False}}])
    assert "reasoning" not in client.make_payload(direct, [], bounded_reasoning=True)
    mandatory, = client.free_catalog([{**model, "reasoning": {"mandatory": True}}])
    assert client.make_payload(mandatory, [], bounded_reasoning=True)["reasoning"] == {"exclude": True}


def test_transport_failure_checkpoint_prevents_repeated_requests(tmp_path, monkeypatch):
    from autoshorts import library_production as module

    called = []

    def fail(*args, **kwargs):
        called.append(args)
        raise RuntimeError("transport interrupted")

    monkeypatch.setattr(module, "complete", fail)
    with pytest.raises(RuntimeError, match="transport"):
        module.agent_checkpoint(tmp_path, "writer", [], "example/model:free")
    with pytest.raises(RuntimeError, match="checkpoint"):
        module.agent_checkpoint(tmp_path, "writer", [], "example/model:free")
    assert len(called) == 1
    assert (
        json.loads((tmp_path / "writer-error.json").read_text())["error"]
        == "transport interrupted"
    )


@pytest.mark.parametrize("role,expected_budget", [
    ("writer", 100_000), ("review", 100_000), ("asset-director", 32_768),
])
def test_ernie_token_budget_by_production_role(tmp_path, monkeypatch, role, expected_budget):
    from autoshorts import library_production as module

    def complete_on_server(_code, payload):
        assert payload["max_tokens"] == expected_budget
        return {
            "requested_model": module.MODEL,
            "model": module.MODEL,
            "finish_reason": "stop",
            "cost_confirmed_zero": True,
            "usage": {"cost": 0},
        }

    monkeypatch.setattr(module, "remote", complete_on_server)
    module.agent_checkpoint(tmp_path, role, [], module.MODEL)
    started = json.loads((tmp_path / (role + "-started.json")).read_text())
    assert started["max_tokens"] == expected_budget


def test_completed_plan_resumes_without_ai_request(tmp_path, monkeypatch):
    from autoshorts import library_production as module

    (tmp_path / "plan-reviewed.json").write_text(json.dumps(fixture()))
    monkeypatch.setattr(
        module, "complete", lambda *a: pytest.fail("Unexpected AI replay")
    )
    assert (
        module.generate(
            tmp_path, Path("/unused"), Path("/unused"), "motor-aberto", "diferencial"
        )
        == fixture()
    )


def test_orthographic_axle_variants_align_but_steering_meaning_stays_strict():
    from autoshorts.creative_speech import fidelity
    from autoshorts.speech_validation import units, words

    assert words("semieixos") == words("semi-eixos") == words("semi eixos")
    assert units([{"text": "semieixos"}]) == [
        {"text": "semi", "sources": [0]},
        {"text": "eixos", "sources": [0]},
    ]
    result = fidelity(
        {
            "frase": 1,
            "expected": "O piloto precisa esterçar.",
            "heard": "O piloto precisa estressar.",
            "passed": True,
        }
    )
    assert result["passed"] is False
    assert "TECHNICAL_TERM_MISMATCH" in result["reasons"]


def test_resumed_job_rejects_a_different_channel(tmp_path):
    from autoshorts.library_production import generate

    (tmp_path / "plan-reviewed.json").write_text(json.dumps(fixture()))
    generate(tmp_path, Path("/unused"), Path("/unused"), "motor-aberto", "diferencial")
    with pytest.raises(ValueError, match="input differs"):
        generate(
            tmp_path, Path("/unused"), Path("/unused"), "other-channel", "diferencial"
        )


def test_actor_gesture_stays_in_the_rig_range_for_long_phrases():
    # Long-format phrases can run past 24 s; the cozy rig refuses gestures over 12 s (Motor Aberto, 11/12).
    from autoshorts import library_production as prod

    source = prod.ASSET.read_text()
    assert "cycle=Math.min(12,Math.max(.35,half))" in source

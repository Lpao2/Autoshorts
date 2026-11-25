import hashlib
import json
from dataclasses import replace

import pytest

from autoshorts.automation_config import PublishingChannel
from autoshorts.channel_production import ChannelProduction, ProductionBudget
from autoshorts.script_contract import SLOTS, validate_script
from autoshorts.script_writer import complete, connect, export, generate, prepare
from autoshorts.topic_planner import plan


@pytest.fixture
def sample():
    return {
        "schema_version": 1,
        "title": "Por que a redução aumenta o torque?",
        "description": "Entenda uma transmissão simples.",
        "tags": ["engenharia"],
        "cover_text": "Menos velocidade, mais torque",
        "scenes": [
            {
                "slot": slot,
                ("caption"): (
                    "O torque permite transmitir movimento entre as "
                    "engrenagens e movimentar uma carga."
                ),
            }
            for slot, _ in SLOTS
        ],
    }


@pytest.fixture
def setup(tmp_path):
    from types import SimpleNamespace

    db = connect(tmp_path / "state.db")
    profile = ChannelProduction(
        description="Máquinas 3D",
        editorial_line="Engenharia acessível",
        audience="Curiosos",
        recipes=("engrenagens-14",),
        budget=ProductionBudget(
            gemini_per_video=0.1,
            daily_total=1,
            script_input_tokens=16000,
            script_output_tokens=2000,
        ),
    )
    c = PublishingChannel(
        "engineering",
        "Engenharia em 3D",
        1,
        youtube_channel_id="UC-example",
        production_profile=profile,
    )
    value = dict(
        feasible=True,
        topic="Relação de transmissão",
        title="Torque e velocidade",
        angle="Redução",
        reason="Explicação visual",
        recipe="engrenagens-14",
    )
    client = SimpleNamespace(
        models=SimpleNamespace(
            generate_content=lambda **kwargs: SimpleNamespace(
                parsed=value,
                usage_metadata=SimpleNamespace(
                    prompt_token_count=100, total_token_count=200
                ),
            )
        )
    )
    plan(db, c, "topic-1", model="gemini-3.8-flash", client=client)
    yield db, c
    db.close()


def test_prepare_snapshot_and_idempotence(setup):
    db, c = setup
    row = prepare(db, c, "topic-1", "script-1")
    assert row == prepare(db, c, "topic-1", "script-1")
    assert row["state"] == "PREPARED"
    req = json.loads(row["request_json"])
    assert "history" not in req
    assert len(req["slots"]) == 14
    with pytest.raises(ValueError):
        prepare(db, c, "topic-1", "script-2")
    with pytest.raises(ValueError):
        prepare(db, replace(c, channel_id="other"), "topic-1", "script-1")


def test_handoff_phonetics_and_immutable_export(setup, sample, tmp_path):
    db, c = setup
    prepare(db, c, "topic-1", "script-1")
    row = complete(db, "script-1", sample, {"provider": "test"})
    assert row["state"] == "READY_FOR_PRODUCTION"
    out = json.loads(row["handoff_json"])
    assert "torque" in out["scenes"][0]["caption"]
    assert "tórque" in out["scenes"][0]["speech"]
    assert out["worker_adapter_ready"] is False
    assert (
        db.execute("SELECT state FROM editorial_topic_plans").fetchone()[0]
        == "SCRIPT_READY"
    )
    target = tmp_path / "bundle"
    export(db, "script-1", target)
    export(db, "script-1", target)
    manifest = json.loads((target / "manifest.json").read_text())
    assert (
        manifest["files"][0]["sha256"]
        == hashlib.sha256((target / "script.json").read_bytes()).hexdigest()
    )
    assert complete(db, "script-1", sample, {"provider": "another"}) == row
    changed = dict(sample, title="Different")
    with pytest.raises(ValueError, match="immutable"):
        complete(db, "script-1", changed, {})
    (target / "script.json").write_text("other")
    with pytest.raises(ValueError, match="overwrite"):
        export(db, "script-1", target)


@pytest.mark.parametrize(
    "change", ["scene-order", "short", "javascript", "wrong-version", "long-title"]
)
def test_bad_script_rejected(sample, change):
    if change == "scene-order":
        sample["scenes"][0]["slot"] = "motor"
    elif change == "short":
        sample["scenes"] = sample["scenes"][:1]
    elif change == "javascript":
        sample["code"] = "alert(1)"
    elif change == "wrong-version":
        sample["schema_version"] = True
    else:
        sample["title"] = "x" * 101
    with pytest.raises(ValueError):
        validate_script(sample)


def test_generation_is_one_call_and_resumable(setup, sample):
    db, c = setup
    prepare(db, c, "topic-1", "script-1")
    calls = []

    def provider(prompt, **kwargs):
        calls.append(prompt)
        return sample, {
            "provider": "fake",
            "usage": {"input_tokens": 500, "output_tokens": 600},
        }

    first = generate(
        db, c, "script-1", model="configured-model", allow_codex=True, provider=provider
    )
    assert first == generate(
        db, c, "script-1", model="configured-model", allow_codex=True, provider=provider
    )
    assert len(calls) == 1


def test_zero_tokens_and_explicit_enable_block(setup):
    db, c = setup
    prepare(db, c, "topic-1", "script-1")

    def forbidden(*a, **kw):
        raise AssertionError("Must not call")

    with pytest.raises(ValueError, match="disabled"):
        generate(db, c, "script-1", model="model", provider=forbidden)
    c = replace(
        c, production_profile=replace(c.production_profile, budget=ProductionBudget())
    )
    with pytest.raises(ValueError, match="budget"):
        generate(db, c, "script-1", model="model", allow_codex=True, provider=forbidden)
    assert db.execute("SELECT state FROM editorial_scripts").fetchone()[0] == "PREPARED"


def test_failure_does_not_retry(setup):
    db, c = setup
    prepare(db, c, "topic-1", "script-1")
    calls = []

    def timeout(*a, **kw):
        calls.append(1)
        raise TimeoutError()

    with pytest.raises(TimeoutError):
        generate(db, c, "script-1", model="model", allow_codex=True, provider=timeout)
    with pytest.raises(ValueError, match="retry"):
        generate(db, c, "script-1", model="model", allow_codex=True, provider=timeout)
    assert len(calls) == 1
    assert (
        db.execute("SELECT state FROM editorial_scripts").fetchone()[0]
        == "NEEDS_RECONCILIATION"
    )


def test_invalid_model_output_records_usage(setup):
    db, c = setup
    prepare(db, c, "topic-1", "script-1")
    with pytest.raises(ValueError):
        generate(
            db,
            c,
            "script-1",
            model="model",
            allow_codex=True,
            provider=lambda *a, **kw: (
                {},
                {"provider": "fake", "usage": {"input_tokens": 50}},
            ),
        )
    row = db.execute("SELECT * FROM editorial_scripts").fetchone()
    assert row["state"] == "NEEDS_RECONCILIATION"
    assert json.loads(row["usage_json"])["usage"]["input_tokens"] == 50


@pytest.mark.parametrize("effort", ["low", "xhigh"])
def test_codex_subprocess_adapter_with_fake_executable(
    tmp_path, monkeypatch, sample, effort
):
    from autoshorts.codex_script_provider import run_codex

    fake = tmp_path / "fake-codex"
    fake.write_text(
        """#!/usr/bin/env python3
import sys,json,os
from pathlib import Path
if sys.argv[1:]==["login","status"]:
    print("Logged in using ChatGPT")
    sys.exit()
assert "--ignore-user-config" in sys.argv and "read-only" in sys.argv
assert 'model_reasoning_effort=' + json.dumps(__EFFORT__) in sys.argv
assert "OPENAI_API_KEY" not in os.environ and "GEMINI_API_KEY" not in os.environ
assert "texto" in sys.stdin.read()
Path(sys.argv[sys.argv.index("--output-last-message")+1]).write_text(__RESULT__)
print(json.dumps({"type":"turn.completed","usage":{
    "input_tokens":100,"output_tokens":200}}))
""".replace("__RESULT__", repr(json.dumps(sample))).replace("__EFFORT__", repr(effort))
    )
    fake.chmod(0o700)
    monkeypatch.setenv("OPENAI_API_KEY", "not-a-real-key")
    monkeypatch.setenv("GEMINI_API_KEY", "not-a-real-key")
    result, usage = run_codex(
        "texto", executable=str(fake), model="configured-model", reasoning_effort=effort
    )
    assert result == sample
    assert usage["usage"]["output_tokens"] == 200
    assert usage["reasoning_effort"] == effort


def test_failed_plan_cannot_prepare(setup):
    db, c = setup
    with db:
        db.execute("UPDATE editorial_topic_plans SET state='REJECTED_DUPLICATE'")
    with pytest.raises(ValueError, match="AWAITING_SCRIPT"):
        prepare(db, c, "topic-1", "script-1")


def test_token_overrun_preserves_usage_and_blocks_handoff(setup, sample):
    db, c = setup
    prepare(db, c, "topic-1", "script-1")
    with pytest.raises(ValueError, match="exceeded"):
        generate(
            db,
            c,
            "script-1",
            model="model",
            allow_codex=True,
            provider=lambda *a, **kw: (sample, {"usage": {"output_tokens": 2001}}),
        )
    row = db.execute("SELECT * FROM editorial_scripts").fetchone()
    assert row["state"] == "NEEDS_RECONCILIATION"
    assert json.loads(row["usage_json"])["usage"]["output_tokens"] == 2001
    assert row["handoff_json"] is None


def test_codex_timeout_only_terminates_owned_process(monkeypatch):
    import subprocess
    from types import SimpleNamespace
    from unittest.mock import Mock

    from autoshorts.codex_script_provider import run_codex

    monkeypatch.setattr(
        subprocess,
        "run",
        lambda *a, **kw: SimpleNamespace(
            returncode=0, stdout="Logged in using ChatGPT", stderr=""
        ),
    )
    child = Mock(pid=424242)
    child.communicate.side_effect = subprocess.TimeoutExpired("codex", 10)
    monkeypatch.setattr(subprocess, "Popen", lambda *a, **kw: child)
    killed = []
    monkeypatch.setattr("os.killpg", lambda pid, sig: killed.append(pid))
    with pytest.raises(subprocess.TimeoutExpired):
        run_codex("text", model="configured-model", timeout=10)
    assert killed == [424242]
    child.wait.assert_called_once_with(timeout=3)


def test_codex_rejects_api_auth_before_generation(monkeypatch):
    import subprocess
    from types import SimpleNamespace

    from autoshorts.codex_script_provider import run_codex

    monkeypatch.setattr(
        subprocess,
        "run",
        lambda *a, **kw: SimpleNamespace(
            returncode=0, stdout="Logged in using API key", stderr=""
        ),
    )
    with pytest.raises(ValueError, match="no API fallback"):
        run_codex("text", model="configured-model")


def test_confirmed_cli_allowance_failure_keeps_evidence_and_has_specific_error(
    tmp_path,
):
    from autoshorts.codex_script_provider import CodexUsageLimitError, run_codex

    fake = tmp_path / "fake-codex-limit"
    fake.write_text(
        "#!/usr/bin/env python3\nimport sys,json\n"
        "if sys.argv[1:]==['login','status']:\n"
        " print('Logged in using ChatGPT'); sys.exit(0)\n"
        "sys.stdin.read()\n"
        "print(json.dumps({'type':'turn.failed',"
        "'error':{'message':'You have hit your usage limit'}}))\n"
        "sys.exit(1)\n"
    )
    fake.chmod(0o700)
    evidence = tmp_path / "evidence"
    with pytest.raises(CodexUsageLimitError, match="usage limit"):
        run_codex("text", executable=str(fake), model="model", evidence_dir=evidence)
    assert "turn.failed" in (evidence / "codex-events.jsonl").read_text()


def test_limit_detection_never_reads_agent_content_as_provider_error(tmp_path):
    from autoshorts.codex_script_provider import usage_limit_message

    path = tmp_path / "events.jsonl"
    path.write_text(
        json.dumps(dict(type="item.completed", item=dict(text="hit your usage limit")))
    )
    assert usage_limit_message(path) is None
    path.write_text(
        json.dumps(dict(type="turn.failed", error=dict(message="connection reset")))
    )
    assert usage_limit_message(path) is None


def test_completed_turn_never_replayed_after_later_quota_failure(tmp_path):
    import json

    from autoshorts.codex_script_provider import usage_limit_message

    p = tmp_path / "events.jsonl"
    p.write_text(
        "\n".join(
            json.dumps(e)
            for e in [
                {"type": "turn.completed", "usage": {"input_tokens": 12}},
                {
                    "type": "turn.failed",
                    "error": {"message": "You have hit your usage limit"},
                },
            ]
        )
    )
    assert usage_limit_message(p) is None

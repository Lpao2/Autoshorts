import pytest

from autoshorts.script_runner import execute


@pytest.fixture
def setup(tmp_path):
    return (
        {
            "schema_version": 1,
            "enabled": True,
            "spool": str(tmp_path / "spool"),
            "allowed_models": ["configured-model"],
            "timeout_seconds": 180,
        },
        {
            "schema_version": 1,
            "action": "generate",
            "request_id": "script-1",
            "prompt": "Small prompt",
            "model": "configured-model",
            "timeout": 180,
        },
    )


def test_runner_persists_and_never_repeats_call(setup):
    config, payload = setup
    calls = []

    def fake(*a, **kw):
        calls.append(1)
        return {"title": "Test"}, {"usage": {}}

    first = execute(config, payload, provider=fake)
    assert first["state"] == "DONE"
    assert execute({**config, "enabled": False}, payload, provider=fake) == first
    assert execute(config, {"action": "status", "request_id": "script-1"}) == first
    assert len(calls) == 1
    with pytest.raises(ValueError):
        execute(config, {**payload, "prompt": "Changed"}, provider=fake)


def test_runner_uncertain_failure_not_retried(setup):
    config, payload = setup
    calls = []

    def fail(*a, **kw):
        calls.append(1)
        raise TimeoutError()

    with pytest.raises(TimeoutError):
        execute(config, payload, provider=fail)
    assert execute(config, payload, provider=fail)["state"] == "NEEDS_RECONCILIATION"
    assert len(calls) == 1


def test_disabled_runner_has_no_paid_call(setup):
    config, payload = setup
    with pytest.raises(ValueError, match="disabled"):
        execute(
            {**config, "enabled": False},
            payload,
            provider=lambda *a, **kw: pytest.fail("Called"),
        )
    assert (
        execute(config, {"action": "status", "request_id": "script-1"})["state"]
        == "NOT_FOUND"
    )


@pytest.mark.parametrize(
    "change",
    [
        {"request_id": "../escape"},
        {"model": "unapproved"},
        {"timeout": 1000},
        {"prompt": "x" * 20000},
        {"command": "arbitrary"},
    ],
)
def test_runner_rejects_invalid_requests(setup, change):
    config, payload = setup
    with pytest.raises(ValueError):
        execute(
            config,
            {**payload, **change},
            provider=lambda *a, **kw: pytest.fail("Called"),
        )

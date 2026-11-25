from dataclasses import replace
from types import SimpleNamespace

import pytest

from autoshorts.automation_config import PublishingChannel
from autoshorts.channel_production import ChannelProduction, ProductionBudget
from autoshorts.topic_planner import connect, context_for, plan


class Client:
    def __init__(self, value=None, error=None):
        self.models = self
        self.calls = 0
        self.error = error
        self.value = value or {
            "feasible": True,
            "topic": "Por que dentes de engrenagem têm esse formato?",
            "title": "O segredo no formato dos dentes",
            "angle": "Contato entre dentes",
            "reason": "Explicação visual acessível",
            "recipe": "engrenagens-14",
        }

    def generate_content(self, **kwargs):
        self.calls += 1
        if self.error:
            raise self.error
        return SimpleNamespace(
            parsed=self.value.copy(),
            usage_metadata=SimpleNamespace(
                prompt_token_count=100, total_token_count=300
            ),
        )


@pytest.fixture
def setup(tmp_path):
    db = connect(tmp_path / "state.db")
    profile = ChannelProduction(
        description="Máquinas em 3D",
        editorial_line="Engenharia acessível",
        audience="Curiosos",
        recipes=("engrenagens-14",),
        budget=ProductionBudget(gemini_per_video=0.1, daily_total=0.2),
    )
    channel = PublishingChannel(
        "engineering", "Engenharia", 1, production_profile=profile
    )
    yield db, channel
    db.close()


def test_plan_idempotence_and_reservation(setup):
    db, channel = setup
    client = Client()
    first = plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
    assert first["state"] == "AWAITING_SCRIPT"
    assert first["charged_usd"] > 0
    assert first["reserved_usd"] >= first["charged_usd"]
    second = plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
    assert first == second
    assert client.calls == 1
    with pytest.raises(ValueError, match="outro canal"):
        plan(
            db,
            replace(channel, channel_id="other"),
            "topic-1",
            model="gemini-3.8-flash",
            client=client,
        )


def test_duplicate_and_published_history(setup):
    db, channel = setup
    db.execute(
        "CREATE TABLE publications (id INTEGER, publishing_channel_id TEXT, title TEXT)"
    )
    db.execute(
        "INSERT INTO publications VALUES (1,?,?)",
        (channel.channel_id, Client().value["title"]),
    )
    db.commit()
    result = plan(db, channel, "topic-1", model="gemini-3.8-flash", client=Client())
    assert result["state"] == "REJECTED_DUPLICATE"
    assert len(context_for(db, channel)["history"]["plans"]) == 1


def test_reserved_topic_blocks_rewording(setup):
    db, channel = setup
    plan(db, channel, "topic-1", model="gemini-3.8-flash", client=Client())
    result = plan(db, channel, "topic-2", model="gemini-3.8-flash", client=Client())
    assert result["state"] == "REJECTED_DUPLICATE"


@pytest.mark.parametrize(
    "budget",
    [ProductionBudget(), ProductionBudget(gemini_per_video=0.001, daily_total=0.2)],
)
def test_budget_blocks_before_call(setup, budget):
    db, channel = setup
    channel = replace(
        channel, production_profile=replace(channel.production_profile, budget=budget)
    )
    client = Client()
    with pytest.raises(ValueError, match="Orçamento"):
        plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
    assert client.calls == 0
    assert db.execute("SELECT COUNT(*) FROM editorial_topic_plans").fetchone()[0] == 0


def test_unknown_model_blocks_before_call(setup):
    db, channel = setup
    client = Client()
    with pytest.raises(ValueError, match="Preço"):
        plan(db, channel, "topic-1", model="unknown-model", client=client)
    assert client.calls == 0


def test_uncertain_network_error_is_not_retried(setup):
    db, channel = setup
    client = Client(error=TimeoutError("network"))
    with pytest.raises(RuntimeError):
        plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
    assert client.calls == 1
    retry = plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
    assert retry["state"] == "NEEDS_RECONCILIATION"
    assert retry["reserved_usd"] > 0
    assert client.calls == 1


def test_invalid_response_still_accounts_usage(setup):
    db, channel = setup
    client = Client({"feasible": True, "unexpected": 1})
    with pytest.raises(ValueError):
        plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
    row = db.execute("SELECT * FROM editorial_topic_plans").fetchone()
    assert row["state"] == "NEEDS_RECONCILIATION"
    assert row["charged_usd"] > 0
    assert row["usage_json"]


def test_recipe_validation(setup):
    db, channel = setup
    client = Client()
    client.value["recipe"] = "planetary-new"
    with pytest.raises(ValueError, match="receita"):
        plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)


def test_no_viable_topic_is_valid_result(setup):
    db, channel = setup
    client = Client(
        {
            "feasible": False,
            "topic": "",
            "title": "",
            "angle": "",
            "reason": "Sem novidade viável",
            "recipe": "",
        }
    )
    assert (
        plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)["state"]
        == "NO_VIABLE_TOPIC"
    )


def test_daily_reservation_and_monthly_existing_usage(setup, monkeypatch):
    db, channel = setup
    first = plan(db, channel, "topic-1", model="gemini-3.8-flash", client=Client())
    budget = replace(
        channel.production_profile.budget, daily_total=first["reserved_usd"] * 1.5
    )
    channel = replace(
        channel, production_profile=replace(channel.production_profile, budget=budget)
    )
    with pytest.raises(ValueError, match="Limite diário"):
        plan(db, channel, "topic-2", model="gemini-3.8-flash", client=Client())
    monkeypatch.setenv("AUTOSHORTS_GEMINI_MONTHLY_BUDGET_USD", "0")
    with pytest.raises(ValueError, match="mensal"):
        plan(
            db,
            replace(
                channel,
                production_profile=replace(
                    channel.production_profile,
                    budget=ProductionBudget(gemini_per_video=0.1, daily_total=1),
                ),
            ),
            "topic-2",
            model="gemini-3.8-flash",
            client=Client(),
        )


def test_active_request_prevents_second_paid_call(setup):
    db, channel = setup
    plan(db, channel, "topic-1", model="gemini-3.8-flash", client=Client())
    db.execute("UPDATE editorial_topic_plans SET state='REQUESTING'")
    db.commit()
    with pytest.raises(ValueError, match="reconciliação"):
        plan(db, channel, "topic-2", model="gemini-3.8-flash", client=Client())


def test_base_schema_and_other_channels_untouched(setup):
    db, channel = setup
    db.execute("PRAGMA user_version=31")
    db.execute(
        "CREATE TABLE publications (id INTEGER, publishing_channel_id TEXT, title TEXT)"
    )
    db.execute("INSERT INTO publications VALUES (15,'other','Old title')")
    db.commit()
    assert context_for(db, channel)["history"]["publications"] == []
    plan(db, channel, "topic-1", model="gemini-3.8-flash", client=Client())
    assert db.execute("PRAGMA user_version").fetchone()[0] == 31
    assert tuple(db.execute("SELECT * FROM publications").fetchone()) == (
        15,
        "other",
        "Old title",
    )


def test_two_connections_share_idempotence(setup):
    db, channel = setup
    filename = db.execute("PRAGMA database_list").fetchone()[2]
    other = connect(filename)
    client = Client()
    try:
        plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
        plan(other, channel, "topic-1", model="gemini-3.8-flash", client=client)
        assert client.calls == 1
    finally:
        other.close()


def test_missing_usage_keeps_conservative_charge(setup):
    db, channel = setup
    client = Client()
    original = client.generate_content

    def missing(**kwargs):
        response = original(**kwargs)
        response.usage_metadata = None
        return response

    client.generate_content = missing
    result = plan(db, channel, "topic-1", model="gemini-3.8-flash", client=client)
    assert result["charged_usd"] == result["reserved_usd"]


def test_duplicate_check_includes_old_publications(setup):
    db, channel = setup
    db.execute(
        "CREATE TABLE publications (id INTEGER, publishing_channel_id TEXT, title TEXT)"
    )
    db.execute(
        "INSERT INTO publications VALUES (1,?,?)",
        (channel.channel_id, Client().value["title"]),
    )
    db.executemany(
        "INSERT INTO publications VALUES (?,?,?)",
        [(i, channel.channel_id, f"Other {i}") for i in range(2, 205)],
    )
    db.commit()
    result = plan(db, channel, "topic-1", model="gemini-3.8-flash", client=Client())
    assert result["state"] == "REJECTED_DUPLICATE"


def test_monthly_nan_is_rejected(setup, monkeypatch):
    db, channel = setup
    monkeypatch.setenv("AUTOSHORTS_GEMINI_MONTHLY_BUDGET_USD", "nan")
    with pytest.raises(ValueError, match="mensal inválido"):
        plan(db, channel, "topic-1", model="gemini-3.8-flash", client=Client())


def test_explicit_unlimited_gemini_skips_local_monthly_cap(setup, monkeypatch):
    db, channel = setup
    monkeypatch.setenv("AUTOSHORTS_GEMINI_MONTHLY_BUDGET_USD", "0")
    channel = replace(
        channel,
        production_profile=replace(
            channel.production_profile,
            budget=ProductionBudget(gemini_per_video=None, daily_total=None),
        ),
    )
    client = Client()
    result = plan(
        db, channel, "unlimited-test", model="gemini-3.8-flash", client=client
    )
    assert result["state"] == "AWAITING_SCRIPT" and client.calls == 1
    assert result["charged_usd"] > 0

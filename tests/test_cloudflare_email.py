import io
import json
import subprocess
from types import SimpleNamespace
from unittest.mock import Mock
from urllib.error import HTTPError, URLError

import pytest
from test_multiplatform import configuration

from autoshorts.multiplatform.cloudflare_email import (
    CloudflareClient,
    CloudflareError,
    EmailRouting,
    suggest_email,
    verified,
)
from autoshorts.multiplatform.credentials import cloudflare_email_token
from autoshorts.multiplatform.onboarding import start_onboarding
from autoshorts.multiplatform.repository import Repository
from autoshorts.multiplatform.schema import migrate, migrate_email
from autoshorts.state_store import StateStore

ZONE, ACCOUNT = "a" * 32, "b" * 32


class FakeAPI:
    def __init__(self):
        self.rules = []
        self.addresses = [
            {
                "id": f"dest-{i}",
                "email": f"group-{i}@example.test",
                "verified": "2026-10-26T12:00:00Z",
            }
            for i in range(4)
        ]
        self.addresses.append(
            {"id": "pending", "email": "pending@example.test", "verified": None}
        )
        self.posts = []
        self.timeout = False
        self.received = True

    def verify(self):
        return {"token": "ACTIVE", "write_permission": "NOT_TESTED"}

    def list_rules(self):
        return list(self.rules)

    def list_destinations(self):
        return self.addresses

    def get_rule(self, rule_id):
        return next(x for x in self.rules if x["id"] == rule_id)

    def create_rule(self, email, destination):
        self.posts.append((email, destination))
        rule = {
            "id": f"rule-{len(self.posts)}",
            "enabled": True,
            "matchers": [{"type": "literal", "field": "to", "value": email}],
            "actions": [{"type": "forward", "value": [destination]}],
        }
        if self.received:
            self.rules.append(rule)
        if self.timeout:
            raise CloudflareError("TIMEOUT", uncertain=True)
        return rule


@pytest.fixture
def routing(tmp_path):
    with StateStore(tmp_path / "state.db") as state:
        migrate(state, configuration(), confirm=True)
        service = EmailRouting(Repository(state), FakeAPI())
        service.configure(ZONE, ACCOUNT)
        yield service


def setup_groups(service):
    service.sync()
    for index, group in enumerate(service.repo.rows("groups")):
        service.map_group(group["id"], f"dest-{index}")
    return service.sync()


def test_secret_tool_reads_only_in_memory(monkeypatch):
    run = Mock(return_value=SimpleNamespace(returncode=0, stdout="mock-secret\n"))
    monkeypatch.setattr(subprocess, "run", run)
    assert cloudflare_email_token() == "mock-secret"
    args, kwargs = run.call_args
    assert args[0] == [
        "secret-tool",
        "lookup",
        "application",
        "autoshorts",
        "service",
        "cloudflare-email-routing",
    ]
    assert "mock-secret" not in str(args)
    assert kwargs["capture_output"] and kwargs["timeout"] == 10
    run.side_effect = subprocess.TimeoutExpired("secret-tool", 10, output="mock-secret")
    with pytest.raises(RuntimeError, match="CLOUDFLARE_SECRET_UNAVAILABLE") as error:
        cloudflare_email_token()
    assert "mock-secret" not in str(error.value)


def test_client_auth_pagination_and_contracts():
    payloads = [
        {"success": True, "result": {"status": "active"}},
        {"success": True, "result": [{"id": "one"}], "result_info": {"total_pages": 2}},
        {"success": True, "result": [{"id": "two"}], "result_info": {"total_pages": 2}},
        {"success": True, "result": []},
        {"success": True, "result": {"id": "created"}},
    ]
    opener = Mock()
    opener.open.side_effect = [io.BytesIO(json.dumps(x).encode()) for x in payloads]
    client = CloudflareClient(
        ZONE, ACCOUNT, token_provider=lambda: "fake-token", opener=opener
    )
    assert client.verify()["rules_read"] == 2
    assert (
        client.create_rule("foo@autotech.gripe", "verified@example.test")["id"]
        == "created"
    )
    request = opener.open.call_args.args[0]
    assert request.get_header("Authorization") == "Bearer fake-token"
    assert request.method == "POST"
    payload = json.loads(request.data)
    assert payload["actions"] == [
        {"type": "forward", "value": ["verified@example.test"]}
    ]
    assert payload["matchers"][0]["field"] == "to"
    assert "page=2" in opener.open.call_args_list[2].args[0].full_url


@pytest.mark.parametrize(
    "error",
    [
        TimeoutError(),
        URLError("secret detail"),
        HTTPError("url", 503, "secret detail", {}, None),
    ],
)
def test_client_unknown_post_does_not_retry_or_expose_response(error):
    opener = Mock()
    opener.open.side_effect = error
    client = CloudflareClient(
        ZONE, ACCOUNT, token_provider=lambda: "fake-token", opener=opener
    )
    with pytest.raises(CloudflareError) as exc:
        client.create_rule("foo@autotech.gripe", "target@example.test")
    assert exc.value.uncertain
    assert "secret" not in str(exc.value)
    assert opener.open.call_count == 1


def test_repeated_page_is_not_accepted_as_complete():
    opener = Mock()
    page = {
        "success": True,
        "result": [{"id": "same"}],
        "result_info": {"total_pages": 2},
    }
    opener.open.side_effect = [
        io.BytesIO(json.dumps(page).encode()),
        io.BytesIO(json.dumps(page).encode()),
    ]
    client = CloudflareClient(
        ZONE, ACCOUNT, token_provider=lambda: "fake", opener=opener
    )
    with pytest.raises(CloudflareError, match="PAGINATION"):
        client.list_rules()


@pytest.mark.parametrize(
    "name,local",
    [
        ("Fato Rápido", "fatorapido"),
        ("Pós-Gongo", "posgongo"),
        ("Engenharia Pura", "engenhariapura"),
    ],
)
def test_normalization(name, local):
    assert suggest_email(name) == local + "@autotech.gripe"


def test_verified_destinations_four_groups_and_preview60(routing):
    report = setup_groups(routing)
    assert len(report["brands"]) == report["to_create"] == 60
    assert report["mode"] == "PREVIEW_ONLY"
    assert not routing.client.posts
    group = routing.repo.rows("groups")[0]
    with pytest.raises(ValueError, match="verified"):
        routing.map_group(group["id"], "pending")
    assert not verified({"verified": "false"})
    assert not verified({"verified": True})
    assert routing.test_connection()["token"] == "ACTIVE"


def test_outplay_import_does_not_modify_remote_or_catchall(routing):
    brand = routing.repo.rows("brands")[0]
    with routing.db:
        routing.db.execute(
            "UPDATE mp_brands SET name='Outplay' WHERE id=?", (brand["id"],)
        )
    setup_groups(routing)
    row = next(x for x in routing.rows() if x["brand_id"] == brand["id"])
    existing = {
        "id": "existing-outplay",
        "enabled": True,
        "matchers": [
            {"type": "literal", "field": "to", "value": "outplay@autotech.gripe"}
        ],
        "actions": [{"type": "forward", "value": [row["selected_destination"]]}],
    }
    catchall = {
        "id": "catchall",
        "matchers": [{"type": "all"}],
        "actions": [{"type": "drop"}],
    }
    routing.client.rules = [existing, catchall]
    routing.sync()
    result = routing.create(brand["id"], confirm=True)
    assert result == {
        "state": "ACTIVE",
        "created": False,
        "rule_id": "existing-outplay",
    }
    assert routing.client.rules == [existing, catchall]
    assert not routing.client.posts


def test_create_confirm_verify_idempotency_permanence_and_onboarding(routing):
    row = setup_groups(routing)["brands"][0]
    with pytest.raises(ValueError, match="confirmation"):
        routing.create(row["brand_id"])
    assert routing.create(row["brand_id"], confirm=True)["created"]
    assert not routing.create(row["brand_id"], confirm=True)["created"]
    assert len(routing.client.posts) == 1
    with routing.db:
        routing.db.execute(
            "UPDATE mp_brands SET name='Renamed brand' WHERE id=?", (row["brand_id"],)
        )
    routing.sync()
    assert routing.prepare(row["brand_id"]) == row["email"]
    with pytest.raises(ValueError, match="permanent"):
        routing.prepare(row["brand_id"], "different@autotech.gripe")
    profile = start_onboarding(routing.repo, row["brand_id"], "tiktok")["profile"]
    assert profile["email_routing"]["email"] == row["email"]
    assert profile["email_routing"]["status"] == "ACTIVE"


@pytest.mark.parametrize("received", [True, False])
def test_timeout_reconcile_without_second_post_even_after_restart(routing, received):
    row = setup_groups(routing)["brands"][0]
    routing.client.timeout, routing.client.received = True, received
    assert routing.create(row["brand_id"], confirm=True)["state"] == (
        "ACTIVE" if received else "REMOTE_UNKNOWN"
    )
    restarted = EmailRouting(routing.repo, routing.client)
    if received:
        restarted.create(row["brand_id"], confirm=True)
    else:
        with pytest.raises(ValueError, match="blocked"):
            restarted.create(row["brand_id"], confirm=True)
    assert len(routing.client.posts) == 1


def test_conflicting_destination_and_local_normalization(routing):
    rows = setup_groups(routing)["brands"]
    first, second = rows[:2]
    with routing.db:
        routing.db.execute(
            "DELETE FROM mp_brand_emails WHERE brand_id IN (?,?)",
            (first["brand_id"], second["brand_id"]),
        )
        routing.db.execute(
            "UPDATE mp_brands SET name='Pós-Gongo' WHERE id=?", (first["brand_id"],)
        )
        routing.db.execute(
            "UPDATE mp_brands SET name='Pos Gongo' WHERE id=?", (second["brand_id"],)
        )
    with pytest.raises(ValueError, match="CONFLICT"):
        routing.prepare(first["brand_id"])
    assert (
        next(x for x in routing.rows() if x["brand_id"] == first["brand_id"])["state"]
        == "CONFLICT"
    )
    routing.prepare(first["brand_id"], "explicit@autotech.gripe")
    routing.client.rules = [
        {
            "id": "conflict",
            "enabled": True,
            "matchers": [
                {"type": "literal", "field": "to", "value": "explicit@autotech.gripe"}
            ],
            "actions": [{"type": "forward", "value": ["wrong@example.test"]}],
        }
    ]
    routing.sync()
    with pytest.raises(ValueError, match="blocked"):
        routing.create(first["brand_id"], confirm=True)
    assert not routing.client.posts


def test_review_change_and_domain_limit_block_post(routing):
    row = setup_groups(routing)["brands"][0]
    with pytest.raises(ValueError, match="changed"):
        routing.create(
            row["brand_id"],
            confirm=True,
            expected_email=row["email"],
            expected_destination="changed@example.test",
        )
    routing.client.rules = [
        {"id": str(x), "matchers": [{"type": "all"}]} for x in range(200)
    ]
    with pytest.raises(ValueError, match="blocked"):
        routing.create(row["brand_id"], confirm=True)
    assert not routing.client.posts


def test_deleted_remote_rule_never_causes_recreation(routing):
    row = setup_groups(routing)["brands"][0]
    routing.create(row["brand_id"], confirm=True)
    routing.client.rules.clear()
    assert (
        next(x for x in routing.sync()["brands"] if x["brand_id"] == row["brand_id"])[
            "state"
        ]
        == "REMOTE_UNKNOWN"
    )
    with pytest.raises(ValueError, match="blocked"):
        routing.create(row["brand_id"], confirm=True)
    assert len(routing.client.posts) == 1


def test_unverified_destination_and_disabled_rule_block_creation(routing):
    row = setup_groups(routing)["brands"][0]
    destination = next(
        x for x in routing.client.addresses if x["email"] == row["destination"]
    )
    destination["verified"] = None
    with pytest.raises(ValueError, match="blocked"):
        routing.create(row["brand_id"], confirm=True)
    assert not routing.client.posts
    destination["verified"] = "2026-10-26T12:00:00Z"
    routing.client.rules = [
        {
            "id": "disabled",
            "enabled": False,
            "matchers": [{"type": "literal", "field": "to", "value": row["email"]}],
            "actions": [{"type": "forward", "value": [row["destination"]]}],
        }
    ]
    with pytest.raises(ValueError, match="blocked"):
        routing.create(row["brand_id"], confirm=True)
    assert not routing.client.posts


def test_incremental_migration_backup_idempotent_legacy_unchanged(routing):
    counts = {
        t: len(routing.repo.rows(t)) for t in ("brands", "groups", "accounts", "jobs")
    }
    with routing.db:
        for table in ("mp_brand_emails", "mp_email_groups", "mp_email_config"):
            routing.db.execute("DROP TABLE " + table)
        routing.db.execute("UPDATE mp_version SET version=1")
    assert not migrate_email(routing.repo.state)["writes"]
    result = migrate_email(routing.repo.state, confirm=True)
    assert result["writes"]
    from pathlib import Path

    assert Path(result["backup"]).stat().st_mode & 0o777 == 0o600
    assert not migrate_email(routing.repo.state, confirm=True)["writes"]
    assert routing.repo.state.schema_version == 31
    assert counts == {t: len(routing.repo.rows(t)) for t in counts}

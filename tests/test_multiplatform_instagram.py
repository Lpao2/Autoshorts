import json
from urllib.parse import parse_qs, urlparse

import pytest
from test_multiplatform import configuration, enable, master

from autoshorts.multiplatform.credentials import AccountCredentials
from autoshorts.multiplatform.instagram import InstagramConnector, InstagramPublisher
from autoshorts.multiplatform.models import PublisherError
from autoshorts.multiplatform.repository import Repository
from autoshorts.multiplatform.schema import migrate
from autoshorts.state_store import StateStore


@pytest.fixture
def repo(tmp_path):
    with StateStore(tmp_path / "state.db") as state:
        migrate(state, configuration(), confirm=True)
        yield Repository(state)


class HTTP:
    def __init__(self, responses):
        self.responses = list(responses)
        self.calls = []

    def request(self, method, url, **kwargs):
        self.calls.append((method, url))
        response = self.responses.pop(0)
        if isinstance(response, Exception):
            raise response
        return response


PROFILE = {"user_id": "123", "username": "real_creator", "account_type": "BUSINESS"}


def prepare(repo, tmp_path, monkeypatch, responses):
    monkeypatch.setenv("AUTOSHORTS_META_API_VERSION", "v24.0")
    manager, asset, path = master(repo, tmp_path)
    enable(repo, "instagram", real=True)
    account = repo.add_account(
        repo.rows("brands")[0]["id"], "instagram", external_id="123", enabled=True
    )
    credentials = AccountCredentials(backend="file", root=tmp_path / "secrets")
    ref = credentials.write(
        account,
        {
            "external_id": "123",
            "access_token": "TOP-SECRET",
            "expires_at": "2099-01-01T00:00:00+00:00",
        },
    )
    with repo.db:
        repo.db.execute(
            "UPDATE mp_accounts SET credentials_ref=? WHERE id=?", (ref, account)
        )
    http = HTTP(responses)
    manager.publishers["instagram"] = InstagramPublisher(credentials, http)
    job = manager.prepare(
        asset,
        account,
        overrides={
            "privacy_status": "public",
            "video_url": "https://media.example.test/master.mp4",
            "delivery_verified": True,
            "delivery_checksum": repo.get("assets", asset)["checksum"],
            "rights_confirmed": True,
            "music_rights_confirmed": True,
            "branding_reviewed": True,
        },
    )
    return manager, job, http, credentials, account


def test_full_reels_workflow_requires_finished_and_persists_permalink(
    repo, tmp_path, monkeypatch
):
    manager, job, http, creds, account = prepare(
        repo,
        tmp_path,
        monkeypatch,
        [
            PROFILE,
            {"id": "container"},
            {"status_code": "FINISHED"},
            {"id": "reel"},
            {"id": "reel", "permalink": "https://www.instagram.com/reel/test/"},
        ],
    )
    result = manager.execute(job, confirm=True)
    assert result["state"] == "PUBLISHED"
    assert result["remote_id"] == "reel"
    assert result["remote_container_id"] == "container"
    assert result["remote_url"] == "https://www.instagram.com/reel/test/"
    assert sum(method == "POST" for method, url in http.calls) == 2
    assert "TOP-SECRET" not in json.dumps(repo.rows("audit"))
    assert "TOP-SECRET" not in json.dumps(repo.rows("attempts"))


def test_container_processing_is_not_publication_and_next_poll_reuses_it(
    repo, tmp_path, monkeypatch
):
    manager, job, http, *_ = prepare(
        repo,
        tmp_path,
        monkeypatch,
        [
            PROFILE,
            {"id": "container"},
            {"status_code": "IN_PROGRESS"},
            PROFILE,
            {"status_code": "FINISHED"},
            {"id": "reel"},
            {"id": "reel", "permalink": "https://instagram.com/reel/test/"},
        ],
    )
    assert manager.execute(job, confirm=True)["state"] == "PROCESSING"
    with repo.db:
        repo.db.execute("UPDATE mp_jobs SET retry_at=NULL WHERE id=?", (job,))
    assert manager.execute(job, confirm=True)["state"] == "PUBLISHED"
    assert sum(url.endswith("/123/media") for method, url in http.calls) == 1


def test_timeout_after_remote_publish_blocks_duplicate_attempt(
    repo, tmp_path, monkeypatch
):
    manager, job, http, *_ = prepare(
        repo,
        tmp_path,
        monkeypatch,
        [
            PROFILE,
            {"id": "container"},
            {"status_code": "FINISHED"},
            PublisherError("NETWORK_ERROR", uncertain=True),
        ],
    )
    result = manager.execute(job, confirm=True)
    assert result["state"] == "UNKNOWN_REMOTE_STATE"
    with pytest.raises(ValueError):
        manager.execute(job, confirm=True)
    assert sum(url.endswith("/media_publish") for method, url in http.calls) == 1


def test_rate_limit_definitive_rejection_obeys_retry_after(repo, tmp_path, monkeypatch):
    manager, job, http, *_ = prepare(
        repo,
        tmp_path,
        monkeypatch,
        [
            PROFILE,
            PublisherError("RATE_LIMITED", retry_after=600),
        ],
    )
    result = manager.execute(job, confirm=True)
    assert result["state"] == "FAILED_RETRYABLE"
    assert result["mutation_started"] == 0
    assert result["retry_at"]
    with pytest.raises(ValueError):
        manager.execute(job, confirm=True)


def test_wrong_profile_and_expired_credentials_block_before_upload(
    repo, tmp_path, monkeypatch
):
    manager, job, http, credentials, account = prepare(
        repo,
        tmp_path,
        monkeypatch,
        [
            {**PROFILE, "user_id": "999"},
        ],
    )
    assert manager.execute(job, confirm=True)["state"] == "AUTH_REQUIRED"
    assert len(http.calls) == 1
    credentials.write(
        account,
        {
            "external_id": "123",
            "access_token": "TOP-SECRET",
            "expires_at": "2000-01-01T00:00:00+00:00",
        },
    )
    with pytest.raises(PublisherError, match="AUTHENTICATION_ERROR"):
        manager.publishers["instagram"].verify(repo.get("accounts", account))


def test_oauth_state_redirect_and_replay_protection(repo, tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOSHORTS_INSTAGRAM_CLIENT_ID", "app-id")
    monkeypatch.setenv("AUTOSHORTS_INSTAGRAM_CLIENT_SECRET", "secret")
    monkeypatch.setenv("AUTOSHORTS_META_API_VERSION", "v24.0")
    account = repo.add_account(
        repo.rows("brands")[0]["id"], "instagram", external_id="123"
    )
    credentials = AccountCredentials(backend="file", root=tmp_path / "secrets")
    http = HTTP(
        [
            {"access_token": "short", "user_id": "123"},
            {"access_token": "long", "expires_in": 50000},
            PROFILE,
        ]
    )
    connector = InstagramConnector(repo, credentials, http)
    url = connector.start_authorization(account, "https://example.test/callback")
    state = parse_qs(urlparse(url).query)["state"][0]
    assert "instagram_business_content_publish" in url
    assert "facebook" not in url
    with pytest.raises(ValueError):
        connector.complete_authorization(
            account, "https://evil.test/callback?state=" + state + "&code=code"
        )
    callback = "https://example.test/callback?state=" + state + "&code=code"
    assert connector.complete_authorization(account, callback)["status"] == "AUTHORIZED"
    assert (
        credentials.read(repo.get("accounts", account)["credentials_ref"])[
            "access_token"
        ]
        == "long"
    )
    with pytest.raises(ValueError):
        connector.complete_authorization(account, callback)
    assert len(http.calls) == 3


def test_oauth_wrong_account_never_overwrites_credentials(repo, tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOSHORTS_INSTAGRAM_CLIENT_ID", "app")
    monkeypatch.setenv("AUTOSHORTS_INSTAGRAM_CLIENT_SECRET", "secret")
    monkeypatch.setenv("AUTOSHORTS_META_API_VERSION", "v24.0")
    account = repo.add_account(
        repo.rows("brands")[0]["id"], "instagram", external_id="123"
    )
    creds = AccountCredentials(backend="file", root=tmp_path / "creds")
    http = HTTP(
        [
            {"access_token": "short"},
            {"access_token": "long", "expires_in": 100},
            {**PROFILE, "user_id": "wrong"},
        ]
    )
    connector = InstagramConnector(repo, creds, http)
    url = connector.start_authorization(account, "https://example.test/callback")
    state = parse_qs(urlparse(url).query)["state"][0]
    with pytest.raises(PublisherError):
        connector.complete_authorization(
            account, "https://example.test/callback?state=" + state + "&code=code"
        )
    assert repo.get("accounts", account)["credentials_ref"] is None
    assert not (tmp_path / "creds").exists()

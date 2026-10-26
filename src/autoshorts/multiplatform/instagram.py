"""Instagram Login and Reels container workflow. No Facebook Login scopes."""

from __future__ import annotations

import hashlib
import json
import os
import secrets
from datetime import UTC, datetime, timedelta
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

from autoshorts.multiplatform.credentials import AccountCredentials
from autoshorts.multiplatform.models import JobState, PublicationResult, PublisherError
from autoshorts.multiplatform.schema import now

SCOPES = ("instagram_business_basic", "instagram_business_content_publish")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class InstagramHTTP:
    def request(self, method: str, url: str, *, token: str = "", data=None) -> dict:
        if urlparse(url).netloc not in {"api.instagram.com", "graph.instagram.com"}:
            raise PublisherError("UNSUPPORTED_OPERATION")
        headers = {"Accept": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        encoded = None
        if data is not None:
            encoded = urlencode(data).encode()
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        try:
            with build_opener(NoRedirect()).open(
                Request(url, data=encoded, headers=headers, method=method), timeout=30
            ) as response:
                raw = json.load(response)
        except HTTPError as exc:
            category = {
                401: "AUTHENTICATION_ERROR",
                403: "PERMISSION_DENIED",
                429: "RATE_LIMITED",
            }.get(
                exc.code,
                "TEMPORARY_FAILURE" if exc.code >= 500 else "PLATFORM_REJECTED",
            )
            try:
                graph_code = json.loads(exc.read(65536)).get("error", {}).get("code")
                if graph_code == 190:
                    category = "AUTHENTICATION_ERROR"
                elif graph_code in {4, 17, 32, 613}:
                    category = "QUOTA_EXCEEDED"
            except (ValueError, AttributeError):
                pass
            delay = exc.headers.get("Retry-After", "0")
            raise PublisherError(
                category, retry_after=int(delay) if delay.isdigit() else 60
            ) from None
        except (URLError, TimeoutError, OSError):
            raise PublisherError("NETWORK_ERROR", uncertain=method == "POST") from None
        if not isinstance(raw, dict) or raw.get("error"):
            raise PublisherError("PLATFORM_REJECTED", uncertain=method == "POST")
        return raw


def graph_base() -> str:
    import re

    version = os.getenv("AUTOSHORTS_META_API_VERSION", "")
    if not re.fullmatch(r"v\d+\.\d+", version):
        raise PublisherError("NEEDS_CONFIGURATION")
    return "https://graph.instagram.com/" + version


class InstagramConnector:
    def __init__(self, repo, credentials: AccountCredentials, http=None):
        self.repo = repo
        self.credentials = credentials
        self.http = http or InstagramHTTP()

    def start_authorization(self, account_id: str, redirect_uri: str) -> str:
        account = self.repo.get("accounts", account_id)
        if account["platform"] != "instagram":
            raise ValueError("Instagram account required.")
        client_id = os.getenv("AUTOSHORTS_INSTAGRAM_CLIENT_ID")
        if not client_id or not redirect_uri.startswith("https://"):
            raise ValueError(
                "Configure Meta client ID and registered HTTPS redirect URI."
            )
        state = secrets.token_urlsafe(32)
        with self.repo.db:
            self.repo.db.execute(
                "INSERT INTO mp_oauth VALUES(?,?,?,?,?,0)",
                (
                    secrets.token_hex(16),
                    account_id,
                    hashlib.sha256(state.encode()).hexdigest(),
                    redirect_uri,
                    (datetime.now(UTC) + timedelta(minutes=10)).isoformat(),
                ),
            )
        return "https://www.instagram.com/oauth/authorize?" + urlencode(
            {
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "scope": ",".join(SCOPES),
                "state": state,
                "enable_fb_login": "0",
                "force_authentication": "1",
            }
        )

    def complete_authorization(self, account_id: str, callback_url: str) -> dict:
        parsed = urlparse(callback_url)
        values = parse_qs(parsed.query)
        supplied = values.get("state", [""])[0]
        digest = hashlib.sha256(supplied.encode()).hexdigest()
        session = self.repo.db.execute(
            "SELECT * FROM mp_oauth WHERE account_id=? AND state_hash=? "
            "AND consumed=0 AND expires_at>?",
            (account_id, digest, now()),
        ).fetchone()
        if not session:
            raise ValueError("OAuth state expired, invalid or already consumed.")
        expected = urlparse(session["redirect_uri"])
        if (parsed.scheme, parsed.netloc, parsed.path) != (
            expected.scheme,
            expected.netloc,
            expected.path,
        ):
            raise ValueError("OAuth redirect mismatch.")
        code = values.get("code", [""])[0]
        if not code or values.get("error"):
            raise ValueError("Authorization denied or code missing.")
        secret = os.getenv("AUTOSHORTS_INSTAGRAM_CLIENT_SECRET")
        client_id = os.getenv("AUTOSHORTS_INSTAGRAM_CLIENT_ID")
        if not secret or not client_id:
            raise PublisherError("NEEDS_CONFIGURATION")
        with self.repo.db:
            cursor = self.repo.db.execute(
                "UPDATE mp_oauth SET consumed=1 WHERE id=? AND consumed=0",
                (session["id"],),
            )
            if cursor.rowcount != 1:
                raise ValueError("OAuth callback already consumed.")
        raw = self.http.request(
            "POST",
            "https://api.instagram.com/oauth/access_token",
            data={
                "client_id": client_id,
                "client_secret": secret,
                "grant_type": "authorization_code",
                "redirect_uri": session["redirect_uri"],
                "code": code,
            },
        )
        if "data" in raw:
            raw = raw["data"][0]
        # Keep short-lived token out of the DB; exchange before atomic replacement.
        long = self.http.request(
            "GET",
            "https://graph.instagram.com/access_token?"
            + urlencode(
                {
                    "grant_type": "ig_exchange_token",
                    "client_secret": secret,
                    "access_token": raw["access_token"],
                }
            ),
        )
        token = long["access_token"]
        profile = self.http.request(
            "GET",
            graph_base() + "/me?fields=user_id,username,account_type",
            token=token,
        )
        external = str(profile.get("user_id") or profile.get("id") or "")
        account = self.repo.get("accounts", account_id)
        if not external or (
            account["external_id"] and account["external_id"] != external
        ):
            raise PublisherError("AUTHENTICATION_ERROR")
        if profile.get("account_type") not in {"BUSINESS", "MEDIA_CREATOR", "CREATOR"}:
            raise PublisherError("PROFESSIONAL_ACCOUNT_REQUIRED")
        payload = {
            "access_token": token,
            "external_id": external,
            "expires_at": (
                datetime.now(UTC) + timedelta(seconds=int(long["expires_in"]))
            ).isoformat(),
        }
        ref = self.credentials.write(account_id, payload)
        with self.repo.db:
            self.repo.db.execute(
                "UPDATE mp_accounts SET external_id=?,username=?,credentials_ref=?,"
                "auth_method='instagram_login',connection_status='AUTHORIZED',"
                "publishing_status='NEEDS_CONFIGURATION',onboarding_status='AUTHORIZED',"
                "last_verified_at=? WHERE id=?",
                (external, profile["username"], ref, now(), account_id),
            )
            self.repo.audit("OAUTH_CONNECTED", account_id, {"external_id": external})
        return {
            "external_id": external,
            "username": profile["username"],
            "status": "AUTHORIZED",
        }

    def verify_connection(self, account_id: str) -> dict:
        account = self.repo.get("accounts", account_id)
        profile = InstagramPublisher(self.credentials, self.http).verify(account)
        with self.repo.db:
            self.repo.db.execute(
                "UPDATE mp_accounts SET last_verified_at=?,"
                "connection_status='AUTHORIZED' WHERE id=?",
                (now(), account_id),
            )
        return profile

    def refresh_authorization(self, account_id: str):
        account = self.repo.get("accounts", account_id)
        payload = self.credentials.read(account["credentials_ref"])
        if payload["expires_at"] <= now():
            raise PublisherError("AUTHENTICATION_ERROR")
        raw = self.http.request(
            "GET",
            "https://graph.instagram.com/refresh_access_token?"
            + urlencode(
                {
                    "grant_type": "ig_refresh_token",
                    "access_token": payload["access_token"],
                }
            ),
        )
        updated = {
            **payload,
            "access_token": raw["access_token"],
            "expires_at": (
                datetime.now(UTC) + timedelta(seconds=int(raw["expires_in"]))
            ).isoformat(),
        }
        profile = self.http.request(
            "GET",
            graph_base() + "/me?fields=user_id,username",
            token=updated["access_token"],
        )
        if str(profile.get("user_id") or profile.get("id")) != account["external_id"]:
            raise PublisherError("AUTHENTICATION_ERROR")
        self.credentials.write(account_id, updated)


class InstagramPublisher:
    def __init__(self, credentials: AccountCredentials, http=None):
        self.credentials = credentials
        self.http = http or InstagramHTTP()

    def token(self, account: dict) -> str:
        if not account["credentials_ref"]:
            raise PublisherError("AUTHENTICATION_ERROR")
        payload = self.credentials.read(account["credentials_ref"])
        if (
            payload.get("external_id") != account["external_id"]
            or payload.get("expires_at", "") <= now()
        ):
            raise PublisherError("AUTHENTICATION_ERROR")
        return payload["access_token"]

    def verify(self, account: dict) -> dict:
        profile = self.http.request(
            "GET",
            graph_base() + "/me?fields=user_id,username,account_type",
            token=self.token(account),
        )
        external = str(profile.get("user_id") or profile.get("id") or "")
        if external != account["external_id"]:
            raise PublisherError("AUTHENTICATION_ERROR")
        if profile.get("account_type") not in {"BUSINESS", "MEDIA_CREATOR", "CREATOR"}:
            raise PublisherError("PROFESSIONAL_ACCOUNT_REQUIRED")
        return {
            "external_id": external,
            "username": profile["username"],
            "status": "AUTHORIZED",
        }

    def publish(self, job, account, asset, checkpoint):
        token = self.token(account)
        base = graph_base()
        if job["remote_id"]:
            return self.check_status(job, account)
        container = job["remote_container_id"]
        if not container:
            meta = json.loads(job["metadata_json"])
            url = meta.get("video_url", "")
            if (
                not url.startswith("https://")
                or meta.get("delivery_verified") is not True
                or meta.get("delivery_checksum") != asset["checksum"]
            ):
                raise PublisherError("NEEDS_CONFIGURATION")
            checkpoint(mutation_started=1)
            result = self.http.request(
                "POST",
                f"{base}/{account['external_id']}/media",
                token=token,
                data={
                    "media_type": "REELS",
                    "video_url": url,
                    "caption": meta.get("caption") or meta.get("description", ""),
                    "share_to_feed": "true",
                },
            )
            container = result.get("id")
            if not container:
                raise PublisherError("UNKNOWN_REMOTE_RESULT", uncertain=True)
            checkpoint(
                remote_container_id=container,
                mutation_started=0,
                state=JobState.PROCESSING,
            )
        status = self.http.request(
            "GET", f"{base}/{container}?fields=status_code", token=token
        )
        if status.get("status_code") == "FINISHED":
            checkpoint(mutation_started=1)
            published = self.http.request(
                "POST",
                f"{base}/{account['external_id']}/media_publish",
                token=token,
                data={"creation_id": container},
            )
            remote = published.get("id")
            if not remote:
                raise PublisherError("UNKNOWN_REMOTE_RESULT", uncertain=True)
            checkpoint(remote_id=remote, mutation_started=0)
            info = self.http.request(
                "GET", f"{base}/{remote}?fields=id,permalink", token=token
            )
            return PublicationResult(
                JobState.PUBLISHED, str(remote), info.get("permalink")
            )
        if status.get("status_code") in {"ERROR", "EXPIRED"}:
            raise PublisherError("PLATFORM_REJECTED")
        # Return a checkpoint, not a busy loop or an assertion of publication.
        return PublicationResult(JobState.PROCESSING)

    def check_status(self, job, account):
        token = self.token(account)
        if job["remote_id"]:
            info = self.http.request(
                "GET",
                f"{graph_base()}/{job['remote_id']}?fields=id,permalink",
                token=token,
            )
            if str(info.get("id")) == str(job["remote_id"]):
                return PublicationResult(
                    JobState.PUBLISHED, str(info["id"]), info.get("permalink")
                )
        # A container is not proof of a published Reel, even if FINISHED.
        return PublicationResult(JobState.UNKNOWN_REMOTE_STATE)

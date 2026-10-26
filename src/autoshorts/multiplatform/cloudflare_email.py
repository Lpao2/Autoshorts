"""Explicitly confirmed Email Routing creation; no remote edits or deletes."""

from __future__ import annotations

import json
import re
import unicodedata
from datetime import UTC, datetime
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

from .credentials import cloudflare_email_token


class CloudflareError(RuntimeError):
    def __init__(self, category: str, *, uncertain: bool = False):
        super().__init__(category)
        self.uncertain = uncertain


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class CloudflareClient:
    BASE = "https://api.cloudflare.com/client/v4"

    def __init__(
        self, zone_id, account_id, *, token_provider=cloudflare_email_token, opener=None
    ):
        if not all(re.fullmatch(r"[a-fA-F0-9]{32}", x) for x in (zone_id, account_id)):
            raise ValueError(
                "Zone ID and Account ID must contain 32 hexadecimal characters."
            )
        self.zone_id, self.account_id = zone_id, account_id
        self.token_provider = token_provider
        self.opener = opener or build_opener(_NoRedirect())

    def _request(self, method, path, payload=None):
        request = Request(
            self.BASE + path,
            data=json.dumps(payload).encode() if payload is not None else None,
            headers={
                "Authorization": "Bearer " + self.token_provider(),
                "Content-Type": "application/json",
            },
            method=method,
        )
        try:
            with self.opener.open(request, timeout=30) as response:
                data = json.loads(response.read())
        except HTTPError as exc:
            raise CloudflareError(
                f"CLOUDFLARE_HTTP_{exc.code}",
                uncertain=method == "POST" and exc.code >= 500,
            ) from None
        except (TimeoutError, URLError, OSError, ValueError):
            raise CloudflareError(
                "CLOUDFLARE_RESPONSE_UNKNOWN", uncertain=method == "POST"
            ) from None
        if (
            not isinstance(data, dict)
            or data.get("success") is not True
            or "result" not in data
        ):
            raise CloudflareError(
                "CLOUDFLARE_INVALID_RESPONSE", uncertain=method == "POST"
            )
        return data

    def _list(self, path):
        rows, seen = [], set()
        for page in range(1, 101):
            data = self._request("GET", f"{path}?page={page}&per_page=50")
            batch = data["result"]
            if not isinstance(batch, list):
                raise CloudflareError("CLOUDFLARE_INVALID_LIST")
            for row in batch:
                identity = row.get("id") or row.get("tag")
                if not identity or identity in seen:
                    raise CloudflareError("CLOUDFLARE_INCOMPLETE_PAGINATION")
                seen.add(identity)
            rows.extend(batch)
            pages = data.get("result_info", {}).get("total_pages")
            if (isinstance(pages, int) and page >= pages) or (
                pages is None and len(batch) < 50
            ):
                return rows
        raise CloudflareError("CLOUDFLARE_INCOMPLETE_PAGINATION")

    def verify(self):
        if (
            self._request("GET", "/user/tokens/verify")["result"].get("status")
            != "active"
        ):
            raise CloudflareError("CLOUDFLARE_TOKEN_INACTIVE")
        return {
            "token": "ACTIVE",
            "rules_read": len(self.list_rules()),
            "addresses_read": len(self.list_destinations()),
            "write_permission": "NOT_TESTED",
        }

    def list_rules(self):
        return self._list(f"/zones/{self.zone_id}/email/routing/rules")

    def list_destinations(self):
        return self._list(f"/accounts/{self.account_id}/email/routing/addresses")

    def get_rule(self, rule_id):
        if not re.fullmatch(r"[a-zA-Z0-9_-]+", rule_id):
            raise ValueError("Invalid rule identifier.")
        return self._request(
            "GET", f"/zones/{self.zone_id}/email/routing/rules/{rule_id}"
        )["result"]

    def create_rule(self, email, destination):
        return self._request(
            "POST",
            f"/zones/{self.zone_id}/email/routing/rules",
            {
                "name": "AutoShorts " + email,
                "enabled": True,
                "matchers": [{"type": "literal", "field": "to", "value": email}],
                "actions": [{"type": "forward", "value": [destination]}],
            },
        )["result"]


def verified(address):
    value = address.get("verified")
    if not isinstance(value, str) or not value:
        return False
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return False
    return True


def suggest_email(name, domain="autotech.gripe"):
    name = (
        unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    )
    local = re.sub(r"[^a-z0-9]", "", name)
    if not local or len(local) > 64:
        raise ValueError("Choose an explicit email address for this brand.")
    return f"{local}@{domain}"


def _now():
    return datetime.now(UTC).isoformat()


class EmailRouting:
    def __init__(self, repo, client=None):
        self.repo, self.db = repo, repo.db
        if not self.db.execute(
            "SELECT 1 FROM sqlite_master WHERE name='mp_brand_emails'"
        ).fetchone():
            raise ValueError("Apply the email migration first.")
        self.client = client

    def config(self):
        row = self.db.execute(
            "SELECT * FROM mp_email_config WHERE singleton=1"
        ).fetchone()
        return dict(row) if row else {}

    def configure(self, zone_id, account_id, domain="autotech.gripe"):
        CloudflareClient(
            zone_id, account_id
        )  # Validate identifiers without reading credentials.
        if domain != "autotech.gripe":
            raise ValueError("Only autotech.gripe is configured for this integration.")
        old = self.config()
        if old and (old["zone_id"], old["account_id"]) != (zone_id, account_id):
            if self.db.execute(
                "SELECT 1 FROM mp_brand_emails "
                "WHERE rule_id IS NOT NULL OR post_started=1"
            ).fetchone():
                raise ValueError(
                    "Cannot change remote account after provisioning "
                    "or an uncertain request."
                )
        with self.db:
            self.db.execute(
                "INSERT INTO mp_email_config(singleton,domain,zone_id,account_id) "
                "VALUES(1,?,?,?) ON CONFLICT(singleton) DO UPDATE SET "
                "domain=excluded.domain,zone_id=excluded.zone_id,"
                "account_id=excluded.account_id",
                (domain, zone_id, account_id),
            )

    def api(self):
        config = self.config()
        if not config:
            raise ValueError("Configure Zone ID and Account ID first.")
        return self.client or CloudflareClient(config["zone_id"], config["account_id"])

    def test_connection(self):
        try:
            result = self.api().verify()
        except Exception:
            with self.db:
                self.db.execute("UPDATE mp_email_config SET token_status='FAILED'")
            raise
        with self.db:
            self.db.execute(
                "UPDATE mp_email_config SET "
                "token_status='ACTIVE / READ PASS / WRITE NOT TESTED'"
            )
        return result

    def destinations(self):
        return json.loads(self.config().get("destinations_json", "[]"))

    def map_group(self, group_id, destination_id):
        matches = [
            x
            for x in self.destinations()
            if (x.get("id") or x.get("tag")) == destination_id and verified(x)
        ]
        if len(matches) != 1 or not self.repo.get("groups", group_id):
            raise ValueError(
                "Select a verified destination and an existing Google group."
            )
        with self.db:
            self.db.execute(
                "INSERT INTO mp_email_groups VALUES(?,?,?) "
                "ON CONFLICT(group_id) DO UPDATE SET "
                "destination_id=excluded.destination_id,"
                "destination=excluded.destination",
                (group_id, destination_id, matches[0]["email"]),
            )

    def rows(self):
        rows = [
            dict(x)
            for x in self.db.execute("""
            SELECT b.id AS brand_id,b.name,b.group_id,g.identity_ref,
            e.email,e.destination,e.rule_id,
            COALESCE(e.state,'NOT_CONFIGURED') AS state,e.error,
            m.destination AS selected_destination FROM mp_brands b
            LEFT JOIN mp_groups g ON g.id=b.group_id
            LEFT JOIN mp_brand_emails e ON e.brand_id=b.id
            LEFT JOIN mp_email_groups m ON m.group_id=b.group_id ORDER BY b.name""")
        ]
        suggestions = {}
        for row in rows:
            try:
                candidate = suggest_email(row["name"])
            except ValueError:
                candidate = None
            suggestions[row["brand_id"]] = candidate
        for row in rows:
            if row["email"] is None:
                candidate = suggestions[row["brand_id"]]
                if (
                    not candidate
                    or list(suggestions.values()).count(candidate) > 1
                    or any(x["email"] == candidate for x in rows)
                ):
                    row.update(
                        state="CONFLICT", error="Choose an explicit unique address."
                    )
        return rows

    def prepare(self, brand_id, email=None):
        brand = self.repo.get("brands", brand_id)
        if not brand:
            raise ValueError("Unknown brand.")
        old = self.db.execute(
            "SELECT * FROM mp_brand_emails WHERE brand_id=?", (brand_id,)
        ).fetchone()
        if old and (old["rule_id"] or old["post_started"]):
            if email and email.lower() != old["email"]:
                raise ValueError(
                    "Provisioned or uncertain email addresses are permanent."
                )
            return old["email"]
        email = (
            email or (old["email"] if old else suggest_email(brand["name"]))
        ).lower()
        if (
            not re.fullmatch(
                r"[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?@autotech\.gripe", email
            )
            or ".." in email
        ):
            raise ValueError("Invalid email address.")
        collision = self.db.execute(
            "SELECT brand_id FROM mp_brand_emails WHERE email=? AND brand_id<>?",
            (email, brand_id),
        ).fetchone()
        # Include brands not prepared yet when detecting normalized collisions.
        for other in self.repo.rows("brands"):
            try:
                candidate = suggest_email(other["name"])
            except ValueError:
                continue
            if other["id"] != brand_id and email == candidate:
                collision = True
        if collision:
            raise ValueError("EMAIL_CONFLICT: choose another address explicitly.")
        with self.db:
            self.db.execute(
                "INSERT INTO mp_brand_emails(brand_id,email,group_id) VALUES(?,?,?) "
                "ON CONFLICT(brand_id) DO UPDATE SET email=excluded.email,"
                "group_id=excluded.group_id,state='PREPARED',error=NULL",
                (brand_id, email, brand["group_id"]),
            )
        return email

    def sync(self):
        api = self.api()
        rules, destinations = api.list_rules(), api.list_destinations()
        destinations = [
            {
                "id": x.get("id") or x.get("tag"),
                "email": x["email"],
                "verified": x.get("verified"),
            }
            for x in destinations
        ]
        timestamp = _now()
        with self.db:
            self.db.execute(
                "UPDATE mp_email_config SET destinations_json=?,last_sync=?",
                (json.dumps(destinations), timestamp),
            )
        for brand in self.repo.rows("brands"):
            try:
                self.prepare(brand["id"])
            except ValueError:
                continue
        valid = {x["email"].lower() for x in destinations if verified(x)}
        for row in self.rows():
            if not row["email"]:
                continue
            matches = [
                r
                for r in rules
                if any(
                    m.get("type") == "literal"
                    and m.get("field") == "to"
                    and str(m.get("value", "")).lower() == row["email"]
                    for m in r.get("matchers", [])
                )
            ]
            stored = self.db.execute(
                "SELECT * FROM mp_brand_emails WHERE brand_id=?", (row["brand_id"],)
            ).fetchone()
            state, error, rule_id, destination = (
                "PREPARED",
                None,
                stored["rule_id"],
                row["selected_destination"],
            )
            if len(matches) == 1:
                remote = matches[0]
                actions = remote.get("actions", [])
                values = (
                    actions[0].get("value", [])
                    if len(actions) == 1 and actions[0].get("type") == "forward"
                    else []
                )
                remote_dest = values[0] if len(values) == 1 else None
                rule_id = remote.get("id") or remote.get("tag")
                destination = remote_dest
                if (
                    not rule_id
                    or not remote.get("enabled")
                    or len(remote.get("matchers", [])) != 1
                    or not remote_dest
                ):
                    state, error = (
                        "CONFLICT",
                        "Existing rule is not an enabled single-address forward.",
                    )
                elif (
                    row["selected_destination"]
                    and remote_dest.lower() != row["selected_destination"].lower()
                ):
                    state, error = (
                        "CONFLICT",
                        "Remote destination differs from selected Google destination.",
                    )
                elif remote_dest.lower() not in valid:
                    state = "DESTINATION_UNVERIFIED"
                else:
                    state = (
                        "ACTIVE" if row["selected_destination"] else "NOT_CONFIGURED"
                    )
            elif len(matches) > 1:
                state, error = "CONFLICT", "Multiple remote rules match this address."
            elif stored["post_started"] or stored["rule_id"]:
                state, error = (
                    "REMOTE_UNKNOWN",
                    "Previous request or remote rule requires manual reconciliation.",
                )
            elif not destination:
                state = "NOT_CONFIGURED"
            elif destination.lower() not in valid:
                state = "DESTINATION_UNVERIFIED"
            with self.db:
                self.db.execute(
                    "UPDATE mp_brand_emails SET destination=?,rule_id=?,"
                    "state=?,last_sync=?,error=? WHERE brand_id=?",
                    (destination, rule_id, state, timestamp, error, row["brand_id"]),
                )
        return {
            "rules": len(rules),
            "brands": self.rows(),
            "to_create": sum(x["state"] == "PREPARED" for x in self.rows()),
            "limit": 200,
            "mode": "PREVIEW_ONLY",
        }

    def create(
        self, brand_id, *, confirm=False, expected_email=None, expected_destination=None
    ):
        if not confirm:
            raise ValueError("Individual confirmation required.")
        report = (
            self.sync()
        )  # Complete read before any POST; no retry of remote writes.
        row = next(x for x in report["brands"] if x["brand_id"] == brand_id)
        if expected_email is not None and (row["email"], row["destination"]) != (
            expected_email,
            expected_destination,
        ):
            raise ValueError("Address or destination changed; review again.")
        if row["state"] == "ACTIVE":
            return {"state": "ACTIVE", "created": False, "rule_id": row["rule_id"]}
        if row["state"] != "PREPARED" or report["rules"] >= 200:
            raise ValueError(
                "Rule blocked: verify configuration, conflicts and domain limit."
            )
        with self.db:
            changed = self.db.execute(
                "UPDATE mp_brand_emails SET post_started=1,state='REMOTE_UNKNOWN',"
                "error='Request pending reconciliation' WHERE brand_id=? "
                "AND post_started=0 AND rule_id IS NULL AND state='PREPARED'",
                (brand_id,),
            ).rowcount
        if changed != 1:
            raise ValueError(
                "Previous request exists; synchronize without repeating the POST."
            )
        try:
            result = self.api().create_rule(row["email"], row["destination"])
            rule_id = result.get("id") or result.get("tag")
            if rule_id:
                with self.db:
                    self.db.execute(
                        "UPDATE mp_brand_emails SET rule_id=? WHERE brand_id=?",
                        (rule_id, brand_id),
                    )
        except CloudflareError as exc:
            if not exc.uncertain:
                with self.db:
                    self.db.execute(
                        "UPDATE mp_brand_emails SET post_started=0,state='FAILED',"
                        "error=? WHERE brand_id=?",
                        (str(exc), brand_id),
                    )
                return {"state": "FAILED", "created": False, "error": str(exc)}
        except Exception:
            pass  # Never infer failure after a POST may have reached Cloudflare.
        try:
            self.sync()
        except Exception:
            pass
        final = self.db.execute(
            "SELECT state,rule_id FROM mp_brand_emails WHERE brand_id=?", (brand_id,)
        ).fetchone()
        return {
            "state": final["state"],
            "rule_id": final["rule_id"],
            "created": final["state"] == "ACTIVE",
        }

    def consult(self, brand_id):
        row = self.db.execute(
            "SELECT rule_id FROM mp_brand_emails WHERE brand_id=?", (brand_id,)
        ).fetchone()
        if row and row["rule_id"]:
            self.api().get_rule(row["rule_id"])
        return self.sync()

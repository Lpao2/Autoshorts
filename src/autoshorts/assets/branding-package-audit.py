"""Fixed read-only server probe. No credential serialization or operational writes."""

import hashlib
import json
import sqlite3
import sys
from datetime import UTC, datetime
from pathlib import Path

from autoshorts.automation_store import AutomationStore
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.youtube_branding import GoogleYouTubeBrandingBackend
from autoshorts.youtube_oauth import GoogleYouTubeOAuthBackend

request = json.load(sys.stdin)
selection = request["selection"]
ids = [r["channel_id"] for r in selection]
if len(ids) != 30 or len(set(ids)) != 30:
    raise ValueError("Expected exactly 30 audited channels")
config_path = Path("/srv/autoshorts/config/automation.local.json")
config_bytes = config_path.read_bytes()
config = AutomationStore(config_path).load()
channels = {c.channel_id: c for t in config.themes for c in t.channels}
connection = sqlite3.connect(
    "file:/srv/autoshorts/data/autoshorts.db?mode=ro", uri=True
)
connection.row_factory = sqlite3.Row
credentials = FilesystemCredentialStore("/srv/autoshorts/credentials")
backend = GoogleYouTubeBrandingBackend()
oauth = GoogleYouTubeOAuthBackend()
report = dict(
    schema_version=1,
    collected_at=datetime.now(UTC).isoformat(),
    channels=[],
    catalog=[
        dict(
            channel_id=c.channel_id,
            name=c.name,
            youtube_channel_id=c.youtube_channel_id,
            google_identity_id=c.google_identity_id,
            enabled=c.enabled,
        )
        for c in channels.values()
    ],
    config_backup=json.loads(config_bytes),
    config_sha256=hashlib.sha256(config_bytes).hexdigest(),
    operational_writes=False,
)


def scoped_rows(table, column="publishing_channel_id"):
    placeholders = ",".join("?" for _ in ids)
    return [
        dict(r)
        for r in connection.execute(
            f"SELECT * FROM {table} WHERE {column} IN ({placeholders}) ORDER BY {column}",  # noqa: E501
            ids,
        )
    ]


def metadata():
    return {
        t: scoped_rows(t)
        for t in (
            "channel_bindings",
            "scheduler_channel_settings",
            "publications",
            "publication_jobs",
            "channel_brand_kits",
        )
    }


before = metadata()
credential_digests = {}
api = None
for i, selected in enumerate(selection):
    c = channels.get(selected["channel_id"])
    row = dict(
        channel_id=selected["channel_id"],
        expected_youtube_id=selected["youtube_id"],
        expected_name=selected["name"],
        status="BLOCKED",
        blockers=[],
    )
    report["channels"].append(row)
    if c is None:
        row["blockers"].append("MISSING_CONFIG_CHANNEL")
        continue
    row.update(
        config_name=c.name,
        google_identity_id=c.google_identity_id,
        enabled=c.enabled,
        production_enabled=c.production_profile.enabled,
    )
    if c.youtube_channel_id != selected["youtube_id"]:
        row["blockers"].append("CONFIG_SELECTION_ID_MISMATCH")
    binding = connection.execute(
        "SELECT * FROM channel_bindings WHERE publishing_channel_id=?", (c.channel_id,)
    ).fetchone()
    if binding is None:
        row["blockers"].append("MISSING_BINDING")
        continue
    row["binding"] = dict(binding)
    if (
        binding["youtube_channel_id"] != selected["youtube_id"]
        or binding["google_identity_id"] != c.google_identity_id
    ):
        row["blockers"].append("BINDING_IDENTITY_MISMATCH")
        continue
    row["credential_ref"] = binding["credential_ref"]
    paused = connection.execute(
        "SELECT paused FROM scheduler_channel_settings WHERE publishing_channel_id=?",
        (c.channel_id,),
    ).fetchone()
    row["scheduler_paused"] = bool(paused and paused[0])
    try:
        payload = credentials.read(binding["credential_ref"])
        credential_digests[binding["credential_ref"]] = hashlib.sha256(
            payload.encode()
        ).hexdigest()
        scopes = json.loads(payload).get("scopes", [])
        if isinstance(scopes, str):
            scopes = scopes.split()
        row["granted_scopes"] = scopes
        credential = oauth.load(payload, tuple(scopes))
        # GET mine=true proves the token's own channel; a public ID lookup cannot do that.  # noqa: E501
        remote = backend.get_channel(credential)
        row["remote"] = remote
        if remote["id"] != selected["youtube_id"]:
            row["blockers"].append("OAUTH_ACTUAL_CHANNEL_MISMATCH")
        elif not row["blockers"]:
            row["status"] = "VERIFIED"
        if api is None:
            api = backend._api(credential)
    except Exception as error:
        # Never serialize raw exception/request contents: OAuth errors can contain secrets.  # noqa: E501
        row["blockers"].append("OAUTH_READ_FAILED:" + type(error).__name__)
    print(f"Audited {i + 1}/30", file=sys.stderr, flush=True)

# Detect collisions with current names across the entire configured catalog.
report["public_catalog"] = []
if api is not None:
    youtube_ids = [
        c.youtube_channel_id for c in channels.values() if c.youtube_channel_id
    ]
    for start in range(0, len(youtube_ids), 50):
        response = (
            api.channels()
            .list(
                part="snippet",
                id=",".join(youtube_ids[start : start + 50]),
                maxResults=50,
            )
            .execute(num_retries=2)
        )
        report["public_catalog"].extend(response.get("items", []))

roots = [
    Path("/srv/autoshorts/data/branding/maquina-preguica-3d/canais-consolidados"),
    Path("/srv/projects/autoshorts/branding/maquina-preguica-3d/canais-consolidados"),
]
report["server_assets"] = []
for base in roots:
    files = []
    for f in request["files"]:
        path = (base / f["relative_path"]).resolve()
        if not path.is_relative_to(base) or path.suffix.lower() != ".png":
            raise ValueError("Invalid asset path")
        exists = path.is_file()
        actual = hashlib.sha256(path.read_bytes()).hexdigest() if exists else None
        files.append(
            dict(
                relative_path=f["relative_path"],
                exists=exists,
                sha256=actual,
                matches=actual == f["sha256"],
            )
        )
    report["server_assets"].append(dict(root=str(base), files=files))
report["operational_metadata_unchanged"] = before == metadata()
report["credential_files_unchanged"] = all(
    hashlib.sha256(credentials.read(ref).encode()).hexdigest() == digest
    for ref, digest in credential_digests.items()
)
report["config_unchanged"] = config_path.read_bytes() == config_bytes
report["metadata_backup"] = before
report["policy_backup"] = {
    table: [dict(row) for row in connection.execute("SELECT * FROM " + table)]
    for table in (
        "theme_market_profiles",
        "theme_posting_profiles",
        "posting_windows",
        "channel_posting_overrides",
        "scheduler_settings",
        "orchestrator_settings",
        "orchestrator_channel_settings",
    )
}
report["policy_backup_at"] = datetime.now(UTC).isoformat()
connection.close()
print(json.dumps(report, ensure_ascii=False))

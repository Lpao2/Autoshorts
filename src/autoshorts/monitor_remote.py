"""Read-only server snapshot; executed over SSH by the desktop monitor."""

import json
import sqlite3
import subprocess
from datetime import UTC, datetime, timedelta


def collect(connection, youtube, now):
    connection.row_factory = sqlite3.Row
    videos = []
    rows = connection.execute(
        "SELECT p.remote_video_id,p.title,p.published_at,b.youtube_channel_title "
        "FROM publications p JOIN channel_bindings b "
        "ON b.publishing_channel_id=p.publishing_channel_id "
        "WHERE p.remote_video_id IS NOT NULL AND p.privacy_status='public' "
        "ORDER BY p.published_at DESC LIMIT 30"
    ).fetchall()
    remote = {}
    if rows and youtube is not None:
        response = (
            youtube.videos()
            .list(
                part="snippet,statistics,status",
                id=",".join(r["remote_video_id"] for r in rows),
            )
            .execute()
        )
        remote = {v["id"]: v for v in response.get("items", [])}
    for row in rows:
        item = remote.get(row["remote_video_id"])
        stats = item.get("statistics", {}) if item else {}
        videos.append(
            {
                "id": row["remote_video_id"],
                "title": row["title"],
                "channel": row["youtube_channel_title"],
                "published": row["published_at"],
                "views": stats.get("viewCount"),
                "likes": stats.get("likeCount"),
                "comments": stats.get("commentCount"),
                "status": item["status"]["privacyStatus"] if item else "Indisponível",
            }
        )
    jobs = [
        dict(r)
        for r in connection.execute(
            "SELECT j.id,b.youtube_channel_title AS channel,j.resolved_publish_at "
            "AS scheduled,j.state,p.title,p.privacy_status AS privacy "
            "FROM publication_jobs j JOIN publications p ON p.id=j.publication_id "
            "LEFT JOIN channel_bindings b "
            "ON b.publishing_channel_id=j.publishing_channel_id "
            "WHERE j.state IN ('SCHEDULED','QUEUED','RUNNING') "
            "AND julianday(j.resolved_publish_at)<=julianday(?) "
            "ORDER BY julianday(j.resolved_publish_at)",
            ((now + timedelta(hours=48)).isoformat(),),
        )
    ]
    counts = dict(
        connection.execute(
            "SELECT state,count(*) FROM publication_jobs GROUP BY state"
        ).fetchall()
    )
    return {
        "updated": now.isoformat(),
        "videos": videos,
        "jobs": jobs,
        "counts": counts,
        "accounts": collect_accounts(connection),
    }


def collect_accounts(connection):
    """Report persisted binding health without refreshing or exposing credentials."""
    accounts = []
    for row in connection.execute(
        "SELECT youtube_channel_title,google_identity_id,status,last_verified_at "
        "FROM channel_bindings ORDER BY status='CONNECTED',youtube_channel_title"
    ):
        status = row["status"]
        action = {
            "CONNECTED": "Nenhuma ação; conexão registrada como válida.",
            "REVOKED": "Reautorizar OAuth e selecionar este canal no Google.",
            "INVALID": "Reconectar OAuth e conferir conta e Channel ID.",
        }.get(status, "Verificar o binding e conectar o canal pelo OAuth.")
        accounts.append(
            {
                "channel": row["youtube_channel_title"],
                "identity": row["google_identity_id"],
                "status": status,
                "verified": row["last_verified_at"],
                "action": action,
                "needs_attention": status != "CONNECTED",
            }
        )
    return accounts


def main():
    from dotenv import load_dotenv

    from autoshorts.credential_store import FilesystemCredentialStore
    from autoshorts.youtube_oauth import YOUTUBE_SCOPES, GoogleYouTubeOAuthBackend

    load_dotenv("/srv/autoshorts/run/runtime.env")
    load_dotenv("/srv/autoshorts/run/secrets.env")
    connection = sqlite3.connect(
        "file:/srv/autoshorts/data/autoshorts.db?mode=ro",
        uri=True,
    )
    connection.row_factory = sqlite3.Row
    from googleapiclient.discovery import build

    youtube = None
    warning = None
    # Use a recent active binding, avoiding retired pilot credentials.
    bindings = connection.execute(
        "SELECT DISTINCT b.credential_ref FROM publications p "
        "JOIN channel_bindings b "
        "ON b.publishing_channel_id=p.publishing_channel_id "
        "WHERE p.remote_video_id IS NOT NULL AND p.privacy_status='public' "
        "ORDER BY p.published_at DESC LIMIT 3"
    ).fetchall()
    for binding in bindings:
        try:
            credentials = GoogleYouTubeOAuthBackend().load(
                FilesystemCredentialStore().read(binding[0]),
                YOUTUBE_SCOPES,
            )
            from google.auth.transport.requests import Request

            if not credentials.valid:
                credentials.refresh(Request())
            youtube = build(
                "youtube",
                "v3",
                credentials=credentials,
                cache_discovery=False,
            )
            break
        except Exception:
            continue
    try:
        result = collect(connection, youtube, datetime.now(UTC))
    except Exception:
        result = collect(connection, None, datetime.now(UTC))
        warning = "YouTube indisponível: métricas não puderam ser atualizadas."
    if youtube is None:
        warning = "Não foi possível autorizar a consulta das métricas."
    result["warning"] = warning
    result["services"] = subprocess.run(
        [
            "systemctl",
            "show",
            "autoshorts-orchestrator.service",
            "autoshorts-scheduler.service",
            "-p",
            "Id",
            "-p",
            "ActiveState",
            "-p",
            "NRestarts",
        ],
        capture_output=True,
        text=True,
        timeout=10,
    ).stdout.strip()
    connection.close()
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()

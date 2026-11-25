"""Read-only server snapshot; executed over SSH by the desktop monitor."""

import json
import sqlite3
import subprocess
from datetime import UTC, datetime, timedelta
from pathlib import Path


def collect(connection, youtube, now, config=None):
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
            "SELECT j.id,j.publishing_channel_id AS channel_id,"
            "b.youtube_channel_title AS channel,j.resolved_publish_at "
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
    result = {
        "updated": now.isoformat(),
        "videos": videos,
        "jobs": jobs,
        "counts": counts,
        "accounts": collect_accounts(connection),
        "health": collect_pipeline_health(connection, now),
    }
    if config is not None:
        apply_catalog(result, connection, config)
    return result


def apply_catalog(result, connection, config):
    """Operational projection only: preserve all history, bindings and jobs."""
    channels = {
        c["channel_id"]: c for t in config["themes"] for c in t.get("channels", [])
    }
    originals = {
        key
        for key, c in channels.items()
        if "original-3d" in c.get("production_profile", {}).get("recipes", [])
        or key == "80ccd65e-05e3-5b4d-b9af-52978a32d1d8"
    }
    publications = {
        r["id"]: dict(r)
        for r in connection.execute(
            "SELECT id,publishing_channel_id,video_path,video_checksum,"
            "status,title FROM publications"
        )
    }
    three_d = set()
    for key, p in publications.items():
        if p["publishing_channel_id"] not in originals:
            continue
        try:
            manifest = json.loads(
                (Path(p["video_path"]).parent / "manifest.json").read_text()
            )
            if (
                manifest.get("pipeline") == "maquina-preguica-3d"
                and manifest.get("channel_id") == p["publishing_channel_id"]
                and manifest.get("checksums", {}).get("video") == p["video_checksum"]
            ):
                three_d.add(key)
        except (OSError, ValueError, TypeError):
            pass
    archived = []
    superseded = set()
    if connection.execute(
        "SELECT 1 FROM sqlite_master WHERE name='production_supersessions'"
    ).fetchone():
        superseded = {
            r[0]
            for r in connection.execute(
                "SELECT old_publication_id FROM production_supersessions"
            )
        }
    legacy_publications = set()
    for pid, p in publications.items():
        if (
            p["publishing_channel_id"] in originals
            and pid not in three_d
            and p["status"] in {"READY_FOR_REVIEW", "APPROVED_FOR_PUBLISH"}
        ):
            legacy_publications.add(pid)
            archived.append(
                dict(
                    channel=channels[p["publishing_channel_id"]]["name"],
                    kind="Corte legado",
                    source="publication",
                    detail=f"#{pid} · {p['title']} · {p['status']}",
                )
            )
    for field in ("accounts", "jobs", "health"):
        visible = []
        for item in result[field]:
            key = item.get("channel_id")
            channel = channels.get(key)
            publication = None
            if field == "jobs":
                row = connection.execute(
                    "SELECT publication_id FROM publication_jobs WHERE id=?",
                    (item["id"],),
                ).fetchone()
                publication = row[0] if row else None
            if field == "health":
                import re

                match = re.search(r"Publication (\d+):", item["detail"])
                publication = int(match[1]) if match else None
            if publication in superseded:
                continue
            legacy = key in originals and (
                (publication is not None and publication not in three_d)
                or (field == "health" and item["kind"] == "SOURCE_ACCESS_BLOCKED")
            )
            if channel is None or not channel.get("enabled", True) or legacy:
                if legacy and publication in legacy_publications:
                    continue
                archived.append(
                    dict(
                        channel=channel["name"] if channel else item["channel"],
                        kind="Corte legado" if legacy else "Reserva/inativo",
                        source=field,
                        detail=item.get(
                            "detail", item.get("title", item.get("action", ""))
                        ),
                    )
                )
            else:
                item["channel"] = channel["name"]
                visible.append(item)
        result[field] = visible
    result["archived"] = archived
    result["originals"] = []
    for key in originals:
        c = channels[key]
        pending = [
            p
            for pid, p in publications.items()
            if pid in three_d
            and pid not in superseded
            and p["publishing_channel_id"] == key
            and p["status"] in {"READY_FOR_REVIEW", "APPROVED_FOR_PUBLISH"}
        ]
        result["originals"].append(
            dict(
                channel_id=key,
                channel=c["name"],
                production_enabled=c.get("production_profile", {}).get(
                    "enabled", False
                ),
                posting_enabled=c.get("posting_policy", {}).get("enabled", False),
                times=c.get("posting_policy", {}).get("posting_windows", []),
                publications=[
                    dict(id=p["id"], title=p["title"], status=p["status"])
                    for p in pending
                ],
            )
        )
    result["originals"].sort(key=lambda r: r["channel"])
    result["catalog_summary"] = dict(
        active=sum(c.get("enabled", True) for c in channels.values()),
        inactive=sum(not c.get("enabled", True) for c in channels.values()),
        originals=len(originals),
    )


def collect_accounts(connection):
    """Report persisted binding health without refreshing or exposing credentials."""
    accounts = []
    columns = {r[1] for r in connection.execute("PRAGMA table_info(channel_bindings)")}
    identity = "publishing_channel_id" if "publishing_channel_id" in columns else "NULL"
    for row in connection.execute(
        f"SELECT {identity} AS channel_id,youtube_channel_title,"
        "google_identity_id,status,last_verified_at "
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
                "channel_id": row["channel_id"],
                "channel": row["youtube_channel_title"],
                "identity": row["google_identity_id"],
                "status": status,
                "verified": row["last_verified_at"],
                "action": action,
                "needs_attention": status != "CONNECTED",
            }
        )
    return accounts


def collect_pipeline_health(connection, now):
    """Persisted operational blockers only; never mutates data or prints raw errors."""
    connection.row_factory = sqlite3.Row
    columns = {r[1] for r in connection.execute("PRAGMA table_info(publications)")}
    required = {"id", "status", "created_at", "updated_at", "publishing_channel_id"}
    if not required <= columns:
        return []  # Older snapshots may not provide pipeline health.
    issues = []
    for row in connection.execute(
        "SELECT p.id,p.publishing_channel_id AS channel_id,p.status,p.updated_at,"
        "b.youtube_channel_title channel "
        "FROM publications p JOIN channel_bindings b USING(publishing_channel_id) "
        "WHERE p.status IN ('READY_FOR_REVIEW','APPROVED_FOR_PUBLISH') "
        "AND p.remote_video_id IS NULL "
        "AND julianday(coalesce(p.updated_at,p.created_at))<=julianday(?) "
        "AND NOT EXISTS (SELECT 1 FROM publication_jobs j WHERE j.publication_id=p.id)",
        ((now - timedelta(minutes=30)).isoformat(),),
    ):
        reviewing = row["status"] == "READY_FOR_REVIEW"
        issues.append(
            {
                "channel": row["channel"],
                "channel_id": row["channel_id"],
                "kind": "AWAITING_REVIEW" if reviewing else "UNSCHEDULED_PUBLICATION",
                "severity": "info" if reviewing else "error",
                "detail": f"Publication {row['id']}: {row['status']}, sem job. "
                + (
                    "Aguardando revisão; sem agendamento automático."
                    if reviewing
                    else "Pode estar impedindo a reposição de estoque."
                ),
                "action": (
                    "Revisar o vídeo; aprovar e agendar somente se desejado."
                    if reviewing
                    else "Validar OAuth/mídia e agendar a Publication já aprovada."
                ),
                "observed": row["updated_at"],
            }
        )
    tables = {
        r[0]
        for r in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")
    }
    if "orchestrator_decisions" not in tables:
        return issues
    progress_filter = ""
    if {"videos", "orchestrator_artifact_assignments"} <= tables:
        progress_filter = (
            " AND NOT EXISTS (SELECT 1 FROM orchestrator_artifact_assignments a "
            "JOIN videos v ON v.youtube_id=a.youtube_id "
            "WHERE a.publishing_channel_id=d.publishing_channel_id "
            "AND v.status NOT IN ('FAILED','DISCOVERED','DOWNLOADING') "
            "AND julianday(v.updated_at)>julianday(d.finished_at))"
        )
    for row in connection.execute(
        "SELECT d.publishing_channel_id AS channel_id,b.youtube_channel_title channel,"
        "d.error,d.finished_at "
        "FROM orchestrator_decisions d JOIN channel_bindings b "
        "USING(publishing_channel_id) "
        "WHERE d.id=(SELECT max(latest.id) FROM orchestrator_decisions latest "
        "WHERE latest.publishing_channel_id=d.publishing_channel_id "
        "AND latest.result NOT IN ('NONE','LIMITED','BACKOFF','LOCKED','PAUSED')) "
        "AND d.result LIKE 'FAILED%' "
        "AND NOT EXISTS (SELECT 1 FROM publications p "
        "WHERE p.publishing_channel_id=d.publishing_channel_id "
        "AND (julianday(p.created_at)>julianday(d.finished_at) "
        "OR julianday(p.published_at)>julianday(d.finished_at)))" + progress_filter
    ):
        error = (row["error"] or "").lower()
        if any(
            token in error
            for token in (
                "not a bot",
                "anti_bot",
                "sign in",
                "cookies",
                "confirm your age",
            )
        ):
            issues.append(
                {
                    "channel": row["channel"],
                    "channel_id": row["channel_id"],
                    "kind": "SOURCE_ACCESS_BLOCKED",
                    "detail": "A última tentativa de produção falhou "
                    "por verificação de acesso à fonte.",
                    "action": "Validar acesso às fontes; renovar sessão de coleta "
                    "ou selecionar fonte pública autorizada. "
                    "OAuth de upload é separado.",
                    "observed": row["finished_at"],
                }
            )
    return issues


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
    config = json.loads(
        Path("/srv/autoshorts/config/automation.local.json").read_text()
    )
    try:
        result = collect(connection, youtube, datetime.now(UTC), config)
    except Exception:
        result = collect(connection, None, datetime.now(UTC), config)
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

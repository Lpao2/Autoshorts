"""Join Studio measurements to the exact timeline of a published 3D Short."""

from __future__ import annotations

import argparse
import csv
import fcntl
import io
import json
import math
import re
import statistics
import subprocess
import unicodedata
from datetime import date, datetime
from pathlib import Path
from zipfile import ZipFile
from zoneinfo import ZoneInfo

from autoshorts.library_archive import sha, write_json
from autoshorts.library_production import remote

STATE = Path.home() / ".local/state/autoshorts/shorts-insights"
VIDEOS = Path.home() / "Desktop/maquina-preguica-3d/videos"
BRAZIL = ZoneInfo("America/Sao_Paulo")
VIDEO_ID = re.compile(r"[A-Za-z0-9_-]{11}\Z")
JOB_ID = re.compile(r"original-[0-9a-f]{24}\Z")
METRICS = {
    "stayed_pct": ("stayed to watch", "continuaram a ver", "continuaram assistindo"),
    "average_seconds": ("average view duration", "duração média da visualização"),
    "average_pct": (
        "average percentage viewed",
        "percentagem média de visualização",
        "percentual médio de visualização",
        "porcentagem média visualizada",
    ),
    "engaged_views": (
        "engaged views",
        "visualizações ativas",
        "visualizações engajadas",
        "visualizações intencionais",
        "visualizações com engajamento",
    ),
}
PERIODS = ("since_publication", "first_7_days", "unspecified")


def normalize(value):
    ascii_text = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    return " ".join(re.findall(r"[a-z0-9]+", ascii_text.lower()))


CATALOG_QUERY = """
import hashlib,json,math,sqlite3,sys
from pathlib import Path

scope = json.load(sys.stdin)
requested = set(scope['videos'])
channels = scope['channels']
with sqlite3.connect('file:/srv/autoshorts/data/autoshorts.db?mode=ro',uri=True) as db:
    db.row_factory=sqlite3.Row
    base = '''SELECT p.remote_video_id AS video_id,p.youtube_channel_id,p.title,p.published_at,
        p.video_checksum,p.video_path,b.youtube_channel_title AS channel
        FROM publications p LEFT JOIN channel_bindings b
        ON b.publishing_channel_id=p.publishing_channel_id
        WHERE p.status='PUBLISHED' AND p.privacy_status='public' AND p.remote_video_id IS NOT NULL'''
    recent = db.execute(base + ' AND p.youtube_channel_id IN (' + ','.join('?' for _ in channels) +
                        ') ORDER BY p.published_at DESC LIMIT 180', channels).fetchall()
    extra = (db.execute(base + ' AND p.remote_video_id IN (' + ','.join('?' for _ in requested) + ')',
                        sorted(requested)).fetchall() if requested else [])
    results={}
    for row in [*extra,*recent]:
        video_id=row['video_id']
        if video_id in results or (len(results)>=60 and video_id not in requested):
            continue
        delivery=Path(row['video_path']).parent
        try:
            manifest=json.loads((delivery/'manifest.json').read_text())
            hashes=manifest['checksums']
            if (manifest['pipeline'] != 'maquina-preguica-3d' or
                manifest['youtube_channel_id'] != row['youtube_channel_id'] or
                hashes['video'] != row['video_checksum']):
                continue
            raw=(delivery/'timeline.json').read_bytes()
            if hashlib.sha256(raw).hexdigest()!=hashes['timeline']:
                continue
            timeline=json.loads(raw)
            if not math.isfinite(timeline['total']) or not 0 < timeline['total'] <= 180:
                continue
            metadata={key:row[key] for key in row.keys() if key!='video_path'}
            results[video_id]=metadata | {'job_id':manifest['job_id'],
                'timeline_checksum':hashes['timeline'],'duration':timeline['total']}
            if video_id in requested:
                results[video_id]['timeline']={'total':timeline['total'],'frases':timeline['frases']}
        except (OSError,ValueError,KeyError,TypeError):
            continue
print(json.dumps(list(results.values()),ensure_ascii=False))
"""


def read_catalog(video_ids):
    from autoshorts.channel_library import ChannelLibrary

    channels = sorted(
        {row.youtube_id for row in ChannelLibrary(include_legacy=True).list()}
    )
    try:
        return remote(
            CATALOG_QUERY,
            {"videos": sorted(video_ids), "channels": channels},
            timeout=45,
        )
    except (RuntimeError, subprocess.TimeoutExpired) as error:
        raise RuntimeError(
            "O catálogo dos Shorts está temporariamente indisponível via SSH."
        ) from error


def numeric(value, *, seconds=False, count=False):
    if value is None or str(value).strip() in {"", "-", "—", "–", "N/A"}:
        return None
    value = str(value).strip().removesuffix("%").strip()
    if seconds and ":" in value:
        n = sum(
            float(part.replace(",", ".")) * 60**i
            for i, part in enumerate(reversed(value.split(":")))
        )
    elif count:
        value = re.sub(r"\s", "", value)
        if re.fullmatch(r"\d{1,3}([.,]\d{3})+", value):
            value = re.sub(r"[.,]", "", value)
        v = float(value.replace(",", "."))
        if not v.is_integer():
            raise ValueError(
                "Visualizações engajadas precisam ser uma contagem inteira."
            )
        n = int(v)
    else:
        n = float(value.replace(",", "."))
    if not math.isfinite(n) or n < 0:
        raise ValueError("Métrica negativa ou inválida.")
    return n


def csv_records(text, through, period, selected_video=None):
    header = text.splitlines()[:1]
    if not header:
        return []
    separator = ";" if header[0].count(";") > header[0].count(",") else ","
    reader = csv.DictReader(io.StringIO(text), delimiter=separator)
    cols = {normalize(header): header for header in (reader.fieldnames or ())}
    video = next(
        (
            cols[k]
            for k in ("video id", "id do video", "video", "content", "conteudo")
            if k in cols
        ),
        None,
    )
    metric_cols = {
        metric: next(
            (
                original
                for key, original in cols.items()
                if key in {normalize(name) for name in (metric, *aliases)}
            ),
            None,
        )
        for metric, aliases in METRICS.items()
    }
    if not video or not any(metric_cols.values()):
        return csv_curve(reader, cols, selected_video, through, period)
    return [
        dict(
            video_id=row[video].strip(),
            through=through,
            period=period,
            source="studio_csv",
            metrics={key: row[column] for key, column in metric_cols.items() if column},
        )
        for row in reader
        if row.get(video) and VIDEO_ID.fullmatch(row[video].strip())
    ]


def csv_curve(reader, columns, video, through, period):
    position = next(
        (
            key
            for key in (
                "segundo",
                "timestamp",
                "video time",
                "tempo do video",
                "elapsed video time ratio",
                "elapsedvideotimeratio",
            )
            if key in columns
        ),
        None,
    )
    retention = next(
        (
            key
            for key in (
                "retencao",
                "retencao do publico",
                "audience retention",
                "absolute audience retention",
                "audience watch ratio",
                "audiencewatchratio",
            )
            if key in columns
        ),
        None,
    )
    if not position or not retention or not video:
        return []
    seconds = position in {"segundo", "timestamp", "video time", "tempo do video"}
    ratio = retention in {"audience watch ratio", "audiencewatchratio"}
    points = []
    for row in reader:
        at = numeric(row.get(columns[position]), seconds=seconds)
        watch = numeric(row.get(columns[retention]))
        if at is not None and watch is not None:
            points.append([at, watch if ratio else watch / 100])
    return (
        [
            {
                "video_id": video,
                "through": through,
                "period": period,
                "source": "studio_csv",
                "retention": {
                    "points": points,
                    "axis": "seconds" if seconds else "ratio",
                },
            }
        ]
        if points
        else []
    )


def read_import(path, through=None, period="unspecified", selected_video=None):
    path = Path(path)
    through = through or datetime.now(BRAZIL).date().isoformat()
    suffix = path.suffix.lower()
    if suffix == ".json":
        raw = json.loads(path.read_text(encoding="utf-8-sig"))
        return raw.get("records", [raw]) if isinstance(raw, dict) else raw
    if suffix == ".zip":
        with ZipFile(path) as archive:
            members = [
                entry
                for entry in archive.infolist()
                if entry.filename.lower().endswith(".csv")
                and 0 < entry.file_size <= 5_000_000
            ]
            return [
                row
                for entry in members
                for row in csv_records(
                    archive.read(entry).decode("utf-8-sig"),
                    through,
                    period,
                    selected_video,
                )
            ]
    return csv_records(
        path.read_text(encoding="utf-8-sig"), through, period, selected_video
    )


def checked_snapshot(row):
    if not VIDEO_ID.fullmatch(row.get("video_id", "")):
        raise ValueError("A medição precisa do ID do vídeo do YouTube.")
    through = date.fromisoformat(row["through"]).isoformat()
    period = row.get("period", "unspecified")
    if period not in PERIODS:
        raise ValueError("Período de comparação inválido.")
    metrics = {
        key: numeric(
            row.get("metrics", {}).get(key),
            seconds=key == "average_seconds",
            count=key == "engaged_views",
        )
        for key in METRICS
    }
    if metrics["stayed_pct"] is not None and metrics["stayed_pct"] > 100:
        raise ValueError("A taxa de quem ficou precisa estar entre 0 e 100%.")
    result = {
        "video_id": row["video_id"],
        "through": through,
        "period": period,
        "source": row.get("source", "studio_snapshot"),
        "metrics": metrics,
    }
    if curve := row.get("retention"):
        axis = curve.get("axis", "ratio")
        upper = 180 if axis == "seconds" else 1
        points = sorted({(float(at), float(ratio)) for at, ratio in curve["points"]})
        if (
            axis not in {"ratio", "seconds"}
            or len(points) != len({at for at, _ in points})
            or not 2 <= len(points) <= 1000
            or any(
                not 0 <= at <= upper or not math.isfinite(ratio) or ratio < 0
                for at, ratio in points
            )
        ):
            raise ValueError(
                "Curva inválida. Use frações de tempo e taxas de retenção."
            )
        result["retention"] = {
            "through": date.fromisoformat(curve.get("through", through)).isoformat(),
            "source": curve.get("source", "studio_export"),
            "axis": axis,
            "points": points,
        }
    return result


def merge_snapshots(previous, incoming):
    rows = {(row["video_id"], row["period"], row["through"]): row for row in previous}
    for row in map(checked_snapshot, incoming):
        key = row["video_id"], row["period"], row["through"]
        old = rows.get(key, {})
        metrics = {
            name: value for name, value in row["metrics"].items() if value is not None
        }
        if old and not metrics:
            row["source"] = old["source"]
        row["metrics"] = old.get("metrics", {}) | metrics
        rows[key] = old | row
    return list(rows.values())


def local_plan(video, videos):
    job = video["job_id"]
    if not JOB_ID.fullmatch(job):
        return {}
    for folder in (videos / job, videos / (job + "-speechfix1")):
        try:
            manifest = json.loads((folder / "entrega/manifest.json").read_text())
            build = json.loads((folder / "testes/library-build.json").read_text())
            shots = build["plan"]["shots"]
            identity = manifest["checksums"]
            if (
                identity["video"] == video["video_checksum"]
                and identity["timeline"] == video["timeline_checksum"]
                and sha((folder / "cena.js").read_bytes()) == build["scene_sha256"]
                and [(s["id"], s["text"]) for s in shots]
                == [(p["plano"], p["texto"]) for p in video["timeline"]["frases"]]
            ):
                return {shot["id"]: shot for shot in shots}
        except (OSError, ValueError, KeyError, TypeError):
            continue
    return {}


def moment_at(phrases, shots, at):
    if not phrases:
        return {"phase": "Sem roteiro vinculado"}
    index = max(
        (i for i, phrase in enumerate(phrases) if phrase["inicio"] <= at), default=0
    )
    phrase = phrases[index]
    shot = shots.get(phrase["plano"], {})
    first_demo = next(
        (
            i
            for i, p in enumerate(phrases[1:], 1)
            if shots.get(p["plano"], {}).get("camera")
            in {"detalhe", "conjunto", "interior"}
        ),
        1,
    )
    phase = (
        "Gancho"
        if index < first_demo
        else "Encerramento"
        if shot.get("camera") == "cta"
        else "Demonstração"
        if shots
        else "Cena após a abertura"
    )
    words = phrase.get("palavras", ())
    if phase == "Demonstração" and any(
        normalize(w["texto"]) == "like" and abs(w["inicio"] - at) <= 2 for w in words
    ):
        phase = "Pedido de like"
    speech = " ".join(w["texto"] for w in words if at - 2 <= w["inicio"] <= at + 2)
    return {
        "phase": phase,
        "shot": phrase["plano"],
        "speech": speech or phrase["texto"],
        "camera": shot.get("camera"),
        "target": shot.get("target"),
        "next_cut": phrases[index + 1]["inicio"] if index + 1 < len(phrases) else None,
    }


def drops(points, duration, phrases, shots):
    """Find sharp falls over up to four seconds, separately by editorial phase."""
    values = [(part * duration, ratio) for part, ratio in points]
    candidates = []
    for i, (start, before) in enumerate(values):
        for next_index in range(i + 1, len(values)):
            end, after = values[next_index]
            if end - start > 4.5:
                break
            if end - start >= 1.5 and before - after >= 0.08:
                at = (start + end) / 2
                candidates.append(
                    {
                        "from": start,
                        "to": end,
                        "at": at,
                        "drop_pp": 100 * (before - after),
                        **moment_at(phrases, shots, at),
                    }
                )
    phases = {}
    for item in sorted(candidates, key=lambda row: (-row["drop_pp"], row["from"])):
        if item["phase"] not in phases and not any(
            item["from"] < selected["to"] and item["to"] > selected["from"]
            for selected in phases.values()
        ):
            phases[item["phase"]] = item
    return sorted(phases.values(), key=lambda row: row["at"])


def comparison_window(video):
    measure = video.get("measurement")
    if not measure or not video.get("published_at"):
        return None
    published = datetime.fromisoformat(video["published_at"]).astimezone(BRAZIL).date()
    days = (date.fromisoformat(measure["through"]) - published).days
    if measure["period"] == "first_7_days" and days >= 6:
        return "first_7_days", 7
    if measure["period"] == "since_publication":
        return ("since_publication", days) if days >= 0 else None
    return None


def comparables(video, rows, history):
    window = comparison_window(video)
    if window is None or not video["youtube_channel_id"]:
        return {}
    peers = [
        row
        for row in rows
        if row["video_id"] != video["video_id"]
        and row["youtube_channel_id"] == video["youtube_channel_id"]
        and abs(row["duration"] - video["duration"]) <= 0.15 * video["duration"]
    ]
    matching = []
    for peer in peers:
        snapshot = next(
            (
                m
                for m in history.get(peer["video_id"], ())
                if m["metrics"]
                and comparison_window(peer | {"measurement": m}) == window
            ),
            None,
        )
        if snapshot:
            matching.append(snapshot["metrics"])
    baseline = {}
    for name in METRICS:
        values = [m[name] for m in matching if name in m]
        if len(values) >= 2:
            baseline[name] = {
                "median": statistics.median(values),
                "videos": len(values),
            }
    return baseline


def build_report(catalog, snapshots, *, videos=VIDEOS, now=None):
    now = now or datetime.now(BRAZIL)
    indexed = {}
    for measure in sorted(snapshots, key=lambda row: row["through"], reverse=True):
        indexed.setdefault(measure["video_id"], []).append(measure)
    rows = []
    for video in catalog:
        measures = indexed.get(video["video_id"], [])
        latest = next((row for row in measures if row["metrics"]), None)
        curve = max(
            (row["retention"] for row in measures if "retention" in row),
            key=lambda record: record["through"],
            default=None,
        )
        row = {key: value for key, value in video.items() if key != "timeline"}
        row.update(measurement=latest, retention=curve, drops=[])
        if curve:
            if curve.get("axis") == "seconds":
                curve = dict(
                    curve,
                    axis="ratio",
                    points=[
                        (min(1.0, t / video["duration"]), ratio)
                        for t, ratio in curve["points"]
                        if t <= video["duration"] + 1
                    ],
                )
            row["retention"] = curve if len(curve["points"]) >= 2 else None
            if row["retention"]:
                phrases = video.get("timeline", {}).get("frases", [])
                row["drops"] = drops(
                    curve["points"],
                    video["duration"],
                    phrases,
                    local_plan(video, videos),
                )
            else:
                curve = None
        age = (
            now - datetime.fromisoformat(video["published_at"])
            if video.get("published_at")
            else None
        )
        row["status"] = (
            "Retenção disponível"
            if curve
            else "Aguardando retenção"
            if age and age.total_seconds() < 172800
            else "Curva pendente de importação"
        )
        rows.append(row)
    for row in rows:
        row["comparison"] = comparables(row, rows, indexed)
    return {
        "updated": now.isoformat(),
        "videos": rows,
        "unmatched": sorted(set(indexed) - {row["video_id"] for row in rows}),
    }


def load_optional(path, default):
    return json.loads(path.read_text()) if path.is_file() else default


def refresh(
    import_path=None,
    *,
    through=None,
    period="unspecified",
    selected_video=None,
    root=STATE,
):
    root = Path(root)
    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (root / "report.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        snapshots = load_optional(root / "studio.json", [])
        if import_path:
            incoming = read_import(
                import_path,
                through=through,
                period=period,
                selected_video=selected_video,
            )
            if not incoming:
                raise ValueError(
                    "Use uma tabela de métricas com ID de vídeo ou selecione o Short antes de importar a curva."
                )
            snapshots = merge_snapshots(snapshots, incoming)
            write_json(root / "studio.json", snapshots)
        catalog = read_catalog({row["video_id"] for row in snapshots})
        report = build_report(catalog, snapshots)
        write_json(root / "report.json", report)
        return report


def main():
    p = argparse.ArgumentParser(
        description="Cruza métricas do Studio com os vídeos 3D publicados."
    )
    p.add_argument(
        "--importar",
        type=Path,
        help="CSV, ZIP ou JSON com dados de métricas ou retenção.",
    )
    p.add_argument(
        "--video", help="ID do Short ao importar uma curva CSV sem ID de vídeo."
    )
    p.add_argument(
        "--ate", help="Último dia coberto pela exportação, no formato AAAA-MM-DD."
    )
    p.add_argument("--periodo", default="unspecified", choices=PERIODS)
    args = p.parse_args()
    result = refresh(
        args.importar, through=args.ate, period=args.periodo, selected_video=args.video
    )
    print(f"{len(result['videos'])} vídeos 3D. {STATE / 'report.json'}")


if __name__ == "__main__":
    main()

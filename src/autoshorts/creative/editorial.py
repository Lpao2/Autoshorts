"""Non-explicit monthly production planning; paid execution is always opt-in."""

import argparse
import csv
import hashlib
import json
import shlex
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from autoshorts.creative.durations import PROVIDER_DURATIONS
from autoshorts.creative.identities import check_slug
from autoshorts.creative.pipeline import CreativePipeline
from autoshorts.creative.remote.common import file_lock

DATA = Path(__file__).resolve().parents[3] / "data"
ZONE = ZoneInfo("America/Sao_Paulo")


def easter(year):
    a = year % 19
    b, c = divmod(year, 100)
    d, e = divmod(b, 4)
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    offset = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * offset) // 451
    month, day = divmod(h + offset - 7 * m + 114, 31)
    return date(year, month, day + 1)


def read_tsv(path, fields):
    with Path(path).open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream, delimiter="\t")
        if reader.fieldnames != fields:
            raise ValueError(f"Cabeçalho TSV inválido: {Path(path).name}")
        return list(reader)


def calendar(path):
    result = {}
    for row in read_tsv(
        path, ["dia", "imagens", "video_segundos", "ambientacao", "nota"]
    ):
        day, images = int(row["dia"]), int(row["imagens"])
        seconds = int(row["video_segundos"]) if row["video_segundos"] else None
        if day in result or not 1 <= day <= 31 or not 0 <= images <= 6:
            raise ValueError("Dia/imagens inválidos ou dia duplicado.")
        if seconds is not None and seconds not in PROVIDER_DURATIONS:
            raise ValueError("video_segundos fora da grade 10/15/20/30.")
        result[day] = {**row, "dia": day, "imagens": images, "video_segundos": seconds}
    if set(result) != set(range(1, 32)):
        raise ValueError("Calendário precisa conter os dias 1–31.")
    return result


def holidays(year, root=DATA):
    result = {}
    for row in read_tsv(root / "feriados.tsv", ["data", "nome", "tema_prompt"]):
        day = date.fromisoformat(f"{year}-{row['data']}")
        result.setdefault(day, []).append(row)
    for row in read_tsv(
        root / "feriados-moveis.tsv", ["evento", "regra", "nome", "tema_prompt"]
    ):
        if row["regra"] not in ("meeus", "pascoa-47"):
            raise ValueError("Regra móvel desconhecida.")
        day = easter(year) - timedelta(days=47 if row["regra"] == "pascoa-47" else 0)
        result.setdefault(day, []).append(row)
    return result


def plan_day(slug, day, root=DATA):
    check_slug(slug)
    row = calendar(root / "calendario.tsv")[day.day]
    events = holidays(day.year, root).get(day, [])
    images = min(6, row["imagens"] + 3 * len(events))
    videos = ([row["video_segundos"]] if row["video_segundos"] else []) + [10] * len(
        events
    )
    if not images and not videos:
        raise ValueError("Dia vazio: nenhuma produção a enfileirar.")
    prefix = ". ".join(e["tema_prompt"] for e in events)
    ambient = row["ambientacao"] or "A quiet home with natural window light"
    # These are neutral scene instructions only; identity remains the pipeline's job.
    scene = (prefix + ". " if prefix else "") + ambient
    scene += ". Non-explicit everyday lifestyle scene, fully clothed adults only."
    steps = {}
    for index in range(images):
        steps[f"image-{index + 1:02}"] = {
            "state": "PENDING",
            "kind": "image",
            "duration": None,
            "scene": f"{scene} Distinct candid composition number {index + 1}.",
        }
    for index, seconds in enumerate(videos):
        steps[f"video-{index + 1:02}"] = {
            "state": "PENDING",
            "kind": "video",
            "duration": f"{seconds}s",
            "scene": f"{scene} Gentle natural movement, take {index + 1}.",
        }
    reference = images + sum(videos) * 13
    payload = {
        "schema": 4,
        "slug": slug,
        "date": day.isoformat(),
        "status": "PLANNED",
        "images": images,
        "video_seconds": videos,
        "credits": reference,
        "video_base_image_credits": len(videos),
        "estimated_media_credits": reference + len(videos),
        "holidays": [e["nome"] for e in events],
        "steps": steps,
    }
    payload["id"] = hashlib.sha256(
        json.dumps(payload, sort_keys=True).encode()
    ).hexdigest()[:24]
    return payload


def enqueue(plan, root, when=None):
    root = Path(root)
    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    if when is not None and when.tzinfo is None:
        raise ValueError("Agendamento requer fuso horário.")
    folder = root / plan["slug"] / plan["date"]
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    with file_lock(root / ".editorial.lock"):
        path = folder / "manifest.json"
        if path.exists():
            old = json.loads(path.read_text())
            if old["id"] != plan["id"]:
                raise ValueError("Plano do dia mudou; revisar manifesto existente.")
            return path
        payload = {
            **plan,
            "status": "SCHEDULED" if when else "QUEUED",
            "scheduled_at": when.astimezone(UTC).isoformat() if when else None,
        }
        CreativePipeline.save(path, payload)
    return path


def run_day(path, execute, now=None):
    path = Path(path)
    now = now or datetime.now(UTC)
    # Same lock for enqueue, workers and different models: only one remote config user.
    root = path.parent.parent.parent
    with file_lock(root / ".editorial.lock"):
        state = json.loads(path.read_text())
        if state["status"] in ("DONE", "NEEDS_HUMAN"):
            return state
        at = state.get("scheduled_at")
        if at and datetime.fromisoformat(at) > now:
            return state
        if any(s["state"] in ("RUNNING", "UNCERTAIN") for s in state["steps"].values()):
            state["status"] = "NEEDS_HUMAN"
            CreativePipeline.save(path, state)
            return state
        for key, task in state["steps"].items():
            if task["state"] == "DONE":
                continue
            state["status"] = "RUNNING"
            task["state"] = "RUNNING"
            CreativePipeline.save(path, state)
            try:
                code, folder = execute(state, key, task)
            except Exception:
                code, folder = 1, None
            task["exit_code"] = code
            task["remote_folder"] = folder
            if code or not folder:
                task["state"] = "UNCERTAIN"
                state["status"] = "NEEDS_HUMAN"
                CreativePipeline.save(path, state)
                return state
            task["state"] = "DONE"
            CreativePipeline.save(path, state)
        state["status"] = "DONE"
        CreativePipeline.save(path, state)
        return state


def execute_remote(state, key, task):
    from autoshorts.creative.desktop_commands import SSH, run_video_job

    payload = json.dumps(
        {"slug": state["slug"], "day_id": state["id"], "task_id": key, "task": task}
    )
    # The neutral scene travels via stdin, never shell interpolation.
    import subprocess

    result = subprocess.run(
        SSH
        + [
            "cd /srv/projects/autoshorts && "
            "PYTHONPATH=/srv/autoshorts/run/editorial-code/src .venv/bin/python -m "
            "autoshorts.creative.editorial_job --prepare"
        ],
        input=payload,
        capture_output=True,
        text=True,
    )
    if result.returncode:
        return result.returncode, None
    remote = json.loads(result.stdout)
    command = shlex.join(
        [
            ".venv/bin/python",
            "-m",
            "autoshorts.creative.editorial_job",
            "--execute",
            remote["request"],
        ]
    )
    return run_video_job(
        "cd /srv/projects/autoshorts && "
        "PYTHONPATH=/srv/autoshorts/run/editorial-code/src " + command,
        "IMAGE_READY" if task["kind"] == "image" else "VIDEO_READY",
    )


def add_parser(commands, *, worker=False):
    p = commands.add_parser(
        "editorial", help="Calendário não explícito; separado do YouTube"
    )
    p.add_argument("--modelo", required=not worker)
    p.add_argument("--data", type=date.fromisoformat, default=datetime.now(ZONE).date())
    p.add_argument("--tabelas", type=Path, default=DATA)
    p.add_argument(
        "--fila", type=Path, default=Path.home() / ".config/autoshorts/editorial"
    )
    p.add_argument("--confirmar", action="store_true")
    p.add_argument("--at", type=datetime.fromisoformat)
    if worker:
        p.add_argument("--run", action="store_true")
    return p


def dispatch(args, *, worker=False):
    if worker and args.run:
        if not args.confirmar:
            raise ValueError("Execução paga requer --run --confirmar.")
        paths = sorted(args.fila.glob("*/????-??-??/manifest.json"))
        for path in paths:
            if args.modelo and path.parent.parent.name != args.modelo:
                continue
            result = run_day(path, execute_remote)
            print(result["slug"], result["date"], result["status"])
            if result["status"] == "NEEDS_HUMAN":
                return 1
        return 0
    if not args.modelo:
        raise ValueError("Informe --modelo para planejar.")
    plan = plan_day(args.modelo, args.data, args.tabelas)
    print(
        json.dumps(
            {k: v for k, v in plan.items() if k != "steps"},
            ensure_ascii=False,
            indent=2,
        )
    )
    print(
        f"Custo de referência: {plan['credits']} créditos; "
        f"com imagens-base de vídeo: {plan['estimated_media_credits']} créditos "
        "(texto/cotação real podem variar)."
    )
    if args.confirmar:
        print("Manifesto:", enqueue(plan, args.fila, args.at))
    else:
        print("Somente plano; nada enfileirado. Use --confirmar para enfileirar.")
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    commands = p.add_subparsers(dest="command", required=True)
    add_parser(commands, worker=True)
    args = p.parse_args(argv)
    try:
        return dispatch(args, worker=True)
    except (ValueError, OSError) as exc:
        p.error(str(exc))


if __name__ == "__main__":
    raise SystemExit(main())

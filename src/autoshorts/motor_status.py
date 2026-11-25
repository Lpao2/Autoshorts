"""Read-only local producer status, independent of SSH and model providers."""

from __future__ import annotations

import hashlib
import json
import subprocess
from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path

STAGES = {
    "authoring_validation": "Conferindo roteiro e contrato da cena",
    "syntax": "Conferindo código da cena",
    "visual_review": "Revisando cenário, câmera e posicionamento",
    "tts": "Preparando o motor de voz local",
    "narration": "Gerando narração local",
    "speech_qa": "Validando a fala",
    "fidelity": "Conferindo fidelidade da narração",
    "visual_review_final": "Revisando as cenas com os tempos da voz",
    "render": "Renderizando o vídeo",
    "music_mix": "Mixando o áudio",
    "mixed_speech_qa": "Conferindo a fala no áudio final",
    "video_qa": "Validando o MP4 final",
    "package": "Preparando vídeo, capa e manifesto",
    "delivery": "Entregando ao AutoShorts",
}
OUTCOMES = {
    "FAILED": "Falhou",
    "NEEDS_RECONCILIATION": "Precisa de reconciliação",
    "WAITING_CODEX_LIMIT": "Bloqueada pelo limite do Codex",
    "READY_FOR_REVIEW": "Concluída · em revisão",
    "SCHEDULED": "Concluída · agendada",
    "PUBLISHED": "Concluída · publicada",
}

MILESTONES = (
    ("Tema", ()),
    ("Roteiro", ("authoring", "syntax")),
    ("Cena 3D", ("visual_review",)),
    ("Narração", ("tts", "narration", "speech_qa", "fidelity", "visual_review_final")),
    ("Render", ("render",)),
    ("Áudio", ("music_mix", "mixed_speech_qa")),
    ("Validação", ("video_qa",)),
    ("Entrega", ("package",)),
)


def progress(row, automation):
    """Real checkpoints, not an estimated percentage of rendering time."""
    if not row:
        return dict(current=None, completed=[], failed=False)
    stage = automation.get("stage") or row.get("failure_stage")
    stage_index = {name: i for i, (_, names) in enumerate(MILESTONES) for name in names}
    stage_index.update(authoring_validation=1, delivery=7)
    success = row.get("state") in {
        "SCHEDULED",
        "READY_FOR_REVIEW",
        "PUBLISHED",
    } or automation.get("status") in {"SCHEDULED", "READY_FOR_REVIEW", "PUBLISHED"}
    if success:
        return dict(current=7, completed=list(range(8)), failed=False)
    current = stage_index.get(stage, 0 if row.get("state") == "PLANNING" else 1)
    done = set(automation.get("completed", []))
    completed = [
        i
        for i, (_, steps) in enumerate(MILESTONES)
        if steps and all(s in done for s in steps) and i != 7
    ]
    if row.get("state") != "PLANNING" and row.get("plan", {}).get("topic"):
        completed.insert(0, 0)
    failed = (
        row.get("state") in {"FAILED", "WAITING_CODEX_LIMIT", "NEEDS_RECONCILIATION"}
        or automation.get("status") == "FAILED"
    )
    return dict(current=current, completed=completed, failed=failed)


def read(path):
    try:
        value = json.loads(path.read_text())
        return value if isinstance(value, dict) else {}
    except (OSError, ValueError):
        return {}


def services():
    try:
        result = subprocess.run(
            [
                "systemctl",
                "--user",
                "show",
                "autoshorts-original-3d.service",
                "autoshorts-original-3d.timer",
                "--property=Id,ActiveState,SubState,MainPID,UnitFileState",
            ],
            capture_output=True,
            text=True,
            timeout=3,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return {}
    groups = {}
    for block in result.stdout.strip().split("\n\n"):
        fields = dict(line.split("=", 1) for line in block.splitlines() if "=" in line)
        if fields.get("Id"):
            groups[fields["Id"]] = fields
    return groups


@lru_cache(maxsize=64)
def checksum(path, modified_ns, size):
    # Stat values are cache keys: unchanged MP4s are hashed only once per app session.
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def episode_path(machine, row):
    topic = row.get("plan", {}).get("topic")
    if not topic or not row.get("channel_id") or not row.get("revision"):
        return None
    key = hashlib.sha256(
        json.dumps(
            [row["channel_id"], topic, row["revision"]], ensure_ascii=False
        ).encode()
    ).hexdigest()[:24]
    return machine / "videos" / ("original-" + key)


def failure_reason(row, episode):
    stage = row.get("failure_stage") or ""
    if episode:
        qa = read(episode / "testes/qa-fidelity.json")
        if stage in {"speech_qa", "fidelity"} and qa.get("passed") is True:
            return "A fala já passou na revalidação local; retomada pendente."
        dense = read(episode / "testes/visual-dense.json")
        issues = [i for f in dense.get("failures", []) for i in f.get("issues", [])]
        support = max(
            (i for i in issues if i.get("kind") == "spatial_support"),
            key=lambda i: abs(i.get("gap_m") or 0),
            default=None,
        )
        if support:
            gap = support.get("gap_m")
            if isinstance(gap, (float, int)):
                direction = "afundado no apoio" if gap < 0 else "acima do apoio"
                return (
                    f"Posicionamento: {support.get('id', 'objeto')} {direction} "
                    f"({abs(gap) * 100:.1f} cm)."
                )
        video = read(episode / "testes/qa-video.json")
        if stage == "video_qa":
            labels = {
                "visual_review_current": "revisão visual desatualizada",
                "dense_visual_layout": "revisão espacial reprovada",
                "speech_fidelity": "divergência de fala",
            }
            failed = [
                labels.get(k, k)
                for k, v in video.get("checks", {}).items()
                if v is False
            ]
            if failed:
                return "Validação final: " + ", ".join(failed[:3]) + "."
    detail = str(row.get("detail") or "")
    if "repairs" in detail.lower():
        return STAGES.get(stage, "Revisão") + ": tentativas de correção esgotadas."
    if row.get("state") == "NEEDS_RECONCILIATION":
        return "A execução anterior ficou sem confirmação; aguarda conferência segura."
    if "limit" in detail.lower() or row.get("state") == "WAITING_CODEX_LIMIT":
        return "Limite de uso do Codex atingido."
    return STAGES.get(stage, "Produção") + ": falha registrada; detalhes no episódio."


def snapshot(state_root=None, machine=None, service_state=None):
    state_root = state_root or Path.home() / ".local/state/autoshorts/original-cycle"
    machine = machine or Path.home() / "Desktop/maquina-preguica-3d"
    state = services() if service_state is None else service_state
    service = state.get("autoshorts-original-3d.service", {})
    timer = state.get("autoshorts-original-3d.timer", {})
    running = (
        service.get("ActiveState") in {"active", "activating"}
        and service.get("MainPID", "0") != "0"
    )
    circuit = read(state_root / "circuit-open.json")
    blocked = (state_root / "circuit-open.json").exists()
    catalog = read(state_root / "catalog.json")
    names = {
        c["channel_id"]: c.get("name", c["channel_id"])
        for t in catalog.get("themes", [])
        for c in t.get("channels", [])
        if c.get("channel_id")
    }
    folders = sorted(p for p in state_root.glob("????-??-??") if p.is_dir())[-7:]
    rows = []
    for folder in folders:
        for path in folder.glob("*.json"):
            row = read(path)
            for _ in range(4):
                if not row.get("channel_id"):
                    break
                rows.append(row)
                row = row.get("previous_attempt") or {}

    def summarize(row):
        episode = episode_path(machine, row)
        automation = read(episode / "testes/automation.json") if episode else {}
        return dict(
            channel=names.get(row["channel_id"], row.get("slug", row["channel_id"])),
            topic=str(row.get("plan", {}).get("topic") or "Tema em seleção")[:230],
            stage=STAGES.get(automation.get("stage"), "Gerando roteiro e cena")
            if row.get("state") == "PRODUCING"
            else "Selecionando tema",
            started_at=row.get("started_at"),
            finished_at=row.get("finished_at"),
            outcome=OUTCOMES.get(row.get("state"), row.get("state", "—")),
            reason=failure_reason(row, episode)
            if row.get("state")
            in {"FAILED", "NEEDS_RECONCILIATION", "WAITING_CODEX_LIMIT"}
            else None,
        )

    current_rows = [
        r
        for r in rows
        if r.get("state") in {"PRODUCING", "PLANNING"} and not r.get("finished_at")
    ]
    current_row = max(current_rows, key=lambda r: r.get("started_at", 0), default=None)
    finished = [r for r in rows if r.get("state") in OUTCOMES]
    last_row = max(
        finished,
        key=lambda r: r.get("finished_at") or r.get("started_at") or 0,
        default=None,
    )
    failures = [
        r
        for r in finished
        if r.get("state") in {"FAILED", "NEEDS_RECONCILIATION", "WAITING_CODEX_LIMIT"}
    ]
    failed_row = max(
        failures,
        key=lambda r: r.get("finished_at") or r.get("started_at") or 0,
        default=None,
    )
    recent, seen = [], set()
    for row in sorted(finished, key=lambda r: r.get("finished_at") or 0, reverse=True):
        if row.get("state") not in {"SCHEDULED", "READY_FOR_REVIEW", "PUBLISHED"}:
            continue
        episode = episode_path(machine, row)
        if not episode or episode.name in seen:
            continue
        seen.add(episode.name)
        qa, automation = (
            read(episode / "testes/qa-video.json"),
            read(episode / "testes/automation.json"),
        )
        receipt = automation.get("receipt") or {}
        if (
            qa.get("passed") is not True
            or automation.get("human_review", {}).get("status") == "REJECTED"
            or receipt.get("human_review_status") == "REJECTED"
        ):
            continue
        video = episode / "video.mp4"
        try:
            info = video.stat()
            if checksum(str(video), info.st_mtime_ns, info.st_size) != qa.get("sha256"):
                continue
        except OSError:
            continue
        metadata = read(episode / "metadata.json")
        recent.append(
            dict(
                channel=names.get(row["channel_id"], row.get("slug", "—")),
                title=metadata.get("title")
                or row.get("plan", {}).get("topic", episode.name),
                duration=qa.get("duration"),
                video=str(video),
                state=OUTCOMES.get(row["state"], row["state"]),
            )
        )
        if len(recent) == 3:
            break
    status = (
        "blocked"
        if blocked
        else "running"
        if running
        else "waiting"
        if timer.get("ActiveState") == "active"
        else "paused"
        if service
        else "unknown"
    )
    progress_row = current_row or last_row
    progress_episode = episode_path(machine, progress_row) if progress_row else None
    progress_state = (
        read(progress_episode / "testes/automation.json") if progress_episode else {}
    )
    return dict(
        status=status,
        timer_enabled=timer.get("UnitFileState") == "enabled",
        circuit_reason="Limite de uso do Codex"
        if "limit" in str(circuit.get("reason", "")).lower()
        else "Proteção contra falhas"
        if blocked
        else None,
        current=summarize(current_row) if current_row else None,
        last_attempt=summarize(last_row) if last_row else None,
        last_failure=summarize(failed_row) if failed_row else None,
        recent=recent,
        progress=progress(progress_row, progress_state),
        updated_at=datetime.now(UTC).isoformat(),
    )

"""Resume the queue after transient OpenRouter failures without replaying uncertain streams."""
import json
import shutil
import subprocess
import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from autoshorts.ai_openrouter import UPSTREAM_LIMIT
from autoshorts.library_archive import write_json


COOLDOWN_SECONDS = 1800
UPSTREAM_COOLDOWN_SECONDS = 300
RETRY_DELAYS_SECONDS = (UPSTREAM_COOLDOWN_SECONDS, 1800, 7200)
MAX_RECOVERIES_PER_JOB = len(RETRY_DELAYS_SECONDS)
# The free shared pool (every free route busy at once) refuses often and frees up within
# minutes. Such a refusal comes before any stream, so nothing is uncertain and no answer is
# lost: those jobs keep trying through the day on a gentle schedule (then every 30 min).
# Other refusals keep the three-step schedule, and the daily quota still pauses everything.
UPSTREAM_RETRY_DELAYS_SECONDS = (300, 600, 900, 1200, 1800)
UPSTREAM_MAX_RECOVERIES = 16
# A circuit that is not a transient OpenRouter refusal used to pause production until someone archived it,
# and whole nights were lost. After these waits one channel is tried (half-open): a success resumes
# production, a failure reopens the circuit at once and the next wait is longer. After the last, it stays.
HALF_OPEN_SECONDS = (7200, 14400, 28800)


def release_interrupted_free_calls(folder, prior, slug, now=None):
    """A run cut off mid-call (the machine restarted) leaves a started checkpoint without an answer and the
    journal in NEEDS_RECONCILIATION with no detail, and nothing ever retried it. For a free model nothing was
    charged, so the call may be made again: each uncertain checkpoint is kept under a new name (never deleted)
    and the job goes back to the queue. Any call to a paid model keeps the job as it is, for inspection."""
    if prior.get("state") != "NEEDS_RECONCILIATION" or any(prior.get(k) for k in ("detail", "error", "plan")):
        return False
    ai = Path(folder) / (slug + ("-18h" if prior.get("evening_retry") else "") + "-library-ai")
    if not ai.is_dir():
        return False
    uncertain = []
    for started in sorted(ai.glob("*-started.json")):
        role = started.name[:-len("-started.json")]
        if (ai / (role + "-response.json")).exists() or (ai / (role + "-error.json")).exists():
            continue
        if not str(json.loads(started.read_text()).get("model", "")).endswith(":free"):
            return False
        uncertain.append(started)
    if not uncertain:
        return False
    stamp = int(time.time() if now is None else now)
    for started in uncertain:
        started.rename(started.with_name(started.name[:-len(".json")] + f".interrompida-{stamp}.json"))
    prior.update(state="BACKLOG", local_blocker_resolved="free_call_interrupted",
                 interrupted_calls=[s.name[:-len("-started.json")] for s in uncertain])
    return True


def terminal_detail(detail):
    return detail.strip().rsplit("\n", 1)[-1] if isinstance(detail, str) else ""


def rejected_before_stream(detail):
    last = terminal_detail(detail).removeprefix("autoshorts.ai_openrouter.RateLimited: ")
    return last == "OpenRouter HTTP 429" or last.startswith(("OpenRouter HTTP 429 ", "OpenRouter HTTP 429;"))


def upstream_refusal(detail):
    last = terminal_detail(detail).removeprefix("autoshorts.ai_openrouter.RateLimited: ")
    return last.partition(";")[0] == f"OpenRouter HTTP 429 {UPSTREAM_LIMIT}"


def recovery_delay(detail):
    return UPSTREAM_COOLDOWN_SECONDS if upstream_refusal(detail) else COOLDOWN_SECONDS


def max_recoveries(detail):
    return UPSTREAM_MAX_RECOVERIES if upstream_refusal(detail) else MAX_RECOVERIES_PER_JOB


def retry_delay(detail, attempts):
    if upstream_refusal(detail):
        return UPSTREAM_RETRY_DELAYS_SECONDS[min(attempts, len(UPSTREAM_RETRY_DELAYS_SECONDS) - 1)]
    return max(recovery_delay(detail), RETRY_DELAYS_SECONDS[attempts])


def transient_openrouter_circuit(circuit):
    detail = circuit.get("last", {}).get("detail", "")
    if rejected_before_stream(detail):
        return True
    if circuit.get("reason") != "Three consecutive failures":
        return False
    last = terminal_detail(detail)
    return (
        last.startswith("autoshorts.ai_openrouter.StreamIncomplete: OpenRouter stream incompleto:")
        or last == "RuntimeError: Stream incompleto ou finalização diferente de stop; sem retry."
    )


def rejected_roles(ai):
    """Only release work whose unfinished requests were explicitly refused."""
    roles = []
    for marker in ai.glob('*-started.json'):
        role = marker.name.removesuffix('-started.json')
        if (ai / (role + '-response.json')).exists():
            continue
        failure = ai / (role + '-error.json')
        if not failure.is_file() or not rejected_before_stream(json.loads(failure.read_text()).get("error")):
            return []
        roles.append(role)
    return roles


def half_open(root, state, now):
    """Resume for one trial channel once the circuit has waited long enough; quota and Codex limits wait."""
    if state.get("reason") != "Three consecutive failures":
        return False
    trials = int(state.get("half_open_trials", 0))
    if trials >= len(HALF_OPEN_SECONDS) or now - float(state.get("at", now)) < HALF_OPEN_SECONDS[trials]:
        return False
    archive = root / 'archives' / ('half-open-' + str(time.time_ns()))
    archive.mkdir(parents=True)
    shutil.move(str(root / 'circuit-open.json'), archive / 'circuit-open.json')
    write_json(root / 'circuit-trial.json', {"at": now, "trials": trials + 1, "reason": state.get("reason")})
    print(f"Production paused for {int(now - float(state.get('at', now))) // 60} min; trying one channel.", flush=True)
    return True


def recover(root, *, manual=False):
    circuit = root / 'circuit-open.json'
    state = json.loads(circuit.read_text()) if circuit.is_file() else None
    now = time.time()
    if state is not None:
        if not transient_openrouter_circuit(state):
            return False if manual else half_open(root, state, now)
        if not manual and now - state.get('at', now) < recovery_delay(state['last']['detail']):
            return False
    today = datetime.now(ZoneInfo('America/Sao_Paulo')).date().isoformat()
    ledger_path = root / 'rate-recoveries.json'
    ledger = json.loads(ledger_path.read_text()) if ledger_path.exists() else {}
    count = ledger.get(today, 0)
    rejections = []
    day = root / today
    for journal in day.glob('*.json'):
        prior = json.loads(journal.read_text())
        if prior.get('state') != 'NEEDS_RECONCILIATION' or not rejected_before_stream(prior.get('detail')):
            continue
        attempts = prior.get('rate_limit_recoveries', 0)
        if not manual and attempts >= max_recoveries(prior.get('detail')):
            continue
        slug = prior.get('slug')
        if not slug or slug != journal.stem:
            continue
        failed_at = prior.get("finished_at", journal.stat().st_mtime)
        if not manual:
            delay = retry_delay(prior["detail"], attempts)
            if now - failed_at < delay:
                continue
        ai = day / (slug + '-library-ai')
        roles = rejected_roles(ai)
        if roles:
            rejections.append((journal, prior, ai, roles, attempts))
    if state is None and not rejections:
        return True
    from autoshorts.library_production import remote
    try:
        quota = remote("import json\nfrom autoshorts.ai_openrouter import get\nd=get('/key')\nprint(json.dumps(d.get('free_model_daily_requests',{})))", timeout=30)
    except (RuntimeError, OSError, subprocess.TimeoutExpired):
        return state is None
    if quota.get('remaining', 0) < 3:
        return state is None
    archive = root / 'archives' / ('rate-recovery-' + str(time.time_ns()))
    archive.mkdir(parents=True)
    for journal, prior, ai, roles, attempts in rejections:
        destination = archive / prior["slug"]
        destination.mkdir()
        for role in roles:
            for suffix in ('-error.json', '-started.json', '-request.json'):
                source = ai / (role + suffix)
                if source.exists():
                    shutil.move(str(source), destination / source.name)
        shutil.copy2(journal, destination / journal.name)
        prior.update(state='BACKLOG', rate_limit_recovery=True, rate_limit_recoveries=attempts + 1)
        write_json(journal, prior)
    if state is not None:
        shutil.move(str(circuit), archive / circuit.name)
    ledger[today] = count + 1
    write_json(ledger_path, ledger)
    write_json(archive / 'quota.json', quota)
    if rejections:
        print(f"Queued {len(rejections)} AutoShorts production retries after OpenRouter refusals.", flush=True)
    return True

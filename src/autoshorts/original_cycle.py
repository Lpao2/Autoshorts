"""Sequential daily originals: reuse Gemini planning and the validated creator.

Runs on principal; topic planning stays on servidor with its existing credentials.
Delivery stops at review. A failed/uncertain attempt never starts a billed retry.
"""

from __future__ import annotations

import argparse
import fcntl
import hashlib
import json
import os
import shlex
import signal
import subprocess
import sys
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from autoshorts.library_runtime_policy import auto_schedule_deadline, auto_schedule_enabled
from autoshorts.remote_worker import atomic

ROOT = Path.home() / ".local/state/autoshorts/original-cycle"
REMOTE_DB = "/srv/autoshorts/data/autoshorts.db"


def review_backlog(db, channel_id):
    """Count 3D deliveries by pipeline+channel+checksum, never inherited cuts."""
    rows = db.execute(
        "SELECT id,video_path,video_checksum FROM publications "
        "WHERE publishing_channel_id=? "
        "AND status IN ('READY_FOR_REVIEW','APPROVED_FOR_PUBLISH',"
        "'SCHEDULED','PUBLISHING')",
        (channel_id,),
    ).fetchall()
    superseded = set()
    if db.execute(
        "SELECT 1 FROM sqlite_master WHERE name='production_supersessions'"
    ).fetchone():
        superseded = {
            r[0]
            for r in db.execute(
                "SELECT old_publication_id FROM production_supersessions "
                "WHERE channel_id=?",
                (channel_id,),
            )
        }
    linked = set()
    if db.execute(
        "SELECT 1 FROM sqlite_master WHERE name='production_jobs'"
    ).fetchone():
        linked = {
            r[0]
            for r in db.execute(
                "SELECT publication_id FROM production_jobs WHERE channel_id=? "
                "AND pipeline='maquina-preguica-3d' AND publication_id IS NOT NULL",
                (channel_id,),
            )
        }
    count = 0
    for row in rows:
        if row[0] in superseded:
            continue
        if row[0] in linked:
            count += 1
            continue
        try:
            manifest = json.loads((Path(row[1]).parent / "manifest.json").read_text())
        except FileNotFoundError:
            continue  # Ordinary cuts have no production manifest.
        except (OSError, ValueError) as error:
            raise ValueError(
                "Uncertain production manifest; reconcile before generating"
            ) from error
        if manifest.get("pipeline") != "maquina-preguica-3d":
            continue
        if (
            manifest.get("channel_id") != channel_id
            or manifest.get("checksums", {}).get("video") != row[2]
        ):
            raise ValueError("3D backlog identity/checksum mismatch")
        count += 1
    return count


def repair_revision():
    from autoshorts.visual_repair import ASSET

    sources = [
        ASSET,
        ASSET.parent.parent / "visual_repair.py",
        ASSET.parent.parent / "scene_codex_repair.py",
        ASSET.parent.parent / "creative_episode.py",
        ASSET.parent.parent / "narrative_policy.py",
        ASSET.parent.parent / "closing_policy.py",
        ASSET.parent.parent / "educational_policy.py",
        ASSET.parent.parent / "asset_dimensions.py",
        ASSET.parent.parent / "speech_validation.py",
        ASSET.parent.parent / "speech_confirmation.py",
        ASSET.parent.parent / "creative_speech.py",
        ASSET.parent.parent / "speech_candidate.py",
        ASSET.parent.parent / "camera_editing.py",
        ASSET.parent.parent / "timeline_contract.py",
        ASSET.parent.parent / "creative_video.py",
        ASSET.parent.parent / "rewind_policy.py",
        ASSET.parent.parent / "rewind_media.py",
        ASSET.parent.parent / "audio_remix.py",
        ASSET.parent.parent / "assembly_policy.py",
        ASSET.with_name("actor-direction.js"),
        ASSET.with_name("camera-continuity.js"),
        ASSET.with_name("visual-audit.js"),
        ASSET.with_name("scene-environment.js"),
        ASSET.with_name("visual-direction.js"),
        ASSET.with_name("physical-dimensions.js"),
        ASSET.with_name("annotation-readability.js"),
        ASSET.with_name("rewind-director.js"),
        ASSET.with_name("assembly-director.js"),
        ASSET.with_name("subject-visibility.js"),
    ]
    return hashlib.sha256(b"".join(p.read_bytes() for p in sources)).hexdigest()


def resumable_visual(prior, profile, machine=None):
    """Resume known local gates after authoring; never replay uncertain authoring."""
    if prior.get("state") != "FAILED" or not prior.get("plan", {}).get("topic"):
        return False
    revision = repair_revision()
    if revision in prior.get("local_repairs", []):
        return False
    machine = machine or Path.home() / "Desktop/maquina-preguica-3d"
    key = hashlib.sha256(
        json.dumps(
            [profile.channel_id, prior["plan"]["topic"], prior["revision"]],
            ensure_ascii=False,
        ).encode()
    ).hexdigest()[:24]
    root = machine / "videos" / ("original-" + key)
    try:
        state = json.loads((root / "testes/automation.json").read_text())
    except (OSError, ValueError):
        return False
    identity_matches = (
        state.get("status") == "FAILED"
        and not state.get("receipt")
        and state.get("channel_id") == profile.channel_id
        and state.get("youtube_channel_id") == profile.youtube_id
        and state.get("topic") == prior["plan"]["topic"]
        and state.get("model") == prior["model"]
        and state.get("reasoning_effort") == prior["effort"]
    )
    if identity_matches and "authoring" not in state.get("completed", []):
        from autoshorts.codex_script_provider import usage_limit_message

        events = root / "testes/codex-events.jsonl"
        if events.is_file() and usage_limit_message(events):
            return True  # Explicit rejected turn, never an uncertain completed call.
    if identity_matches and (
        state.get("stage") == "authoring_validation"
        or (
            state.get("stage") is None
            and str(state.get("detail", "")).startswith("Scene missing from")
        )
    ):
        from autoshorts.creative_episode import completed_authoring, validate
        from autoshorts.narrative_policy import validate_story

        saved = completed_authoring(root, prior["model"], prior["effort"])
        if not saved:
            return False
        try:
            validate_story(validate(saved[0]), required=True)
        except (ValueError, KeyError, TypeError):
            return False
        return True
    if state.get("stage") == "narration":
        from autoshorts.creative_episode import local_tts_busy

        log = root / "testes/narration.log"
        if not log.is_file() or not local_tts_busy(log.read_text(errors="replace")):
            return False
    return (
        state.get("status") == "FAILED"
        and not state.get("receipt")
        and state.get("stage")
        in {
            "syntax",
            "narration",
            "visual_review",
            "visual_review_final",
            "speech_qa",
            "fidelity",
            "mixed_speech_qa",
            "video_qa",
        }
        and "authoring" in state.get("completed", [])
        and (state.get("stage") == "syntax" or "syntax" in state.get("completed", []))
        and state.get("channel_id") == profile.channel_id
        and state.get("youtube_channel_id") == profile.youtube_id
        and state.get("topic") == prior["plan"]["topic"]
        and state.get("model") == prior["model"]
        and state.get("reasoning_effort") == prior["effort"]
        and (root / "testes/model-response.json").is_file()
    )


def delivered_state(prior, profile):
    if prior.get("state") == "DELETED_BY_USER":
        return "DELETED_BY_USER"
    if not prior.get("plan", {}).get("topic"):
        return None
    key = hashlib.sha256(
        json.dumps(
            [profile.channel_id, prior["plan"]["topic"], prior["revision"]],
            ensure_ascii=False,
        ).encode()
    ).hexdigest()[:24]
    path = (
        Path.home()
        / "Desktop/maquina-preguica-3d/videos"
        / ("original-" + key)
        / "testes/automation.json"
    )
    if not path.exists():
        return None
    data = json.loads(path.read_text())
    receipt = data.get("receipt", {})
    if (
        receipt.get("channel_id") != profile.channel_id
        or receipt.get("youtube_channel_id") != profile.youtube_id
    ):
        return None
    if receipt.get("human_review_status") == "REJECTED":
        return "REJECTED_BY_HUMAN"
    if receipt.get("remote_video_id"):
        return "PUBLISHED"
    return "SCHEDULED" if receipt.get("schedule_requested") else "READY_FOR_REVIEW"


def topic(slug, request_id, database, visual_capabilities=""):
    from autoshorts.local_editorial import LocalEditorial
    from autoshorts.local_editorial import database as connect

    service = LocalEditorial()
    service.db_path = Path(database)
    profile = service.library.get(slug)
    with connect(service.db_path) as db:
        count = review_backlog(db, profile.channel_id)
        previous = db.execute(
            "SELECT context_json FROM editorial_topic_plans WHERE plan_id=?",
            (request_id,),
        ).fetchone()
        if previous:
            visual_capabilities = json.loads(previous[0]).get("preferences", "")
    if count:
        return {"state": "BACKLOG", "count": count}
    row = service.generate(slug, preferences=visual_capabilities, request_id=request_id)
    if row["state"] != "AWAITING_LOCAL_REVIEW":
        raise ValueError("Topic requires reconciliation: " + row["state"])
    result = json.loads(row["result_json"])
    if not result["feasible"]:
        raise ValueError("Planner did not propose a feasible topic")
    if not 5 <= len(result["topic"]) <= 300:
        raise ValueError("Topic exceeds creator limits")
    return {"state": "READY", "topic": result["topic"], "plan_id": request_id}


def visual_capabilities(slug):
    """Bounded inventory from verified local packages, before topic selection."""
    from autoshorts.channel_library import ChannelLibrary
    from autoshorts.shared_visual_assets import available

    profile = ChannelLibrary().get(slug)
    machine = Path.home() / "Desktop/maquina-preguica-3d"
    packages = []
    for row in available(machine):
        if row.get("channel_id") != profile.channel_id:
            continue
        excerpts = []
        for name in row.get("manuals", [])[:1]:
            text = Path(name).read_text()
            # Include scope/limits, not only installation boilerplate.
            lines = text.splitlines()
            relevant = [
                line
                for line in lines
                if any(
                    key in line.lower()
                    for key in (
                        "objetivo",
                        "escopo",
                        "grãos",
                        "graos",
                        "não ",
                        "limita",
                        "mecanismo",
                        "simula",
                    )
                )
            ]
            excerpts.append((text[:450] + "\n" + "\n".join(relevant))[:850])
        packages.append(
            dict(
                id=row["assignment_id"],
                name=row.get("package_name"),
                namespace=row["namespace"],
                scope="\n".join(excerpts),
            )
        )
    if not packages:
        raise ValueError("No verified visual packages for topic planning")
    return json.dumps(
        {
            "visual_capabilities": packages,
            "constraint": (
                "Planejar apenas mecanismos documentados. Colheitadeira de grãos "
                "não é colhedora de cana. Não depender de peças ausentes; "
                "escolher outro recorte viável antes do roteiro."
            ),
        },
        ensure_ascii=False,
    )[:6000]


def lookup_remote_topic(request_id, channel_id=None):
    """Reconcile a timed-out planner by reading its existing record, never generate."""
    remote = """import sqlite3,json,sys
c=sqlite3.connect('file:/srv/autoshorts/data/autoshorts.db?mode=ro',uri=True)
sql='SELECT state,result_json,channel_id FROM editorial_topic_plans WHERE plan_id=?'
r=c.execute(sql,(sys.stdin.read(),)).fetchone()
data={'state':r[0],'result':json.loads(r[1]) if r[1] else None,
      'channel_id':r[2]} if r else None
print(json.dumps(data))
"""
    result = subprocess.run(
        [
            "ssh",
            "-o",
            "BatchMode=yes",
            "-o",
            "ConnectTimeout=8",
            "servidor",
            "/srv/projects/autoshorts/.venv/bin/python -c " + shlex.quote(remote),
        ],
        input=request_id,
        text=True,
        capture_output=True,
        timeout=20,
        check=True,
    )
    data = json.loads(result.stdout)
    if (
        not data
        or data["state"] != "AWAITING_LOCAL_REVIEW"
        or (channel_id and data.get("channel_id") != channel_id)
    ):
        return None
    value = data.get("result") or {}
    if (
        value.get("feasible") is not True
        or not isinstance(value.get("topic"), str)
        or not 5 <= len(value["topic"]) <= 300
    ):
        return None
    return dict(state="READY", topic=value["topic"], plan_id=request_id)


def remote_topic(slug, request_id):
    argv = [
        "/srv/projects/autoshorts/.venv/bin/python",
        "-m",
        "autoshorts.original_cycle",
        "topic",
        "--canal",
        slug,
        "--id",
        request_id,
        "--database",
        REMOTE_DB,
        "--visual-capabilities",
        visual_capabilities(slug),
    ]
    # Only existing server-side credentials are sourced. No key crosses SSH.
    command = (
        "set -a; . /srv/autoshorts/run/secrets.env; set +a; "
        "cd /srv/projects/autoshorts && " + shlex.join(argv)
    )
    result = subprocess.run(
        ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "servidor", command],
        text=True,
        capture_output=True,
        timeout=210,
    )
    if result.returncode:
        raise RuntimeError(
            "Remote topic planning failed: "
            + (
                result.stderr[-1000:].strip()
                or f"exit={result.returncode}; reconcile cached plan {request_id}"
            )
        )
    return json.loads(result.stdout)


def create(profile, planned, revision, log, model, effort):
    command = [
        sys.executable,
        "-m",
        "autoshorts.main",
        "criar",
        "--require-current-visuals",
        "--canal",
        profile.channel_id,
        "--tema",
        planned["topic"],
        "--model",
        model,
        "--reasoning-effort",
        effort,
        "--codex-timeout",
        "1800",
        "--revision",
        revision,
        "--agendar"
        if auto_schedule_enabled()
        else "--deliver",
    ]
    with log.open("ab") as output:
        child = subprocess.Popen(
            command, stdout=output, stderr=subprocess.STDOUT, start_new_session=True
        )
        try:
            return child.wait(timeout=10800)
        except BaseException:
            os.killpg(child.pid, signal.SIGTERM)
            try:
                child.wait(timeout=20)
            except subprocess.TimeoutExpired:
                os.killpg(child.pid, signal.SIGKILL)
                child.wait()
            raise


def cached_visual_issues(profile, prior, machine=None):
    if not prior.get("plan", {}).get("topic"):
        return None
    key = hashlib.sha256(
        json.dumps(
            [profile.channel_id, prior["plan"]["topic"], prior["revision"]],
            ensure_ascii=False,
        ).encode()
    ).hexdigest()[:24]
    machine = machine or Path.home() / "Desktop/maquina-preguica-3d"
    episode = machine / "videos" / ("original-" + key)
    state_path = episode / "testes/automation.json"
    if not state_path.exists():
        return None
    try:
        state = json.loads(state_path.read_text())
    except (OSError, ValueError):
        return ["invalid_cached_state"]
    if state.get("receipt") or "authoring" not in state.get("completed", []):
        return None
    if state.get("backend") == "library":
        # Native library scenes use their own measured reviewer, not legacy assembly.
        return None
    from autoshorts.visual_standard import issues

    return issues(episode, require_assembly=True)


def recover_local_blocker(prior, profile):
    """Only release proven local blockers; never replay uncertain model calls."""
    if (
        prior.get("state") == "NEEDS_RECONCILIATION"
        and prior.get("detail") == "No verified visual packages for topic planning"
        and not prior.get("plan")
    ):
        try:
            visual_capabilities(profile.slug)
        except (OSError, ValueError, KeyError):
            return False
        prior.update(
            state="BACKLOG", local_blocker_resolved="visual_inventory_restored"
        )
        return True
    if prior.get("state") == "NEEDS_VISUAL_UPGRADE":
        if cached_visual_issues(profile, prior) != []:
            return False
        candidate = dict(prior, state="FAILED")
        if resumable_visual(candidate, profile):
            prior.update(
                state="FAILED", local_blocker_resolved="pinned_assets_restored"
            )
            return True
    return False


def ordered_profiles(profiles, folder):
    """Finish current cached scenes first; don't spend the session on old visuals."""

    def priority(profile):
        path = folder / (profile.slug + ".json")
        if not path.exists():
            return 1
        try:
            prior = json.loads(path.read_text())
        except (OSError, ValueError):
            return 1
        problems = cached_visual_issues(profile, prior)
        return 0 if problems == [] else 2 if problems else 1

    return sorted(profiles, key=priority)


def production_day(advance_to=None, *, today=None):
    """Advance one round without duplicating it when its calendar day arrives."""
    today = today or datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    if not advance_to:
        return today.isoformat()
    requested = date.fromisoformat(advance_to)
    if requested > today + timedelta(days=1):
        raise ValueError("Production may only advance to tomorrow")
    return max(today, requested).isoformat()


def run_once(
    root=ROOT,
    *,
    model="gpt-6.1-sol",
    effort="high",
    advance_to=None,
    planner=remote_topic,
    creator=create,
    eligible_channels=None,
    profiles=None,
):
    from autoshorts.automation_config import load_automation_config
    from autoshorts.channel_library import ChannelLibrary
    from autoshorts.library_models_v1 import EditorialProofError

    root = Path(root)
    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (root / ".lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print("Another AutoShorts production cycle is already running.", flush=True)
            return
        from autoshorts.ai_openrouter import DAILY_LIMIT, RateLimited
        from autoshorts.library_rate_recovery import (
            recover as recover_rate_limit, release_interrupted_free_calls, terminal_detail,
        )
        if not recover_rate_limit(root):
            print(
                "Production paused: inspect circuit-open.json",
                flush=True,
            )
            return
        # Fresh central config: disabling a profile stops the next attempt.
        command = [
            "ssh",
            "-o",
            "BatchMode=yes",
            "servidor",
            "cat /srv/autoshorts/config/automation.local.json",
        ]
        config = subprocess.run(
            command, capture_output=True, check=True, timeout=30
        ).stdout
        atomic(root / "catalog.json", json.loads(config))
        catalog = load_automation_config(root / "catalog.json")
        enabled = {
            c.channel_id
            for t in catalog.themes
            for c in t.channels
            if c.enabled
            and c.production_profile.enabled
            and "original-3d" in c.production_profile.recipes
        }
        if eligible_channels is not None:
            enabled.intersection_update(eligible_channels)
        day = production_day(advance_to)
        folder = root / day
        folder.mkdir(exist_ok=True, mode=0o700)
        # A half-open trial: the first failure that counts reopens the circuit (see library_rate_recovery).
        trial_path = root / "circuit-trial.json"
        trial = json.loads(trial_path.read_text()) if trial_path.exists() else None
        failures = 2 if trial else 0
        for profile in ordered_profiles(profiles or ChannelLibrary().list(), folder):
            if profile.channel_id not in enabled:
                continue
            path = folder / (profile.slug + ".json")
            prior = None
            plan_recovered = False
            if path.exists():
                prior = json.loads(path.read_text())
                if recover_local_blocker(prior, profile) or release_interrupted_free_calls(folder, prior, profile.slug):
                    atomic(path, prior)
                if prior.get("state") == "NEEDS_RECONCILIATION" and str(
                    prior.get("detail", "")
                ).startswith("Remote topic planning failed:"):
                    try:
                        recovered = lookup_remote_topic(
                            "daily-" + day + "-" + profile.slug, profile.channel_id
                        )
                    except (subprocess.SubprocessError, OSError, ValueError):
                        continue
                    if recovered:
                        prior["plan"] = recovered
                        prior["topic_reconciled_at"] = time.time()
                        plan_recovered = True
                        atomic(path, prior)
                outcome = delivered_state(prior, profile)
                if outcome:
                    if prior["state"] != outcome:
                        prior.update(state=outcome, reconciled_at=time.time())
                        atomic(path, prior)
                    continue
                if prior["state"] in {"FAILED", "BACKLOG", "NEEDS_VISUAL_UPGRADE"}:
                    problems = cached_visual_issues(profile, prior)
                    if problems:
                        prior.update(
                            state="NEEDS_VISUAL_UPGRADE",
                            visual_standard_issues=problems,
                        )
                        atomic(path, prior)
                        print(
                            json.dumps(
                                {
                                    "slug": profile.slug,
                                    "state": prior["state"],
                                    "issues": problems,
                                }
                            ),
                            flush=True,
                        )
                        continue
                if prior["state"] in {"PLANNING", "PRODUCING"}:
                    prior.update(state="NEEDS_RECONCILIATION", finished_at=time.time())
                    atomic(path, prior)
                if (
                    prior["state"] != "BACKLOG"
                    and not plan_recovered
                    and not resumable_visual(prior, profile)
                ):
                    continue
            revision = "daily-" + day
            state = dict(
                schema_version=1,
                channel_id=profile.channel_id,
                youtube_id=profile.youtube_id,
                slug=profile.slug,
                date=day,
                revision=revision,
                state="PLANNING",
                started_at=time.time(),
                model=model,
                effort=effort,
            )
            if prior and "rate_limit_recoveries" in prior:
                state["rate_limit_recoveries"] = prior["rate_limit_recoveries"]
            if prior and prior["state"] == "FAILED":
                state["local_repairs"] = prior.get("local_repairs", []) + [
                    repair_revision()
                ]
                state["previous_attempt"] = prior
                state["model"], state["effort"] = prior["model"], prior["effort"]
            atomic(path, state)
            print(json.dumps(state, ensure_ascii=False), flush=True)
            try:
                planned = (
                    prior["plan"]
                    if prior and (prior["state"] == "FAILED" or plan_recovered)
                    else planner(profile.slug, "daily-" + day + "-" + profile.slug)
                )
                state["plan"] = planned
                if planned["state"] == "BACKLOG":
                    state["state"] = "BACKLOG"
                else:
                    state.update(state="PRODUCING", production_started_at=time.time())
                    atomic(path, state)
                    code = creator(
                        profile,
                        planned,
                        revision,
                        folder / (profile.slug + ".log"),
                        state["model"],
                        state["effort"],
                    )
                    state.update(state="FAILED", exit_code=code)
                    if code == 0:
                        outcome = (
                            delivered_state(state, profile)
                            if planned.get("library_ai_dir")
                            else "SCHEDULED" if auto_schedule_enabled() else None
                        )
                        state["state"] = outcome or "READY_FOR_REVIEW"
                    if code:
                        key = hashlib.sha256(
                            json.dumps(
                                [profile.channel_id, planned["topic"], revision],
                                ensure_ascii=False,
                            ).encode()
                        ).hexdigest()[:24]
                        artifact = (
                            Path.home()
                            / "Desktop/maquina-preguica-3d/videos"
                            / ("original-" + key)
                            / "testes/automation.json"
                        )
                        if artifact.exists():
                            detail = json.loads(artifact.read_text())
                            state["failure_stage"] = detail.get("stage")
                            state["detail"] = detail.get("detail")
                            if detail.get("stage") == "visual_contract":
                                state["state"] = "NEEDS_VISUAL_UPGRADE"
                            if detail.get("error") == "CodexUsageLimitError":
                                state["state"] = "WAITING_CODEX_LIMIT"
                            state["content_failure"] = detail.get("stage") in {
                                "syntax",
                                "authoring_validation",
                                "visual_contract",
                                "visual_review",
                                "visual_review_final",
                                "speech_qa",
                                "fidelity",
                                "mixed_speech_qa",
                                "video_qa",
                            }
            except Exception as error:
                message = str(error)
                state.update(
                    state="NEEDS_RECONCILIATION",
                    error=type(error).__name__,
                    detail=message[:1000],
                )
                if isinstance(error, EditorialProofError) or terminal_detail(message).startswith(
                    "autoshorts.ai_openrouter.EmptyOutputBudget: "
                ):
                    state["content_failure"] = True
            state.update(
                finished_at=time.time(),
                elapsed_seconds=time.time() - state["started_at"],
            )
            atomic(path, state)
            print(json.dumps(state, ensure_ascii=False), flush=True)
            if terminal_detail(state.get("detail")).removeprefix(
                "autoshorts.ai_openrouter.RateLimited: "
            ) == str(RateLimited(DAILY_LIMIT)):
                atomic(
                    root / "circuit-open.json",
                    dict(at=time.time(), reason="OpenRouter free daily quota", last=state),
                )
                return
            if state["state"] == "WAITING_CODEX_LIMIT":
                atomic(
                    root / "circuit-open.json",
                    dict(
                        at=time.time(), reason="Codex account usage limit", last=state
                    ),
                )
                return
            if state["state"] in {"FAILED", "NEEDS_RECONCILIATION"} and not state.get(
                "content_failure"
            ):
                failures += 1
            elif state["state"] in {"READY_FOR_REVIEW", "SCHEDULED"}:
                failures = 0
                if trial:
                    trial_path.unlink(missing_ok=True)
                    trial = None
            if failures >= 3:
                atomic(
                    root / "circuit-open.json",
                    dict(
                        at=time.time(), reason="Three consecutive failures", last=state,
                        **({"half_open_trials": trial["trials"]} if trial else {}),
                    ),
                )
                trial_path.unlink(missing_ok=True)
                return


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    p = commands.add_parser("topic")
    p.add_argument("--canal", required=True)
    p.add_argument("--id", required=True)
    p.add_argument("--database", required=True)
    p.add_argument("--visual-capabilities", default="")
    p = commands.add_parser("run-once")
    p.add_argument("--root", type=Path, default=ROOT)
    p.add_argument("--advance-to", default=os.environ.get("AUTOSHORTS_3D_ADVANCE_TO"))
    p.add_argument("--model", default="gpt-6.1-sol")
    p.add_argument("--backend", choices=["legacy", "library"], default="legacy")
    p.add_argument(
        "--effort", default="high", choices=["low", "medium", "high", "xhigh"]
    )
    args = parser.parse_args()
    if args.command == "topic":
        print(
            json.dumps(
                topic(args.canal, args.id, args.database, args.visual_capabilities),
                ensure_ascii=False,
            )
        )
    else:
        if args.backend == "library":
            from autoshorts.library_operations import (
                backend,
                pinned_descriptor,
                FREE_MODEL,
                resume_ready_deliveries,
            )
            from autoshorts.channel_library import ChannelLibrary

            eligible = set()
            production_profiles = ChannelLibrary(include_legacy=True).list()
            for profile in production_profiles:
                try:
                    pinned_descriptor(profile.slug)
                    eligible.add(profile.channel_id)
                except (ValueError, OSError, KeyError):
                    continue
            planner, creator = backend(args.root)
            if auto_schedule_enabled():
                resume_ready_deliveries(
                    args.root, production_day(args.advance_to), deadline=auto_schedule_deadline(),
                )
            run_once(
                args.root,
                model=FREE_MODEL,
                effort=args.effort,
                advance_to=args.advance_to,
                planner=planner,
                creator=creator,
                eligible_channels=eligible,
                profiles=production_profiles,
            )
        else:
            run_once(
                args.root,
                model=args.model,
                effort=args.effort,
                advance_to=args.advance_to,
            )


if __name__ == "__main__":
    main()

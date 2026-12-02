"""Produce one complete test episode for a channel, as a local preview only.

    python -m autoshorts.library_preview motor-aberto

Same path as the daily 3D production (free OpenRouter agents, library models, PT-BR
voice, native render, every opt-in layer a fresh plan receives), but it never talks to
the publication queue: nothing is uploaded or scheduled. The episode lands in the
Máquina videos folder as preview-<slug>-<stamp> and a journal entry is written under
~/.local/state/autoshorts/previews/. Rendering waits for the shared native slot, so a
running production cycle is never disturbed.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from autoshorts.library_archive import write_json

STATE = Path.home() / ".local/state/autoshorts"
JOURNALS = STATE / "original-cycle"
PREVIEWS = STATE / "previews"


def used_topics(slug):
    """Topics already produced locally for this channel, newest first."""
    topics = []
    for journal in sorted(JOURNALS.glob("????-??-??/" + slug + "*.json"), reverse=True):
        try:
            topic = (json.loads(journal.read_text()).get("plan") or {}).get("topic")
        except (OSError, ValueError):
            continue
        if topic:
            topics.append(topic)
    for journal in sorted(PREVIEWS.glob("*/" + slug + "-*.json"), reverse=True):
        topic = json.loads(journal.read_text()).get("topic")
        if topic:
            topics.append(topic)
    return list(dict.fromkeys(topics))[:40]


def produce(slug):
    if os.environ.get("AUTOSHORTS_3D_AUTO_SCHEDULE") == "1":
        raise SystemExit("Test episodes run with automatic scheduling off; unset AUTOSHORTS_3D_AUTO_SCHEDULE.")
    from autoshorts.library_operations import MACHINE, build_native_episode, native_slot, prepare_plan
    from autoshorts.library_production import run_native

    now = datetime.now(ZoneInfo("America/Sao_Paulo"))
    stamp = now.strftime("%Y%m%d-%H%M%S")
    day = PREVIEWS / now.strftime("%Y-%m-%d")
    ai = day / f"{slug}-{stamp}-library-ai"
    journal = day / f"{slug}-{stamp}.json"
    episode = MACHINE / "videos" / f"preview-{slug}-{stamp}"
    state = {"slug": slug, "started_at": time.time(), "state": "PLANNING", "library_ai_dir": str(ai),
             "episode": str(episode), "publication": False}
    write_json(journal, state)
    try:
        prepare_plan(slug, ai, used_topics(slug), prefer_construction=True)
        plan = json.loads((ai / "plan-reviewed.json").read_text())
        state.update(state="PRODUCING", topic=plan.get("title"))
        write_json(journal, state)
        print(json.dumps({"slug": slug, "topic": plan.get("title"), "episode": str(episode)}, ensure_ascii=False), flush=True)
        build_native_episode(plan, slug, episode, ai=ai)
        with native_slot():
            subprocess.run(
                [sys.executable, str(Path.home() / "tts-lab/ttsctl.py"), "start", "--engine", "chatterbox",
                 "--backend", "ptbr-v03", "--threads", "4"],
                check=True, capture_output=True, timeout=30,
            )
            result = run_native(episode, MACHINE)
        video = Path(result["video"])
        final = episode / "testes" / "teste.mp4"
        shutil.copyfile(video, final)
        state.update(state="READY_FOR_REVIEW", video=str(final), duration=result.get("duration"),
                     warnings=result.get("warnings") or result.get("speech_policy", {}).get("warnings"),
                     finished_at=time.time())
        write_json(journal, state)
        return state
    except BaseException as error:
        state.update(state="FAILED", error=type(error).__name__, detail=str(error)[-1500:], finished_at=time.time())
        write_json(journal, state)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("slug", help="channel slug, e.g. motor-aberto")
    parser.add_argument("--monta", action="store_true", help="test the build-loop format (você monta errando)")
    args = parser.parse_args()
    if args.monta:
        os.environ["AUTOSHORTS_BUILD_LOOP"] = "1"
    print(json.dumps(produce(args.slug), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

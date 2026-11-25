"""Open newly finalized native previews and covers on the desktop."""
import fcntl
import json
import shutil
import subprocess
import time
from pathlib import Path

from autoshorts.library_archive import write_json

ROOT = Path.home() / "Desktop/maquina-preguica-3d/videos"
STATE = Path.home() / ".local/state/autoshorts/preview-opener.json"


def open_on_desktop(path, *, cover=False):
    viewer = shutil.which("gwenview") if cover else None
    command = (["systemd-run", "--user", "--scope", "--quiet", viewer, str(path)]
               if viewer else ["xdg-open", str(path)])
    try:
        if viewer:
            subprocess.Popen(command, stdin=subprocess.DEVNULL,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             start_new_session=True)
            return True
        result = subprocess.run(command, capture_output=True,
                                text=True, timeout=20)
    except (OSError, subprocess.TimeoutExpired) as error:
        print(f"Preview opener: {error}", flush=True)
        return False
    if result.returncode:
        print(f"Preview opener failed: {result.stderr[-500:]}", flush=True)
        return False
    return True


def main():
    STATE.parent.mkdir(parents=True, exist_ok=True)
    with STATE.with_suffix(".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if not STATE.exists():
            write_json(STATE, {"since_ns": time.time_ns(), "opened": {}, "covers": {}})
            return  # Activation does not reopen the historical collection.
        state = json.loads(STATE.read_text())
        if "covers" not in state:
            state["covers"] = {}
            for opened in state["opened"]:
                cover = Path(opened).parent.parent / "capa.png"
                if ROOT in cover.parents and cover.is_file():
                    stat = cover.stat()
                    state["covers"][str(cover)] = [stat.st_mtime_ns, stat.st_size]
            write_json(STATE, state)
        for video in sorted(ROOT.glob("original-*/testes/trecho-0s-*.mp4")):
            if video.name.endswith(".partial.mp4"):
                continue
            stat = video.stat()
            if stat.st_mtime_ns < state["since_ns"] or not stat.st_size:
                continue
            key = str(video)
            signature = [stat.st_mtime_ns, stat.st_size]
            job = video.parent / "library-run.json"
            if job.is_file() and json.loads(job.read_text()).get("status") != "READY_FOR_HUMAN_REVIEW":
                continue
            if state["opened"].get(key) != signature:
                if not open_on_desktop(video):
                    continue
                state["opened"][key] = signature
                write_json(STATE, state)
                print(f"Preview opened: {video}", flush=True)
            cover = video.parent.parent / "capa.png"
            if not cover.is_file():
                continue
            info = cover.stat()
            cover_sig = [info.st_mtime_ns, info.st_size]
            if info.st_size and state["covers"].get(str(cover)) != cover_sig and open_on_desktop(cover, cover=True):
                state["covers"][str(cover)] = cover_sig
                write_json(STATE, state)
                print(f"Cover opened: {cover}", flush=True)


if __name__ == "__main__":
    main()

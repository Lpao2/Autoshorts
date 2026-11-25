import hashlib
import json

from autoshorts.motor_status import checksum, episode_path, progress, snapshot

RUNNING = {
    "autoshorts-original-3d.service": {
        "ActiveState": "activating",
        "SubState": "start",
        "MainPID": "123",
    },
    "autoshorts-original-3d.timer": {
        "ActiveState": "active",
        "UnitFileState": "enabled",
    },
}


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value))


def job(state_root, machine, channel, state, start, finish=None):
    row = dict(
        channel_id=channel,
        slug=channel,
        state=state,
        started_at=start,
        revision="daily-2026-11-09",
        plan={"topic": "Tema " + channel},
    )
    if finish is not None:
        row["finished_at"] = finish
    write(state_root / "2026-11-09" / (channel + ".json"), row)
    episode = episode_path(machine, row)
    write(episode / "testes/automation.json", dict(stage="narration", status=state))
    return row, episode


def test_current_attempt_uses_local_coordinator_not_orphaned_running_artifacts(
    tmp_path,
):
    state, machine = tmp_path / "state", tmp_path / "machine"
    job(state, machine, "atual", "PRODUCING", 20)
    job(state, machine, "antigo", "NEEDS_RECONCILIATION", 10, 15)
    write(
        state / "catalog.json",
        {"themes": [{"channels": [{"channel_id": "atual", "name": "Canal Atual"}]}]},
    )
    result = snapshot(state, machine, RUNNING)
    assert result["status"] == "running"
    assert result["timer_enabled"]
    assert result["current"]["channel"] == "Canal Atual"
    assert result["current"]["stage"] == "Gerando narração local"
    assert result["last_attempt"]["channel"] == "antigo"


def test_last_success_does_not_hide_prior_error_and_changed_video_is_excluded(tmp_path):
    state, machine = tmp_path / "state", tmp_path / "machine"
    failure, root = job(state, machine, "falhou", "FAILED", 10, 20)
    failure["failure_stage"] = "visual_review"
    write(state / "2026-11-09/falhou.json", failure)
    write(
        root / "testes/visual-dense.json",
        {
            "failures": [
                {
                    "issues": [
                        {"kind": "spatial_support", "id": "maquina", "gap_m": -0.059},
                        {"kind": "spatial_support", "id": "maquina", "gap_m": -0.071},
                    ]
                }
            ]
        },
    )
    _, root = job(state, machine, "pronto", "SCHEDULED", 21, 30)
    video = root / "video.mp4"
    video.write_bytes(b"original mp4")
    write(
        root / "testes/qa-video.json",
        {
            "passed": True,
            "sha256": hashlib.sha256(video.read_bytes()).hexdigest(),
            "duration": 75,
        },
    )
    write(root / "metadata.json", {"title": "Um vídeo pronto"})
    result = snapshot(state, machine, {})
    assert result["status"] == "unknown"
    assert result["last_attempt"]["outcome"] == "Concluída · agendada"
    assert "7.1 cm" in result["last_failure"]["reason"]
    assert result["recent"][0]["title"] == "Um vídeo pronto"
    hits = checksum.cache_info().hits
    snapshot(state, machine, {})
    assert checksum.cache_info().hits > hits
    video.write_bytes(b"changed mp4 and size")
    assert not snapshot(state, machine, {})["recent"]


def test_circuit_has_priority_over_stale_producing_state(tmp_path):
    state, machine = tmp_path / "state", tmp_path / "machine"
    job(state, machine, "atual", "PRODUCING", 20)
    write(state / "circuit-open.json", {"reason": "Codex account usage limit"})
    result = snapshot(state, machine, RUNNING)
    assert result["status"] == "blocked"
    assert result["circuit_reason"] == "Limite de uso do Codex"


def test_repaired_speech_is_shown_as_pending_resume_and_bad_json_is_tolerated(tmp_path):
    state, machine = tmp_path / "state", tmp_path / "machine"
    row, root = job(state, machine, "voz", "FAILED", 10, 20)
    row["failure_stage"] = "speech_qa"
    write(state / "2026-11-09/voz.json", row)
    write(root / "testes/qa-fidelity.json", {"passed": True})
    (state / "2026-11-09/broken.json").write_text("{")
    result = snapshot(
        state, machine, {"autoshorts-original-3d.timer": {"ActiveState": "active"}}
    )
    assert result["status"] == "waiting"
    assert "revalidação local" in result["last_failure"]["reason"]


def test_progress_follows_checkpoints_not_elapsed_time_or_retry_count():
    row = dict(state="PRODUCING", plan=dict(topic="Uma máquina"))
    automation = dict(
        stage="speech_qa",
        completed=["authoring", "syntax", "visual_review", "tts", "narration"],
    )
    value = progress(row, automation)
    assert value == dict(current=3, completed=[0, 1, 2], failed=False)
    automation["stage"] = "render"
    automation["completed"] += ["speech_qa", "fidelity", "visual_review_final"]
    assert progress(row, automation)["completed"] == [0, 1, 2, 3]
    automation.update(stage="visual_review", completed=["authoring", "syntax"])
    assert progress(row, automation)["completed"] == [0, 1]
    assert progress(dict(row, state="FAILED"), automation)["failed"]
    assert progress(dict(row, state="SCHEDULED"), automation)["completed"] == list(
        range(8)
    )
    assert progress(None, {})["current"] is None

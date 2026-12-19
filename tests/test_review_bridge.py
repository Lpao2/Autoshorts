import json
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace

import pytest

from autoshorts import review_bridge as rb


def make_episode(tmp_path, slug="lente-aberta", day="2026-12-19", revision="daily-2026-12-19",
                 state="READY_FOR_REVIEW"):
    root, videos = tmp_path / "cycle", tmp_path / "videos"
    journal = {"channel_id": "chan-1", "slug": slug, "revision": revision, "state": state,
               "plan": {"topic": "Por que a lente embaça?"}}
    path = root / day / (slug + ".json")
    path.parent.mkdir(parents=True)
    path.write_text(json.dumps(journal))
    key = rb.episode_key(journal)
    base = videos / ("original-" + key)
    (base / "testes").mkdir(parents=True)
    video = base / "final.mp4"
    video.write_bytes(b"mp4")
    (base / "testes/automation.json").write_text(json.dumps({"status": "READY_FOR_HUMAN_REVIEW", "backend": "library"}))
    (base / "testes/library-run.json").write_text(json.dumps(
        {"status": "READY_FOR_HUMAN_REVIEW", "video": str(video), "duration": 150.0,
         "warnings": ["visual_review_requires_correction"]}))
    return root, videos, path, base, key


def test_candidates_only_from_start_day_and_ready(tmp_path):
    root, videos, path, base, key = make_episode(tmp_path)
    make_episode(tmp_path / "old", day="2026-12-18")  # outro root, não conta
    (root / "2026-12-18").mkdir()
    old = root / "2026-12-18/velho.json"
    old.write_text(path.read_text())
    found = rb.candidates(root, "2026-12-19", videos)
    assert [i["id"] for i in found] == ["2026-12-19-lente-aberta-" + key[:8]]
    assert found[0]["episode"] == str(base)


def test_scheduled_or_receipted_episode_is_not_a_candidate(tmp_path):
    root, videos, path, base, _ = make_episode(tmp_path)
    automation = base / "testes/automation.json"
    automation.write_text(json.dumps({"status": "READY_FOR_HUMAN_REVIEW", "receipt": {"x": 1}}))
    assert rb.candidates(root, "2026-12-19", videos) == []


def item_for(tmp_path, monkeypatch, **kw):
    root, videos, path, base, key = make_episode(tmp_path, **kw)
    monkeypatch.setattr(rb, "VIDEOS", videos)
    monkeypatch.setattr(rb, "FEEDBACK", tmp_path / "feedback.jsonl")
    monkeypatch.setattr(rb, "locate", lambda p, v=videos, _l=rb.locate: _l(p, v))
    return rb.candidates(root, "2026-12-19", videos)[0], path, base


@contextmanager
def free_slot():
    yield True


def test_rejection_marks_receipt_and_journal(tmp_path, monkeypatch):
    item, journal, base = item_for(tmp_path, monkeypatch)
    import autoshorts.channel_library as cl
    monkeypatch.setattr(cl, "ChannelLibrary", lambda **_: SimpleNamespace(
        get=lambda slug: SimpleNamespace(channel_id="chan-1", youtube_id="UC1", name="Lente")))
    decision = {"decisao": "rejeitar", "tags": ["Movimento"], "notas": "câmera parada", "decidido_em": "x"}
    result = rb.apply_decision(item, decision, slot=free_slot,
                               reject=lambda i, d: rb.apply_rejection(i, d, now=datetime(2026, 12, 19, 13, tzinfo=rb.TZ)))
    assert result["estado"] == "rejeitado" and "18h" in result["detalhe"]
    receipt = json.loads((base / "testes/automation.json").read_text())["receipt"]
    assert receipt["human_review_status"] == "REJECTED"
    assert (receipt["channel_id"], receipt["youtube_channel_id"]) == ("chan-1", "UC1")
    assert json.loads(journal.read_text())["state"] == "REJECTED_BY_HUMAN"
    feedback = json.loads((tmp_path / "feedback.jsonl").read_text())
    assert feedback["tags"] == ["Movimento"] and feedback["notas"] == "câmera parada"


def test_approval_uses_human_acceptance_and_updates_state(tmp_path, monkeypatch):
    item, journal, base = item_for(tmp_path, monkeypatch)
    calls = []

    def schedule(episode, slug, job_id, *, editorial_acceptance):
        calls.append(editorial_acceptance)
        return {"schedule_requested": True, "scheduled_at": "2026-12-19T22:00:00+00:00", "publication_id": 9}

    result = rb.apply_decision(item, {"decisao": "aprovar", "tags": [], "notas": ""}, slot=free_slot,
                               approve=lambda i, d: rb.apply_approval(i, d, schedule=schedule))
    assert result["estado"] == "agendado" and "19/12 às 19:00" in result["detalhe"]
    assert calls[0]["source"] == "human_review_notebook" and calls[0]["technical_integrity_required"]
    assert json.loads(journal.read_text())["state"] == "SCHEDULED"
    assert json.loads((base / "testes/automation.json").read_text())["status"] == "SCHEDULED"
    assert not (tmp_path / "feedback.jsonl").exists()  # aprovação sem nota não gera feedback


def test_quality_refusal_is_reported_not_raised(tmp_path, monkeypatch):
    item, journal, _ = item_for(tmp_path, monkeypatch)

    def refuse(*a, **k):
        raise ValueError("Quality evidence incomplete")

    result = rb.apply_decision(item, {"decisao": "aprovar", "notas": "ok"}, slot=free_slot,
                               approve=lambda i, d: rb.apply_approval(i, d, schedule=refuse))
    assert result["estado"] == "erro" and "Quality" in result["detalhe"]
    assert json.loads(journal.read_text())["state"] == "READY_FOR_REVIEW"


def test_changed_video_is_not_applied(tmp_path, monkeypatch):
    item, journal, _ = item_for(tmp_path, monkeypatch)
    data = json.loads(journal.read_text())
    data["revision"] = "daily-2026-12-19-18h"
    journal.write_text(json.dumps(data))
    result = rb.apply_decision(item, {"decisao": "aprovar"}, slot=free_slot,
                               approve=lambda *a: pytest.fail("não deveria agendar"))
    assert result["estado"] == "substituido"


def test_busy_render_slot_defers(tmp_path, monkeypatch):
    item, _, _ = item_for(tmp_path, monkeypatch)

    @contextmanager
    def busy():
        yield False

    assert rb.apply_decision(item, {"decisao": "aprovar"}, slot=busy) is None


def test_slot_times_out_when_lock_is_held(tmp_path):
    import fcntl
    lock = tmp_path / "x.lock"
    with lock.open("a") as other:
        fcntl.flock(other, fcntl.LOCK_EX)
        with rb.native_slot_or_skip(timeout=0, lock_path=lock) as held:
            assert held is False
    with rb.native_slot_or_skip(timeout=0, lock_path=lock) as held:
        assert held is True

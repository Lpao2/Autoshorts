import json
from unittest.mock import Mock, call

from autoshorts import preview_opener


def test_managed_preview_opens_video_and_cover_once_after_ready(tmp_path, monkeypatch):
    monkeypatch.setattr(preview_opener, "ROOT", tmp_path)
    state = tmp_path / "state.json"
    state.write_text(json.dumps({"since_ns": 0, "opened": {}}))
    monkeypatch.setattr(preview_opener, "STATE", state)
    open_file = Mock(return_value=True)
    monkeypatch.setattr(preview_opener, "open_on_desktop", open_file)
    episode = tmp_path / "original-123"
    video = episode / "testes" / "trecho-0s-60s.mp4"
    video.parent.mkdir(parents=True)
    video.write_bytes(b"preview")
    cover = episode / "capa.png"
    cover.write_bytes(b"cover")
    run = video.parent / "library-run.json"
    run.write_text(json.dumps({"status": "RUNNING"}))
    preview_opener.main()
    open_file.assert_not_called()
    run.write_text(json.dumps({"status": "READY_FOR_HUMAN_REVIEW"}))
    preview_opener.main()
    preview_opener.main()
    assert open_file.call_args_list == [call(video), call(cover, cover=True)]

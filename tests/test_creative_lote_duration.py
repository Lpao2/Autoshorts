import json
from pathlib import Path

from test_creative_lote import Bridge

from autoshorts.creative import desktop_commands as desktop
from autoshorts.creative import qc


def batch(tmp_path, monkeypatch, verdicts):
    bridge = Bridge(tmp_path, monkeypatch, len(verdicts))
    durations = iter(["10s", "10s"])
    monkeypatch.setattr(desktop, "duracao_efetiva", lambda base: next(durations))
    requests = []

    def generate(remote, marker, **kwargs):
        assert marker == "VIDEO_READY" and "--only-images" not in remote
        assert "--duration" in remote
        requests.append(remote)
        return 0, "/srv/autoshorts/data/creative/01-test/" + str(
            bridge.current + 1
        ) * 24

    def download(folder, abrir=False):
        assert abrir is False
        target = (
            tmp_path
            / "Videos/venice-review"
            / Path(folder).relative_to("/srv/autoshorts/data/creative")
        )
        target.mkdir(parents=True)
        (target / "video-original.mp4").write_bytes(b"fixture")
        return 0

    monkeypatch.setattr(desktop, "run_video_job", generate)
    monkeypatch.setattr(desktop, "download_and_open", download)
    monkeypatch.setattr(
        qc, "medir", lambda path: {"duracao": 10}
    )
    monkeypatch.setattr(
        qc, "veredito", lambda metrics, **kwargs: verdicts[bridge.current]
    )
    return bridge, requests


def test_lote_clamps_input_before_queueing_cost_and_manifest(
    tmp_path,
    monkeypatch,
    capsys,
):
    bridge, requests = batch(tmp_path, monkeypatch, ["ok", "ok"])
    assert desktop.lote(["01-test", "2", "--video", "--duracao", "8s", "--manter"]) == 0
    assert "--duration 10s" in requests[0]
    assert "--duration 10s" in requests[1]
    assert json.loads(bridge.config.read_text())["duration"] == "15s"
    text = (tmp_path / "autoshorts-review/01-test/manifesto.txt").read_text()
    assert text.count("duracao_base=10s") == 2
    assert text.count("duracao_efetiva=10s") == 2
    assert text.count("duracao_medida=10") == 2
    assert "262 créditos" in capsys.readouterr().out  # 20s * 0.13 + duas imagens.
    assert [row["state"] for row in json.loads(bridge.queue_path.read_text())] == ["USED"] * 2


def test_qc_reject_marks_failed_but_keeps_file_and_manifest_then_continues(
    tmp_path,
    monkeypatch,
):
    bridge, requests = batch(tmp_path, monkeypatch, ["fraco", "ok"])
    assert (
        desktop.lote(["01-test", "2", "--video", "--duracao", "10s", "--manter"]) == 3
    )
    assert len(requests) == 2
    assert [row["state"] for row in json.loads(bridge.queue_path.read_text())] == [
        "FAILED",
        "USED",
    ]
    assert len(list((tmp_path / "Videos/venice-review").rglob("*.mp4"))) == 2
    text = (tmp_path / "autoshorts-review/01-test/manifesto.txt").read_text()
    assert "qc=fraco" in text and "qc=ok" in text


def test_lote_passes_brief_and_motion_verbatim_in_image_mode(tmp_path, monkeypatch):
    bridge = Bridge(tmp_path, monkeypatch, 1)
    bridge.rows[0]["brief"] = '  Original\n"quote" {pano} \\ end  '
    bridge.rows[0]["movimento"] = "  Original movement, {pano}, \n  "
    bridge.queue_path.write_text(json.dumps(bridge.rows))
    assert desktop.lote(["01-test", "1", "--manter"]) == 0
    actual = json.loads(bridge.config.read_text())
    assert actual["prompt_inicial"] == bridge.rows[0]["brief"]
    assert actual["movimento"] == bridge.rows[0]["movimento"]
    assert actual["duration"] == "15s"

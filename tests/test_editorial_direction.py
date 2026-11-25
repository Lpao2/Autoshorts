import json
import os

from autoshorts.creative_direction import recent_structures


def record(machine, name, channel, structure, order, *, passed=True, rejected=False):
    root = machine / "videos" / name / "testes"
    root.mkdir(parents=True)
    path = root / "editorial-direction.json"
    path.write_text(json.dumps(dict(channel_id=channel, structure=structure)))
    os.utime(path, (order, order))
    (root / "qa-video.json").write_text(json.dumps(dict(passed=passed)))
    (root / "automation.json").write_text(
        json.dumps(
            dict(human_review=dict(status="REJECTED" if rejected else "PENDING"))
        )
    )


def test_history_is_per_channel_and_only_finished_nonrejected_episodes(tmp_path):
    record(tmp_path, "original-old", "a", "resultado_processo", 1)
    record(tmp_path, "original-new", "a", "comparacao_explicacao", 2)
    record(tmp_path, "original-other", "b", "problema_solucao_resultado", 3)
    record(tmp_path, "original-failed", "a", "resultado_processo", 4, passed=False)
    record(tmp_path, "original-rejected", "a", "resultado_processo", 5, rejected=True)
    assert recent_structures(tmp_path, "a") == [
        "comparacao_explicacao",
        "resultado_processo",
    ]
    assert recent_structures(tmp_path, "a", limit=1) == ["comparacao_explicacao"]
    assert recent_structures(tmp_path, "missing") == []


def test_absent_or_malformed_optional_history_never_blocks_authoring(tmp_path):
    assert recent_structures(tmp_path, "a") == []
    root = tmp_path / "videos/original-corrupt/testes"
    root.mkdir(parents=True)
    (root / "editorial-direction.json").write_text("{")
    assert recent_structures(tmp_path, "a") == []

import json

from autoshorts.library_target_visibility import REPORT, hidden_targets


def test_hidden_targets_lists_only_occluded_shots(tmp_path):
    (tmp_path / "testes").mkdir()
    (tmp_path / REPORT).write_text(json.dumps({"version": 1, "targets": [
        {"shot": "scene_05", "target": "pistao", "visible_fraction": 0, "reason": "occluded"},
        {"shot": "scene_03", "target": "virabrequim", "visible_fraction": .79, "reason": None},
        {"shot": "scene_09", "target": "pino", "visible_fraction": 0, "reason": "below_measurement_resolution"},
    ]}))
    assert hidden_targets(tmp_path) == ["scene_05"]


def test_missing_or_failed_report_raises_no_warning(tmp_path):
    assert hidden_targets(tmp_path) == []
    (tmp_path / "testes").mkdir()
    (tmp_path / REPORT).write_text(json.dumps({"version": 1, "targets": [], "error": "scene threw"}))
    assert hidden_targets(tmp_path) == []
    (tmp_path / REPORT).write_text("{quebrado")
    assert hidden_targets(tmp_path) == []

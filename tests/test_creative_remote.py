import json

import pytest

from autoshorts.creative.remote import apply_brief, queue_mark, queue_read


def queue(root, rows):
    (root / "fila").mkdir()
    path = root / "fila/01-test.json"
    path.write_text(json.dumps(rows))
    return path


def test_apply_updates_two_fields_preserving_all_other_keys(tmp_path):
    path = tmp_path / "config.json"
    original = {
        "prompt_inicial": "old",
        "movimento": "old motion",
        "safe_mode": True,
        "steps": 10,
        "seed": 42,
        "aspect_ratio": "9:16",
        "duration": "15s",
        "nested": {"preserve": [1, 2]},
    }
    path.write_text(json.dumps(original))
    before = path.read_bytes()
    request = {
        "prompt_inicial": 'Scene "quotes"\nnew line\\slash $()',
        "movimento": "Camera follows",
    }
    apply_brief.apply_brief(path, request)
    assert json.loads(path.read_text()) == {**original, **request}
    assert path.with_suffix(".json.bak").read_bytes() == before
    assert path.stat().st_mode & 0o777 == 0o600
    assert not list(tmp_path.glob(".batch-*"))


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"prompt_inicial": "a"},
        {"movimento": "b"},
        {"prompt_inicial": " ", "movimento": "b"},
        {"prompt_inicial": "a", "movimento": ""},
        {"prompt_inicial": "a", "movimento": None},
        {"prompt_inicial": "a", "movimento": "b", "seed": 10},
    ],
)
def test_apply_rejects_missing_or_empty_text_without_writing(tmp_path, payload):
    path = tmp_path / "config.json"
    path.write_text('{"seed":42}')
    before = path.read_bytes()
    with pytest.raises(ValueError):
        apply_brief.apply_brief(path, payload)
    assert path.read_bytes() == before
    assert not path.with_suffix(".json.bak").exists()


def test_queue_read_last_pending_entries_in_original_order(tmp_path):
    path = queue(
        tmp_path,
        [
            {"id": str(i), "state": state}
            for i, state in enumerate(
                ["PENDING", "USED", "PENDING", "FAILED", "PENDING", "PENDING"]
            )
        ],
    )
    before = path.read_bytes()
    result = queue_read.queue_read(tmp_path, "01-test", 2)
    assert result["indices"] == [4, 5]
    assert [x["id"] for x in result["briefs"]] == ["4", "5"]
    assert path.read_bytes() == before


def test_queue_mark_only_supplied_indices_preserves_every_other_field(tmp_path):
    rows = [
        {"id": str(i), "state": "PENDING", "brief": "scene", "other": {"a": i}}
        for i in range(4)
    ]
    path = queue(tmp_path, rows)
    queue_mark.queue_mark(tmp_path, "01-test", "USED", [1, 3])
    actual = json.loads(path.read_text())
    assert actual == [
        row if i not in (1, 3) else {**row, "state": "USED"}
        for i, row in enumerate(rows)
    ]
    assert path.stat().st_mode & 0o777 == 0o600
    assert not list(path.parent.glob(".batch-*"))


@pytest.mark.parametrize("indices", [[9], [-1], [True], [1, 1], "bad"])
def test_queue_mark_invalid_request_does_not_partially_update(tmp_path, indices):
    path = queue(tmp_path, [{"id": "a", "state": "PENDING"}])
    before = path.read_bytes()
    with pytest.raises(ValueError):
        queue_mark.queue_mark(tmp_path, "01-test", "USED", indices)
    assert path.read_bytes() == before


def test_queue_mark_expected_id_protects_against_reordering(tmp_path):
    path = queue(tmp_path, [{"id": "a", "state": "PENDING"}])
    before = path.read_bytes()
    with pytest.raises(ValueError):
        queue_mark.queue_mark(
            tmp_path, "01-test", "USED", {"indices": [0], "expected_ids": ["different"]}
        )
    assert path.read_bytes() == before


def test_queue_helpers_share_sampler_lock_and_recover_pending_journal(tmp_path):
    path = queue(tmp_path, [{"id": "old", "state": "PENDING"}])
    pending = [{"id": "new", "state": "PENDING"}]
    (tmp_path / ".01-test.transaction.json").write_text(
        json.dumps(
            {
                "queue": pending,
                "history": [{"id": "new"}],
            }
        )
    )
    queue_mark.queue_mark(tmp_path, "01-test", "USED", [0])
    assert json.loads(path.read_text())[0]["state"] == "USED"
    assert json.loads(path.read_text())[0]["id"] == "new"
    assert not (tmp_path / ".01-test.transaction.json").exists()
    assert queue_read.queue_read(tmp_path, "01-test", 1)["briefs"] == []

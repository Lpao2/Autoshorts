import json

from autoshorts import library_models_v1 as models


def rows(*ids):
    return [{"descriptor": {"expanded_model_id": i, "slug": "canal"}} for i in ids]


def test_retired_models_and_native_leave_new_offers(tmp_path, monkeypatch):
    path = tmp_path / "retired.json"
    path.write_text(json.dumps({"version": 1, "models": ["feio"], "native_channels": ["canal"]}))
    monkeypatch.setattr(models, "RETIRED", path)
    kept, native = models.retirement(rows("bom", "feio"), "canal")
    assert [r["descriptor"]["expanded_model_id"] for r in kept] == ["bom"] and native is False
    kept, native = models.retirement(rows("bom"), "outro")
    assert native is True


def test_a_channel_never_loses_every_choice(tmp_path, monkeypatch):
    path = tmp_path / "retired.json"
    path.write_text(json.dumps({"version": 1, "models": ["feio"], "native_channels": ["canal"]}))
    monkeypatch.setattr(models, "RETIRED", path)
    kept, native = models.retirement(rows("feio"), "canal")
    assert len(kept) == 1 and native is True
    monkeypatch.setattr(models, "RETIRED", tmp_path / "missing.json")
    assert models.retirement(rows("feio"), "canal") == (rows("feio"), True)


def test_shipped_review_retires_only_admitted_models_and_leaves_every_channel_a_choice():
    """The critical channels lost their primitives once the 3D collection's machines were admitted (03/12)."""
    value = json.loads(models.RETIRED.read_text())
    cat = models.catalog()["models"]
    assert set(value["models"]) <= set(cat)
    by_channel = {}
    for row in cat.values():
        by_channel.setdefault(row["descriptor"]["slug"], []).append(row)
    for slug, offered in by_channel.items():
        kept, _ = models.retirement(offered, slug)
        # Two or more choices stay; a channel left with none keeps everything (it never loses every choice).
        assert len(kept) >= 2 or kept == offered, slug

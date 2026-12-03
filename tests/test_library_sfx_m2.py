import json
import shutil

from autoshorts import library_sfx_m2 as sfx


def test_manifest_covers_every_scene_sound_with_licence_and_checksum():
    rows = sfx.manifest()
    families = {r["nome"].rsplit("-", 1)[0] for r in rows}
    wanted = {v for v in sfx.SCENE.values() if isinstance(v, str)} | set(sfx.SCENE["falha"].values())
    assert wanted <= families
    for r in rows:
        assert r["licenca"] and r["url"] and len(r["sha256"]) == 64 and 0 < r["duracao"] <= 3
        assert r["licenca"].startswith("CC0") or "royalty-free" in r["licenca"]


def test_scene_keeps_builtin_sounds_unless_every_file_is_intact(tmp_path, monkeypatch):
    assert sfx.scene_config(tmp_path) is None
    sounds = tmp_path / "motor" / "sons"
    sounds.mkdir(parents=True)
    rows = sfx.manifest()[:2]
    manifest = tmp_path / "manifest.json"
    manifest.write_text(json.dumps(rows))
    monkeypatch.setattr(sfx, "MANIFEST", manifest)
    sfx._verified.cache_clear()
    assert not sfx.available(tmp_path)
    for r in rows:
        (sounds / (r["nome"] + ".ogg")).write_bytes(b"not the sound")
    sfx._verified.cache_clear()
    assert not sfx.available(tmp_path)

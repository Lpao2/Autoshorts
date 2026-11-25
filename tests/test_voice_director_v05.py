"""Offline integration checks: no TTS inference, service, model load or network."""

import json
import wave
from pathlib import Path

import pytest
from test_ptbr_v03 import wav

from autoshorts import ptbr_v03 as bridge
from autoshorts import voice_director_v05 as director

ROOT = Path(__file__).resolve().parents[1]


def config(tmp_path):
    cfg = json.loads(bridge.CONFIG.read_text())
    cfg.update(
        version="v05-test", weights=[["fake", "hash"]], cache=str(tmp_path / "cache")
    )
    return cfg


def pcm(path):
    with wave.open(str(path)) as f:
        assert (f.getnchannels(), f.getsampwidth(), f.getframerate()) == (1, 2, 24000)
        return f.readframes(f.getnframes())


def test_winner_identity_and_context_plan(tmp_path):
    folder = ROOT / "experiments/voice-director-v04"
    mapping = json.loads((folder / "listening-v04/mapeamento.json").read_text())
    report = json.loads((folder / "listening-v04/resultado.json").read_text())
    assert mapping["mapping"]["Y"] == "refinada.wav"
    for name, metrics in report["metrics"].items():
        assert bridge.sha(folder / "listening-v04" / name) == metrics["sha256"]
    assert report["metrics"]["refinada.wav"]["duration_s"] == 48.775
    assert report["tts_inferences"] == 0
    chunks, gaps, kinds = director.plan(
        report["text"], config(tmp_path), bridge.lab_modules()[1].Chunk
    )
    assert [c.text for c in chunks] == report["source_winner"]["strategy"]["segments"]
    assert gaps == report["source_winner"]["strategy"]["gaps"]
    assert kinds == ["pergunta", "resposta", "periodo", "contraste", "conclusao"]
    assert all(c.params == report["source_winner"]["params"] for c in chunks)
    assert " ".join(c.text for c in chunks) == report["caption_text"]


@pytest.mark.parametrize(
    "left,right,kind",
    [
        ("Por quê?", "A água infiltra.", "resposta"),
        ("Veja a água.", "Por quê?", "pergunta"),
        ("A água infiltra.", "Mas atenção: há erosão.", "contraste"),
        ("Uma ideia.", "Outra ideia.", "periodo"),
        ("No fim,", "a água passa.", "conectivo_introdutorio"),
        ("A água escorre,", "e leva o solo.", "continuidade"),
    ],
)
def test_contexts(left, right, kind):
    assert director.transition(left, right) == kind


def test_active_synthesis_cache_pcm_seed_text_and_rollback(tmp_path, monkeypatch):
    cfg = config(tmp_path)
    monkeypatch.setattr(bridge, "settings", lambda: cfg)
    lab, direction, tts = bridge.lab_modules()
    seeds, calls = [], []
    monkeypatch.setattr(lab, "set_seed", seeds.append)

    def speak(model, args, chunk, dest):
        calls.append(chunk)
        wav(dest, lead=0.1, tail=0.8)  # already excessive silence: preserve it

    monkeypatch.setattr(tts, "speak", speak)
    ref = tmp_path / "ref.wav"
    wav(ref)
    text = (
        "Então, por que a água não para? A infiltração mantém o terraço "
        "agrícola estável, sem cortar a circulação."
    )
    req = dict(
        input=text,
        reference=str(ref),
        direction_version=cfg["version"],
        speed=1,
        seed=42,
    )
    out = tmp_path / "out.wav"
    first = bridge.synthesize(object(), req, out)
    original = pcm(out)
    assert first["voice_director"] == director.VERSION
    assert seeds == [42, 42]
    assert " ".join(c.text for c in calls) == text
    assert "agrícola" in calls[1].text
    assert first["inserted_silence_ms"] == [0]
    assert first["internal_pause_edits"] is False
    paths = {bridge.sha(p): p for p in (Path(cfg["cache"]) / "segments").glob("*.wav")}
    assert original == b"".join(pcm(paths[s["sha256"]]) for s in first["segments"])
    assert all(s["cache"] for s in bridge.synthesize(object(), req, out)["segments"])
    assert len(calls) == 2 and pcm(out) == original
    cfg["voice_director"]["pause_targets_ms"]["resposta"] = 700
    assert all(s["cache"] for s in bridge.synthesize(object(), req, out)["segments"])
    cfg["voice_director"]["enabled"] = False
    rollback = bridge.synthesize(object(), req, out)
    assert rollback["voice_director"] == "disabled"
    assert len(rollback["segments"]) > 2  # original comma splitting is recoverable


def test_scene_boundary_timing_is_idempotent_and_preserves_pcm(tmp_path, monkeypatch):
    cfg = config(tmp_path)
    monkeypatch.setattr(bridge, "settings", lambda: cfg)
    a, b = tmp_path / "a.wav", tmp_path / "b.wav"
    wav(a, tail=0.2)
    wav(b, lead=0.1)
    spec = dict(
        rows=[dict(wav=str(a), text="Por quê?"), dict(wav=str(b), text="É a água.")],
        target_ms=550,
        threshold=-42,
        voice_director=director.VERSION,
    )
    adjusted = bridge.boundaries(spec)
    meta = adjusted[0]["metadata"]
    assert meta["target_gap_ms"] == 710 and meta["boundary_added_ms"] == 310
    assert pcm(adjusted[0]["wav"]) == pcm(a) + b"\0\0" * 7440
    assert meta["duration"] == len(pcm(adjusted[0]["wav"])) / 48000
    # Include the native 100 ms; timeline reads actual WAV duration.
    assert 200 + 100 + 100 + meta["boundary_added_ms"] == 710
    again = bridge.boundaries({**spec, "rows": adjusted})
    assert pcm(again[0]["wav"]) == pcm(adjusted[0]["wav"])
    assert again[0]["metadata"]["boundary_added_ms"] == 0
    Path(adjusted[0]["wav"]).write_bytes(b"corrupt")
    repaired = bridge.boundaries(spec)
    assert pcm(repaired[0]["wav"]) == pcm(a) + b"\0\0" * 7440
    wav(a, tail=0.9)
    long = bridge.boundaries(spec)
    assert long[0]["metadata"]["boundary_added_ms"] == 0
    assert pcm(long[0]["wav"]) == pcm(a)


def test_real_production_voice_and_languages(tmp_path, monkeypatch):
    from autoshorts.creative_episode import production_voice

    cfg = config(tmp_path)
    monkeypatch.setattr(bridge, "settings", lambda: cfg)
    canal = tmp_path / "canal"
    canal.mkdir()
    (canal / "vozes.json").write_text(
        json.dumps({"narradores": {"test": {"motor": "chatterbox"}}})
    )
    profile = dict(narrator="test", voice={}, max_speedup=1.05, language="pt-BR")
    active = production_voice(tmp_path, profile)
    assert (
        active["voiceDirector"] == director.VERSION and active["modelo"] == bridge.MODEL
    )
    assert active["velocidade"] == active["acelerar"] == 1
    assert "voiceDirector" not in production_voice(
        tmp_path, {**profile, "language": "en"}
    )
    assert bridge.voice({"motor": "kokoro"}) == {"motor": "kokoro"}
    assert (
        bridge.voice({"motor": "chatterbox", "modelo": "chatterbox-multilingual"})[
            "modelo"
        ]
        == "chatterbox-multilingual"
    )
    cfg["voice_director"]["enabled"] = False
    assert "voiceDirector" not in production_voice(tmp_path, profile)
    assert production_voice(tmp_path, profile)["modelo"] == bridge.MODEL


def test_invalid_policy_fails_closed(tmp_path):
    cfg = config(tmp_path)
    assert director.enabled(cfg)
    cfg["voice_director"]["internal_pause_edits"] = True
    with pytest.raises(ValueError, match="Unaligned"):
        director.enabled(cfg)


def test_fallback_boundary_keeps_previous_target(tmp_path, monkeypatch):
    cfg = config(tmp_path)
    monkeypatch.setattr(bridge, "settings", lambda: cfg)
    a, b = tmp_path / "a.wav", tmp_path / "b.wav"
    wav(a)
    wav(b)
    out = bridge.boundaries(
        dict(
            rows=[
                dict(wav=str(a), text="Por quê?", engine="kokoro"),
                dict(wav=str(b), text="É a água.", engine="kokoro"),
            ],
            voice_director=director.VERSION,
            target_ms=550,
            threshold=-42,
        )
    )
    assert out[0]["metadata"]["target_gap_ms"] == 550
    assert out[0]["metadata"]["transition"] == "legacy"

import array
import json
import math
import sys
import types
import wave
from pathlib import Path
from types import SimpleNamespace

import pytest

from autoshorts import ptbr_v03 as v03


def wav(path, lead=0, tail=0, rate=24000):
    samples = (
        [0] * round(rate * lead)
        + [int(3000 * math.sin(i * 0.2)) for i in range(round(rate * 0.5))]
        + [0] * round(rate * tail)
    )
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(array.array("h", samples).tobytes())


def test_boundary_fills_only_missing_silence(tmp_path):
    a = tmp_path / "a.wav"
    b = tmp_path / "b.wav"
    wav(a, tail=0.2)
    wav(b, lead=0.1)
    out = v03.boundaries(
        dict(rows=[dict(wav=str(a)), dict(wav=str(b))], target_ms=550, threshold=-42)
    )
    assert out[0]["metadata"]["boundary_added_ms"] == 150
    assert out[1]["metadata"]["boundary_added_ms"] == 0
    assert v03.sha(a) != v03.sha(out[0]["wav"])
    assert v03.sha(b) == v03.sha(out[1]["wav"])
    assert (
        v03.boundaries(
            dict(
                rows=[dict(wav=str(a)), dict(wav=str(b))], target_ms=200, threshold=-42
            )
        )[0]["metadata"]["boundary_added_ms"]
        == 0
    )
    rewind = v03.boundaries(
        dict(rows=[dict(wav=str(a)), dict(wav=str(b))], target_ms=1350, threshold=-42)
    )
    assert rewind[0]["metadata"]["target_gap_ms"] == 1350
    assert rewind[0]["metadata"]["boundary_added_ms"] == 950
    assert v03.sha(b) == v03.sha(rewind[1]["wav"])


def test_resume_segments_and_only_changed_profile_is_regenerated(tmp_path, monkeypatch):
    lab, direction, tts = v03.lab_modules()
    cfg = dict(
        version="one",
        cache=str(tmp_path / "cache"),
        weights=[["fake", "hash"]],
        direction=json.loads((v03.CONFIG).read_text())["direction"],
    )
    ref = tmp_path / "ref.wav"
    wav(ref)
    monkeypatch.setattr(v03, "settings", lambda: cfg)
    monkeypatch.setattr(lab, "set_seed", lambda seed: None)
    calls = []
    fail = [True]

    def speak(model, args, chunk, dest):
        calls.append(chunk.text)
        if len(calls) == 2 and fail[0]:
            raise RuntimeError("interrupted inference")
        wav(dest, tail=0.1)

    monkeypatch.setattr(tts, "speak", speak)
    request = dict(
        input="Como funciona? A corrente atravessa a bobina.",
        reference=str(ref),
        speed=1,
        seed=42,
        direction_version="one",
        intent="explicacao",
    )
    with pytest.raises(RuntimeError, match="interrupted"):
        v03.synthesize(object(), request, tmp_path / "result.wav")
    fail[0] = False
    result = v03.synthesize(object(), request, tmp_path / "result.wav")
    assert [r["cache"] for r in result["segments"]] == [True, False]
    assert len(calls) == 3
    cfg["direction"]["pausas_ms"]["pergunta_exclamacao"] = 720
    assert all(
        r["cache"]
        for r in v03.synthesize(object(), request, tmp_path / "result.wav")["segments"]
    )
    cfg["direction"]["perfis"]["explicacao"]["exaggeration"] = 0.57
    result = v03.synthesize(object(), request, tmp_path / "result.wav")
    assert [r["cache"] for r in result["segments"]] == [True, False]
    assert not list((tmp_path / "cache").rglob("*.partial.wav"))


@pytest.mark.parametrize(
    "missing,unexpected,allowed",
    [
        (["tokenizer._mel_filters", "tokenizer.window"], [], True),
        (["encoder.weight"], [], False),
        ([], ["wrong.weight"], False),
    ],
)
def test_checkpoint_only_allows_two_generated_buffers(
    tmp_path, monkeypatch, missing, unexpected, allowed
):
    lab = v03.lab_modules()[0]

    class Decoder:
        def load_state_dict(self, state_dict, strict=True, **kwargs):
            return SimpleNamespace(missing_keys=missing, unexpected_keys=unexpected)

    class Model:
        @classmethod
        def from_local(cls, folder, device, t3_model=None):
            Decoder().load_state_dict({}, strict=True)
            return object()

    for name in [
        "chatterbox",
        "chatterbox.mtl_tts",
        "chatterbox.models",
        "chatterbox.models.s3gen",
    ]:
        monkeypatch.setitem(sys.modules, name, types.ModuleType(name))
    sys.modules["chatterbox.mtl_tts"].ChatterboxMultilingualTTS = Model
    sys.modules["chatterbox.models.s3gen"].S3Gen = Decoder
    for name in [
        "ve.pt",
        "t3_pt_br.safetensors",
        "s3gen.pt",
        "grapheme_mtl_merged_expanded_v1.json",
    ]:
        (tmp_path / name).write_bytes(b"fake")
    args = SimpleNamespace(engine="chatterbox-ptbr", model_dir=tmp_path, device="cpu")
    if allowed:
        assert lab.load_chatterbox(args) is not None
    else:
        with pytest.raises(RuntimeError, match="incompatível"):
            lab.load_chatterbox(args)


def test_supervisor_timeout_recovers_next_request(tmp_path):
    import importlib.util

    module = importlib.util.spec_from_file_location(
        "tts_service_v03", "/home/lpao/tts-lab/tts_service.py"
    )
    service = importlib.util.module_from_spec(module)
    module.loader.exec_module(service)
    worker = tmp_path / "fake.py"
    worker.write_text("""import sys, json, time, wave
print(json.dumps({'status':'ready'}), flush=True)
for line in sys.stdin:
 r=json.loads(line)
 if r.get('hang'): time.sleep(10)
 with wave.open(r['output'],'wb') as f:
  f.setnchannels(1)
  f.setsampwidth(2)
  f.setframerate(24000)
  f.writeframes(bytes([0,1])*2400)
 print(json.dumps({'status':'ok','request_id':r['request_id']}), flush=True)
""")
    supervisor = service.Supervisor(
        [sys.executable, str(worker)], startup_timeout=2, generation_timeout=0.2
    )
    try:
        with pytest.raises(service.WorkerFailure, match="timeout"):
            supervisor.generate({"hang": True})
        audio, _ = supervisor.generate({})
        assert audio[:4] == b"RIFF"
        assert supervisor.restarts == 1
    finally:
        supervisor.shutdown()


def test_v03_default_and_explicit_legacy_rollback(monkeypatch):
    monkeypatch.setattr(
        v03,
        "settings",
        lambda: dict(enabled=True, version="hash", reference="authorized"),
    )
    new = v03.voice(dict(motor="chatterbox", exaggeration=0.95))
    assert new["modelo"] == v03.MODEL and new["acelerar"] == 1
    assert "exaggeration" not in new
    assert (
        v03.voice(dict(motor="chatterbox", modelo="chatterbox-multilingual"))["modelo"]
        == "chatterbox-multilingual"
    )


def test_identical_phrases_keep_different_intents_at_renderer_boundary(tmp_path):
    import subprocess

    root = tmp_path / "machine/videos/pilot"
    root.mkdir(parents=True)
    script = dict(
        voz=dict(modelo=v03.MODEL, velocidade=1, acelerar=1, versaoModelo="test",
                 voiceDirector="voice-director-ptbr-v0.5"),
        direcaoVisual={"rewindAfter": "resultado"},
        frases=[
            dict(plano="resultado", texto="Agora sim.", intencaoVocal="explicacao"),
            dict(plano="montagem", texto="Agora sim.", intencaoVocal="alerta"),
        ],
    )
    (root / "roteiro.json").write_text(json.dumps(script))
    fixture = Path(__file__).parent / "js/ptbr-v03-render.cjs"
    subprocess.run(
        [
            "node",
            str(fixture),
            str(root),
            str(v03.VENDOR.parent.parent / "assets/ptbr-v03-render.cjs"),
        ],
        check=True,
        capture_output=True,
        text=True,
    )

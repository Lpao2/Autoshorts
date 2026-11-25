import hashlib
import json
import math
import shutil
import struct
import subprocess
import wave
from pathlib import Path

import pytest

from autoshorts.library_speech_policy import REQUIRED, gate, worker_advisory
from autoshorts.speech_alignment import write_alignment


def episode(tmp_path, signal="voice"):
    root = tmp_path / "machine/videos/episode"
    (root / "testes").mkdir(parents=True)
    wav = root / "clip.wav"
    samples = [
        0
        if signal == "silent"
        else -32768
        if signal == "clipped"
        else round(4000 * math.sin(i * 2 * math.pi * 300 / 16000))
        for i in range(16000)
    ]
    with wave.open(str(wav), "wb") as f:
        f.setparams((1, 2, 16000, 0, "NONE", "not compressed"))
        f.writeframes(struct.pack("<" + "h" * len(samples), *samples))
    if signal == "corrupt":
        wav.write_bytes(b"not audio")
    shutil.copy2(wav, root / "narracao.wav")
    digest = hashlib.sha256(wav.read_bytes()).hexdigest()
    script = {
        "voz": {"versaoModelo": "approved", "modelo": "chatterbox-ptbr-v03"},
        "frases": [{"texto": "A roda gira devagar"}],
    }
    narration = {
        "frases": [
            {
                "wav": "clip.wav",
                "engine": "chatterbox",
                "metadata": {
                    "sha256": digest,
                    "actual_engine": "chatterbox",
                    "actual_model_version": "approved",
                    "cfg": {"model": "chatterbox-ptbr-v03"},
                },
            }
        ]
    }
    speech = {
        "passed": False,
        "frases": [
            {
                "frase": 1,
                "audio": "clip.wav",
                "sha256": digest,
                "expected": "A roda gira devagar",
                "heard": "A roda nao gira",
                "duration": 1,
                "passed": False,
                "tail_check": {"passed": True},
                "content_check": {"reasons": ["NEGATION_MISMATCH"]},
                "words": [
                    {"text": "A", "start": 0.05, "end": 0.1},
                    {"text": "roda", "start": 0.1, "end": 0.4},
                    {"text": "nao", "start": 0.4, "end": 0.6},
                    {"text": "gira", "start": 0.6, "end": 0.9},
                ],
            }
        ],
    }
    for name, data in [
        ("roteiro.json", script),
        ("narracao-relatorio.json", narration),
        ("testes/qa-narracao.json", speech),
    ]:
        (root / name).write_text(json.dumps(data))
    return root, speech


def test_transcript_warning_does_not_falsify_raw_qa_and_alignment_remains_checked(
    tmp_path,
):
    root, speech = episode(tmp_path)
    raw = (root / "testes/qa-narracao.json").read_bytes()
    result = gate(root, speech, "diagnostic")
    assert result["technical"]["passed"] and not result["transcript_passed"]
    assert result["warnings"][0]["diagnostic"]["reasons"] == ["NEGATION_MISMATCH"]
    write_alignment(root, speech_policy_mode="diagnostic")
    aligned = json.loads((root / "testes/qa-alinhamento.json").read_text())
    assert aligned["alignment_passed"] and aligned["passed"] is False
    assert (root / "testes/qa-narracao.json").read_bytes() == raw
    with pytest.raises(ValueError, match="Strict"):
        gate(root, speech, "strict")
    with pytest.raises(ValueError, match="unapproved"):
        write_alignment(root)


@pytest.mark.parametrize("signal", ["silent", "clipped", "corrupt"])
def test_invalid_audio_still_blocks_in_diagnostic_mode(tmp_path, signal):
    root, speech = episode(tmp_path, signal)
    with pytest.raises((ValueError, subprocess.CalledProcessError)):
        gate(root, speech, "diagnostic")


def test_identity_and_audio_hash_are_not_diagnostic(tmp_path):
    root, speech = episode(tmp_path)
    path = root / "narracao-relatorio.json"
    metadata = json.loads(path.read_text())
    metadata["frases"][0]["metadata"]["actual_model_version"] = "unexpected"
    path.write_text(json.dumps(metadata))
    with pytest.raises(ValueError, match="identity"):
        gate(root, speech, "diagnostic")


def test_asr_end_heuristic_is_preserved_as_diagnostic_not_physical_corruption(tmp_path):
    root, speech = episode(tmp_path)
    speech["frases"][0]["tail_check"] = {
        "passed": False,
        "reason": "DETACHED_ENERGETIC_TAIL",
    }
    result = gate(root, speech, "diagnostic")
    assert result["technical"]["passed"]
    assert result["technical"]["frases"][0]["asr_tail_diagnostic"]["passed"] is False
    assert not result["transcript_passed"]


def test_delivery_envelope_cannot_hide_technical_failure_or_change_scope(
    monkeypatch, tmp_path
):
    monkeypatch.setenv("AUTOSHORTS_LIBRARY_SPEECH_QA", "diagnostic")
    root, speech = episode(tmp_path)
    quality = {
        "checks": dict.fromkeys(REQUIRED, True)
        | {"speech_content": False, "speech_in_mix": False},
        "speech_policy": gate(root, speech, "diagnostic"),
    }
    manifest = {
        "job_id": "original-" + "a" * 24,
        "topic_id": "original-" + "a" * 24,
        "worker_id": "principal",
        "pipeline": "maquina-preguica-3d",
    }
    assert worker_advisory(manifest, quality, speech)
    quality["checks"]["not_clipping"] = False
    assert not worker_advisory(manifest, quality, speech)
    quality["checks"]["not_clipping"] = True
    assert not worker_advisory(manifest | {"worker_id": "other"}, quality, speech)
    monkeypatch.setenv("AUTOSHORTS_LIBRARY_SPEECH_QA", "strict")
    assert not worker_advisory(manifest, quality, speech)


def test_real_native_alignment_accepts_timing_without_forging_transcript_approval(
    tmp_path,
):
    source = Path.home() / "Desktop/maquina-preguica-3d/motor/alinhamento.js"
    if not source.exists():
        pytest.skip("Installed native alignment adapter required")
    root, speech = episode(tmp_path)
    write_alignment(root, speech_policy_mode="diagnostic")
    motor = root.parent.parent / "motor"
    motor.mkdir()
    shutil.copy2(source, motor / "alinhamento.js")
    addon = (
        Path(__file__).resolve().parents[1]
        / "src/autoshorts/assets/library-alignment-qa.cjs"
    )
    code = """const path=require('node:path');const root=process.argv[1];
require(process.argv[2]).install(root);
const a=require(path.resolve(root,'../../motor/alinhamento.js'));
const r=a.carregar(root,'testes/qa-alinhamento.json',0,path.join(root,'clip.wav'),
  ['A','roda','gira','devagar'].map(texto=>({texto})),1,1);
if(r.length!==4||r.some(w=>!Number.isFinite(w.inicio)||w.fim>1))process.exit(2);
"""
    subprocess.run(["node", "-e", code, str(root), str(addon)], check=True)
    p = root / "testes/qa-alinhamento.json"
    data = json.loads(p.read_text())
    data["frases"][0]["words"][0]["end"] = 10
    p.write_text(json.dumps(data))
    assert (
        subprocess.run(
            ["node", "-e", code, str(root), str(addon)], capture_output=True
        ).returncode
        != 0
    )


def test_importer_accepts_diagnostic_delivery_but_never_technical_failure(
    tmp_path, monkeypatch
):
    from test_worker_delivery import bundle
    from test_youtube_publishing import configured_service

    from autoshorts.worker_delivery import checksum, import_delivery, load_manifest

    monkeypatch.setenv("AUTOSHORTS_LIBRARY_SPEECH_QA", "diagnostic")
    service, state, channel, _, video, uploader, _ = configured_service(tmp_path)
    try:
        root, speech = episode(tmp_path)
        path, manifest = bundle(tmp_path, video, channel)
        quality = manifest["quality_result"]
        quality["checks"] = dict.fromkeys(REQUIRED, True) | {
            "speech_content": False,
            "speech_in_mix": False,
        }
        quality["speech_policy"] = gate(root, speech, "diagnostic")
        manifest.update(
            job_id="original-" + "b" * 24,
            topic_id="original-" + "b" * 24,
            worker_id="principal",
        )

        def save():
            (path.parent / "qa-narracao.json").write_text(json.dumps(speech))
            (path.parent / "qa-video.json").write_text(json.dumps(quality))
            manifest["checksums"] = {
                role: checksum(path.parent / name)
                for role, name in manifest["output_files"].items()
            }
            path.write_text(json.dumps(manifest))

        save()
        assert (
            load_manifest(path)["quality_result"]["speech_policy"]["transcript_passed"]
            is False
        )
        receipt = import_delivery(path, service)
        assert receipt["status"] == "READY_FOR_REVIEW" and uploader.calls == 0
        quality["checks"]["not_clipping"] = False
        save()
        with pytest.raises(ValueError, match="Quality"):
            load_manifest(path)
        assert len(state.publications()) == 1 and uploader.calls == 0
    finally:
        state.close()


def test_mix_voice_presence_and_timing_do_not_depend_on_transcript():
    import numpy as np

    from autoshorts.library_speech_policy import mix_signal_check

    rng = np.random.default_rng(45)
    source = rng.normal(0, 0.08, 16000 * 5)
    assert mix_signal_check(source, source * 0.7 + rng.normal(0, 0.01, len(source)))[
        "passed"
    ]
    assert not mix_signal_check(source, rng.normal(0, 0.08, len(source)))["passed"]
    shifted = np.concatenate([np.zeros(16000), source])[: len(source)]
    assert not mix_signal_check(source, shifted)["passed"]


@pytest.mark.parametrize("peak,valid", [(-2, True), (0, False)])
def test_encoded_transcript_warning_never_ignores_clipping(
    tmp_path, monkeypatch, peak, valid
):
    from types import SimpleNamespace
    from autoshorts import library_production as production
    from autoshorts import library_speech_policy as policy

    monkeypatch.setenv("AUTOSHORTS_LIBRARY_SPEECH_QA", "diagnostic")
    (tmp_path / "testes").mkdir()
    video = tmp_path / "video.mp4"
    video.write_bytes(b"encoded fixture")
    (tmp_path / "narracao.wav").write_bytes(b"source fixture")
    digest = hashlib.sha256(video.read_bytes()).hexdigest()

    def run(command, **kwargs):
        if "autoshorts.mixed_speech_qa" in command:
            (tmp_path / "testes/qa-fala-mix.json").write_text(
                json.dumps({"sha256": digest, "passed": False})
            )
            return SimpleNamespace(returncode=2, stdout="", stderr="")
        return SimpleNamespace(
            returncode=0,
            stdout="",
            stderr=f"mean_volume: -20 dB\nmax_volume: {peak} dB",
        )

    monkeypatch.setattr(production.subprocess, "run", run)
    monkeypatch.setattr(policy, "narration_in_mix", lambda *a: {"passed": True})
    if valid:
        assert production.ensure_final_mix(tmp_path, video)["passed"] is False
        encoded = json.loads(
            (tmp_path / "testes/library-encoded-media.json").read_text()
        )
        assert encoded["passed"] and encoded["checks"]["speech_in_mix"] is False
    else:
        with pytest.raises(RuntimeError, match="audiovisual"):
            production.ensure_final_mix(tmp_path, video)

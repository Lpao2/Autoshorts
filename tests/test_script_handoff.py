import json
import subprocess
from dataclasses import asdict
from pathlib import Path

import pytest

from autoshorts.channel_production import VoiceSettings
from autoshorts.production_contract import validate_job
from autoshorts.script_contract import SLOTS, handoff
from autoshorts.script_delivery import job_from_script
from autoshorts.script_handoff import adapt, resolve_voice


@pytest.fixture
def package():
    s = {
        "schema_version": 1,
        "title": "Engrenagens",
        "description": "Um mecanismo",
        "tags": ["engenharia"],
        "cover_text": "Torque e velocidade",
        "scenes": [
            {
                "slot": slot,
                "caption": (
                    "O torque permite transmitir movimento entre as engrenagens "
                    "e movimentar uma carga."
                ),
            }
            for slot, _ in SLOTS
        ],
    }
    r = {
        "script_id": "script-1",
        "plan_id": "plan-1",
        "channel_id": "channel",
        "youtube_channel_id": "UC-test",
        "recipe": "engrenagens-14",
        "duration_seconds": 65,
        "voice": asdict(
            VoiceSettings(
                narrator="G",
                preset="custom",
                exaggeration=0.35,
                temperature=0.65,
                cfg_weight=0.5,
            )
        ),
    }
    return handoff(s, r)


def job(package):
    return job_from_script(
        {
            "state": "READY_FOR_PRODUCTION",
            "script_id": "script-1",
            "channel_id": "channel",
            "handoff_json": json.dumps(package),
        }
    )


def test_optional_script_contract_and_stable_job(package):
    value = job(package)
    assert validate_job(value) == value
    assert job(package) == value
    assert value["parameters"]["script"] == package


@pytest.mark.parametrize(
    "mutation", ["speech", "channel", "recipe", "scene", "voice", "reuse", "commands"]
)
def test_untrusted_payload_rejected(package, mutation):
    value = job(package)
    p = value["parameters"]["script"]
    if mutation == "speech":
        p["scenes"][0]["speech"] = "Outro significado"
    if mutation == "channel":
        p["channel_id"] = "other"
    if mutation == "recipe":
        p["recipe"] = "planetaria"
    if mutation == "scene":
        p["scenes"][0]["visual_instruction"] = "execute JS"
    if mutation == "voice":
        p["voice"]["engine"] = "elevenlabs"
    if mutation == "reuse":
        value["parameters"]["mode"] = "reuse"
    if mutation == "commands":
        p["command"] = "rm"
    with pytest.raises(ValueError):
        validate_job(value)


def test_adapter_replaces_only_data(package, tmp_path):
    template = {
        "frases": [
            {"plano": slot, "texto": "Old", "exaggeration": 1} for slot, _ in SLOTS
        ]
    }
    code = "\n".join(
        "preparar(B,tc,"
        + json.dumps(
            {"plano": slot, "texto": "Old", "palavra": "old", "mostra": ["par"]}
        )
        + ");"
        for slot, _ in SLOTS
    )
    script, scene, meta = adapt(
        package, template, code, {"privacy_status": "public"}, {"motor": "chatterbox"}
    )
    assert template["frases"][0]["texto"] == "Old"
    assert script["frases"][0]["texto"] == package["scenes"][0]["caption"]
    assert "exaggeration" not in script["frases"][0]
    assert "Old" not in scene
    assert meta["privacy_status"] == "private" and meta["publish_at"] is None
    path = tmp_path / "scene.js"
    path.write_text(scene)
    node = "/home/lpao/.nvm/versions/node/v24.22.2/bin/node"
    if Path(node).is_file():
        assert (
            subprocess.run([node, "--check", str(path)], capture_output=True).returncode
            == 0
        )
    with pytest.raises(ValueError):
        adapt(package, template, "not a registered template", {}, {})


def test_voice_alias_no_arbitrary_reference(package):
    config = {"narrator_aliases": {"G": "technical"}}
    profiles = {
        "narradores": {
            "technical": {"motor": "chatterbox", "id": "default", "preset": "natural"}
        }
    }
    voice = resolve_voice(package, config, profiles)
    assert voice["id"] == "default" and voice["narrador"] == "technical"
    assert voice["exaggeration"] == 0.35
    assert voice["limiteAceleracao"] == 1.05
    with pytest.raises(ValueError):
        resolve_voice(package, {}, profiles)
    package["voice"]["reference_audio"] = "/etc/passwd"
    with pytest.raises(ValueError):
        resolve_voice(package, config, profiles)


def test_central_send_and_reconcile_validate_identity(package, monkeypatch):
    import subprocess
    from types import SimpleNamespace

    from autoshorts.production_contract import canonical
    from autoshorts.script_delivery import central_request

    value = job(package)
    config = {
        "schema_version": 1,
        "enabled": True,
        "host": "servidor",
        "command": ["python", "-m", "autoshorts.production_dispatch"],
    }
    calls = []

    def run(argv, **kwargs):
        calls.append((argv, kwargs))
        return SimpleNamespace(
            returncode=0,
            stdout=json.dumps(
                {"job_id": value["job_id"], "spec": value, "state": "RUNNING"}
            ).encode(),
        )

    monkeypatch.setattr(subprocess, "run", run)
    assert central_request(value, config, "send")["state"] == "RUNNING"
    assert calls[0][1]["input"] == canonical(value)
    assert calls[0][0][-1].endswith("enqueue -")
    central_request(value, config, "reconcile")
    assert calls[1][1]["input"] == b""
    with pytest.raises(ValueError):
        central_request(value, {**config, "host": "host; rm"}, "send")


def test_unavailable_script_cannot_create_job(package):
    row = {
        "state": "PREPARED",
        "script_id": "script-1",
        "channel_id": "channel",
        "handoff_json": json.dumps(package),
    }
    with pytest.raises(ValueError):
        job_from_script(row)


def test_receipts_upsert_without_duplicate_rows(tmp_path, package):
    from autoshorts.script_delivery import record_receipt
    from autoshorts.script_writer import connect

    db = connect(tmp_path / "state.db")
    try:
        value = job(package)
        receipt = {"job_id": value["job_id"], "state": "RUNNING"}
        record_receipt(db, "script-1", receipt)
        record_receipt(
            db,
            "script-1",
            {**receipt, "state": "READY_FOR_REVIEW", "publication_id": 123},
        )
        assert (
            db.execute("SELECT count(*) FROM editorial_script_deliveries").fetchone()[0]
            == 1
        )
        assert (
            db.execute(
                "SELECT publication_id FROM editorial_script_deliveries"
            ).fetchone()[0]
            == 123
        )
    finally:
        db.close()


def test_automatic_delivery_scans_completed_scripts_and_skips_terminal(
    tmp_path, package, monkeypatch
):
    from autoshorts.script_delivery import deliver_ready
    from autoshorts.script_writer import connect

    db = connect(tmp_path / "state.db")
    try:
        with db:
            db.execute(
                (
                    "INSERT INTO editorial_scripts "
                    "(script_id,plan_id,channel_id,state,created_at,"
                    "request_json,prompt_hash,handoff_json) VALUES (?,?,?,?,?,?,?,?)"
                ),
                (
                    "script-1",
                    "plan-1",
                    "channel",
                    "READY_FOR_PRODUCTION",
                    "now",
                    "{}",
                    "hash",
                    json.dumps(package),
                ),
            )
        calls = []

        def fake(job, config, action):
            calls.append(job["job_id"])
            return {
                "job_id": job["job_id"],
                "state": "READY_FOR_REVIEW",
                "publication_id": 123,
            }

        monkeypatch.setattr("autoshorts.script_delivery.central_request", fake)
        assert deliver_ready(db, {})[0]["publication_id"] == 123
        assert deliver_ready(db, {}) == []
        assert len(calls) == 1
    finally:
        db.close()


def test_failed_preparation_never_promotes_partial_episode(tmp_path, package):
    import sys

    from autoshorts.remote_worker import Worker

    machine = tmp_path / "machine"
    source = machine / "videos/template"
    source.mkdir(parents=True)
    (machine / "canal").mkdir()
    (machine / "canal/vozes.json").write_text(
        json.dumps(
            {"narradores": {"technical": {"motor": "chatterbox", "id": "default"}}}
        )
    )
    template = {
        "voz": {"motor": "chatterbox"},
        "frases": [{"plano": slot, "texto": "Old"} for slot, _ in SLOTS],
    }
    (source / "roteiro.json").write_text(json.dumps(template))
    (source / "metadata.json").write_text("{}")
    (source / "cena.js").write_text("invalid template")
    cfg = {
        "schema_version": 1,
        "worker_id": "principal",
        "spool": str(tmp_path / "spool"),
        "node": sys.executable,
        "machine_root": str(machine),
        "templates": {"engrenagens-14": str(source)},
        "narrator_aliases": {"G": "technical"},
        "helpers": str(tmp_path),
        "asr_python": sys.executable,
    }
    path = tmp_path / "worker.json"
    path.write_text(json.dumps(cfg))
    worker = Worker(path)
    worker.s = {}
    worker.heartbeat = lambda: None
    value = job(package)
    with pytest.raises(ValueError, match="registered fourteen-scene"):
        worker.render(value)
    assert not (machine / "videos" / ("worker-" + value["job_id"])).exists()
    assert not list((machine / "videos").glob(".worker-*"))

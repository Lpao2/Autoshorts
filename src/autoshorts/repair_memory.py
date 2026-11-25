"""Worker memory of visually validated fixes; never learns rejected proposals."""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
import time
from pathlib import Path

from autoshorts.creative.remote.common import file_lock
from autoshorts.remote_worker import atomic


def location():
    return Path(
        os.environ.get(
            "AUTOSHORTS_REPAIR_MEMORY",
            str(Path.home() / ".local/state/autoshorts/scene-repair-memory.json"),
        )
    )


def lessons(machine):
    path = location()
    if not path.exists() or not (machine / "motor/kit.js").exists():
        return []
    digest = hashlib.sha256((machine / "motor/kit.js").read_bytes()).hexdigest()
    data = json.loads(path.read_text())
    if data.get("schema_version") != 1:
        raise ValueError("Unknown repair memory version")
    return [r for r in data["lessons"] if r["kit_sha256"] == digest][-8:]


def guidance(machine):
    result = []
    for row in reversed(lessons(machine)):
        note = dict(cause=row["cause"], fix=row["explanation"], examples=row["patches"])
        if len(json.dumps(result + [note], ensure_ascii=False).encode()) > 10000:
            continue
        result.append(note)
    return result


def promote(root, machine, *, verifier=None):
    state_path = root / "testes/automation.json"
    if not state_path.exists():
        return []
    state = json.loads(state_path.read_text())
    if (
        state.get("job_id") != root.name
        or not root.name.startswith("original-")
        or state.get("no_upload")
    ):
        return []  # Synthetic tests are not production lessons.
    path = root / "testes/codex-repair/journal.json"
    if not path.exists():
        return []
    if verifier is None:
        from autoshorts.visual_repair import assert_review

        verifier = assert_review
    verifier(root, machine)  # Fresh visual + dense evidence is mandatory.
    source = (root / "cena.js").read_text()
    proposals = []
    for entry in json.loads(path.read_text())["attempts"]:
        if entry["status"] != "VALIDATED":
            continue
        folder = path.parent / str(entry["attempt"])
        result = json.loads((folder / "response.json").read_text())
        patches = result["patches"]
        if sum(len(p["old"]) + len(p["new"]) for p in patches) > 4000:
            continue
        current = hashlib.sha256(source.encode()).hexdigest() == entry.get(
            "result_sha256"
        )
        present = all(
            p["new"] and p["new"] in source and p["old"] not in source for p in patches
        )
        if not current and not present:
            continue
        proposals.append(
            dict(
                id=hashlib.sha256(
                    (
                        hashlib.sha256(
                            (machine / "motor/kit.js").read_bytes()
                        ).hexdigest()
                        + json.dumps(patches, sort_keys=True)
                    ).encode()
                ).hexdigest(),
                cause=entry.get("cause", entry["stage"])[:700],
                explanation=result["explanation"][:700],
                patches=patches,
                kit_sha256=hashlib.sha256(
                    (machine / "motor/kit.js").read_bytes()
                ).hexdigest(),
                episode=root.name,
                validated_at=time.time(),
            )
        )
    if not proposals:
        return []
    memory = location()
    memory.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with file_lock(memory.with_suffix(".lock")):
        data = (
            json.loads(memory.read_text())
            if memory.exists()
            else dict(schema_version=1, lessons=[])
        )
        by_id = {r["id"]: r for r in data["lessons"]}
        for row in proposals:
            by_id.setdefault(row["id"], row)
        data["lessons"] = list(by_id.values())[-64:]
        atomic(memory, data)
        memory.chmod(0o600)
    ids = [r["id"] for r in proposals]
    atomic(root / "testes/repair-learning.json", dict(learned=ids))
    return ids


def reuse(root, machine, validator, *, node):
    """Try exact, unambiguous prior patches for free, then validate afresh."""
    from autoshorts.creative_episode import validate
    from autoshorts.scene_codex_repair import patch_source

    if (root / "testes/central-receipt.json").exists():
        return False
    state_file = root / "testes/automation.json"
    if state_file.exists() and json.loads(state_file.read_text()).get("receipt"):
        return False
    original = (root / "cena.js").read_text()
    source = original
    used = []
    for row in reversed(lessons(machine)):
        if all(source.count(p["old"]) == 1 for p in row["patches"]):
            try:
                source = patch_source(
                    source, dict(explanation=row["explanation"], patches=row["patches"])
                )
                used.append(row["id"])
            except ValueError:
                continue
        if len(used) >= 3:
            break
    if not used:
        return False
    area = root / "testes/known-repair" / str(time.time_ns())
    area.mkdir(parents=True)
    (area / "before.js").write_text(original)
    candidate = area / "candidate.js"
    candidate.write_text(source)
    applied = passed = False
    try:
        response = json.loads((root / "testes/model-response.json").read_text())
        validate(dict(response, scene_js=source))
        check = subprocess.run(
            [node, "--check", str(candidate)], capture_output=True, timeout=30
        )
        if check.returncode:
            return False
        if (root / "cena.js").read_text() != original:
            raise RuntimeError("Concurrent scene edit; cached repair refused")
        temporary = root / "cena.js.memory-part"
        temporary.write_text(source)
        temporary.replace(root / "cena.js")
        applied = True
        try:
            validator()
        except RuntimeError:
            if (root / "cena.js").read_text() == source:
                temporary.write_text(original)
                temporary.replace(root / "cena.js")
            (root / "testes/visual-review-evidence.json").unlink(missing_ok=True)
            atomic(area / "result.json", dict(passed=False, lessons=used))
            return False
        atomic(area / "result.json", dict(passed=True, lessons=used))
        passed = True
        return True
    except ValueError:
        return False
    finally:
        if (
            applied
            and not passed
            and (root / "cena.js").exists()
            and (root / "cena.js").read_text() == source
        ):
            temporary = root / "cena.js.memory-part"
            temporary.write_text(original)
            temporary.replace(root / "cena.js")
            (root / "testes/visual-review-evidence.json").unlink(missing_ok=True)

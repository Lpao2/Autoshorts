"""Bounded layout repairs using an opt-in channel extension; never edits motor."""

from __future__ import annotations

import hashlib
import json
import re
import shutil
from pathlib import Path

from autoshorts.remote_worker import atomic

ASSET = Path(__file__).with_name("assets") / "layout-seguro.js"


def install(machine):
    target = machine / "canal/pecas/autoshorts-layout-seguro.js"
    target.parent.mkdir(parents=True, exist_ok=True)
    data = ASSET.read_bytes()
    if not target.exists() or target.read_bytes() != data:
        tmp = target.with_suffix(".part")
        tmp.write_bytes(data)
        tmp.replace(target)
    return target


def inputs(root, machine):
    script = json.loads((root / "roteiro.json").read_text())
    script.pop("voz", None)
    script.pop("trilha", None)
    script.pop("efeitos", None)
    script.pop("audioPolicy", None)
    for phrase in script["frases"]:
        for key in [
            "seed",
            "exaggeration",
            "temperature",
            "cfg_weight",
            "preparacaoTexto",
        ]:
            phrase.pop(key, None)
    result = dict(
        scene=hashlib.sha256((root / "cena.js").read_bytes()).hexdigest(),
        script=hashlib.sha256(
            json.dumps(script, sort_keys=True, ensure_ascii=False).encode()
        ).hexdigest(),
        extension=hashlib.sha256(
            (machine / "canal/pecas/autoshorts-layout-seguro.js").read_bytes()
        ).hexdigest(),
    )
    if script.get("rewindDirector"):
        from autoshorts.rewind_policy import resolve

        compiled = resolve(root)
        result["rewind_runtime"] = hashlib.sha256(
            (machine / "canal/pecas/autoshorts-rewind-director-v1.js").read_bytes()
        ).hexdigest()
        result["rewind_timing"] = hashlib.sha256(
            json.dumps(compiled, sort_keys=True).encode()
        ).hexdigest()
    if script.get("montagemGuiada"):
        from autoshorts.assembly_policy import NAME as ASSEMBLY_NAME

        result["assembly_runtime"] = hashlib.sha256(
            (machine / "canal/pecas" / ASSEMBLY_NAME).read_bytes()
        ).hexdigest()
    if script.get("espacoSeguro"):
        from autoshorts.spatial_layout import NAME

        result["spatial_extension"] = hashlib.sha256(
            (machine / "canal/pecas" / NAME).read_bytes()
        ).hexdigest()
        from autoshorts.scene_environment import NAME as ENVIRONMENT_NAME
        from autoshorts.scene_environment import required

        if required(script):
            result["environment_extension"] = hashlib.sha256(
                (machine / "canal/pecas" / ENVIRONMENT_NAME).read_bytes()
            ).hexdigest()
    if script.get("direcaoVisual"):
        from autoshorts.visual_direction import NAME

        result["visual_direction_extension"] = hashlib.sha256(
            (machine / "canal/pecas" / NAME).read_bytes()
        ).hexdigest()
        annotations = machine / "canal/pecas/autoshorts-annotation-readability-v1.js"
        if annotations.exists():
            result["annotation_readability_extension"] = hashlib.sha256(
                annotations.read_bytes()
            ).hexdigest()
        guard = machine / "canal/pecas/autoshorts-physical-dimensions-v1.js"
        if guard.exists():
            result["physical_dimensions_extension"] = hashlib.sha256(
                guard.read_bytes()
            ).hexdigest()
    if script.get("direcaoVisual", {}).get("editing") == "motivated":
        from autoshorts import camera_editing

        result["camera_editing_policy"] = hashlib.sha256(
            Path(camera_editing.__file__).read_bytes()
        ).hexdigest()
    if script.get("direcaoVisual", {}).get("transitions") == "continuous-v1":
        from autoshorts.camera_continuity import NAME

        result["camera_continuity_extension"] = hashlib.sha256(
            (machine / "canal/pecas" / NAME).read_bytes()
        ).hexdigest()
    if script.get("direcaoVisual", {}).get("acting") == "beats":
        from autoshorts.actor_direction import NAME

        result["acting_extension"] = hashlib.sha256(
            (machine / "canal/pecas" / NAME).read_bytes()
        ).hexdigest()
        result["acting_audit"] = hashlib.sha256(
            Path(__file__).with_name("assets").joinpath("visual-audit.js").read_bytes()
        ).hexdigest()
    if script.get("bibliotecaVisual", {}).get("files"):
        actual = [
            dict(
                path=i["path"],
                sha256=hashlib.sha256(Path(i["path"]).read_bytes()).hexdigest(),
            )
            for i in script["bibliotecaVisual"]["files"]
        ]
        result["visual_library_assets"] = hashlib.sha256(
            json.dumps(actual, sort_keys=True).encode()
        ).hexdigest()
    result["subject_visibility_audit"] = hashlib.sha256(
        Path(__file__).with_name("assets").joinpath("subject-visibility.js").read_bytes()
    ).hexdigest()
    # Every approved visual review depends on this QA, even without acting="beats".
    result["dense_visual_audit"] = hashlib.sha256(
        Path(__file__).with_name("assets").joinpath("visual-audit.js").read_bytes()
    ).hexdigest()
    # The helper is separately signed: editing it invalidates old QA approvals.
    result["spatial_support_policy"] = hashlib.sha256(
        Path(__file__).with_name("assets").joinpath("spatial-support-policy.js").read_bytes()
    ).hexdigest()
    return result


def assert_review(root, machine=None):
    path = root / "testes/revisao.txt"
    code = root / "cena.js"
    if code.exists() and path.stat().st_mtime_ns < code.stat().st_mtime_ns:
        raise RuntimeError("Visual review is stale; review changed scene code again")
    report = path.read_text()
    native_passed = (
        "RESULTADO: APROVADO" in report and "RESULTADO: CORRIGIR" not in report
    )
    editorial = False
    if not native_passed:
        from autoshorts.camera_editing import acceptance

        dense = root / "testes/visual-dense.json"
        editorial = dense.exists() and bool(
            acceptance(root, json.loads(dense.read_text()))
        )
        if not editorial:
            raise RuntimeError(
                "Visual review requires corrections; see testes/revisao.txt"
            )
    evidence = root / "testes/visual-review-evidence.json"
    script_path = root / "roteiro.json"
    opted_in = (
        any(
            json.loads(script_path.read_text()).get(key)
            for key in ("layoutSeguro", "espacoSeguro")
        )
        if script_path.exists()
        else False
    )
    if (opted_in or editorial) and not evidence.exists():
        raise RuntimeError("Visual review evidence missing; review again")
    if evidence.exists():
        data = json.loads(evidence.read_text())
        machine = machine or root.parent.parent
        if editorial and not data.get("camera_editorial"):
            raise RuntimeError("Editorial camera acceptance evidence missing")
        if not data.get("passed") or data["inputs"] != inputs(root, machine):
            raise RuntimeError("Visual review inputs changed; review again")
        # For guided construction, a signed approval is not enough if dense
        # measurements are missing, changed, or no longer passing.
        script = json.loads(script_path.read_text()) if script_path.exists() else {}
        assembly_spec = script.get("montagemGuiada") or {}
        if assembly_spec.get("subject") in {"machine", "circuit"}:
            dense_path = root / "testes/visual-dense.json"
            if not dense_path.is_file():
                raise RuntimeError("Dense visual QA missing; review again")
            dense_bytes = dense_path.read_bytes()
            if data.get("dense_sha256") != hashlib.sha256(dense_bytes).hexdigest():
                raise RuntimeError("Dense visual QA changed or unsigned; review again")
            dense = json.loads(dense_bytes)
            if (
                dense.get("passed") is not True
                or (dense.get("assembly") or {}).get("passed") is not True
                or not isinstance(dense.get("subject_pixels"), list)
                or not dense["subject_pixels"]
                or not isinstance(dense.get("assembly_installation_visibility"), list)
                or not dense["assembly_installation_visibility"]
                or any(row.get("passed") is not True for row in dense["assembly_installation_visibility"])
            ):
                raise RuntimeError("Dense visual QA incomplete or failed; review again")


def enable(root, machine):
    install(machine)
    script = json.loads((root / "roteiro.json").read_text())
    if script.get("rewindDirector"):
        from autoshorts.rewind_policy import install as install_rewind

        install_rewind(machine)
    if script.get("espacoSeguro"):
        from autoshorts.spatial_layout import install as install_spatial

        install_spatial(machine)
        from autoshorts.scene_environment import (
            install as install_environment,
        )
        from autoshorts.scene_environment import (
            required,
        )

        if required(script):
            install_environment(machine)
    if script.get("direcaoVisual"):
        from autoshorts.visual_direction import install as install_direction

        install_direction(machine)
    if script.get("direcaoVisual", {}).get("transitions") == "continuous-v1":
        from autoshorts.camera_continuity import install as install_continuity

        install_continuity(machine)
    if script.get("direcaoVisual", {}).get("acting") == "beats":
        from autoshorts.actor_direction import install as install_acting

        install_acting(machine)
    previous = script.get("layoutSeguro", {})
    script["layoutSeguro"] = dict(
        version=1,
        cameraPlans=previous.get("cameraPlans", [])
        if isinstance(previous, dict)
        else [],
        objectPlans=previous.get("objectPlans", {})
        if isinstance(previous, dict)
        else {},
        cameraZoom=previous.get("cameraZoom", {}) if isinstance(previous, dict) else {},
    )
    atomic(root / "roteiro.json", script)


def repair_policy(root, extra_failures=()):
    """Repair only known camera failures. Text packing is active in every frame."""
    data = json.loads((root / "testes/cenas.json").read_text())
    script = json.loads((root / "roteiro.json").read_text())
    known = set(script["layoutSeguro"]["cameraPlans"])
    changed = []
    object_plans = script["layoutSeguro"].setdefault("objectPlans", {})
    camera_zoom = script["layoutSeguro"].setdefault("cameraZoom", {})
    scenes = list(data["cenas"])
    for failure in extra_failures:
        if any(issue["kind"] == "camera" for issue in failure["issues"]):
            scenes.append(
                dict(plano=failure["plan"], corrigir=["personagem colado na câmera"])
            )
    for scene in scenes:
        # Reframe only the named, registered object reported as clipped. Never
        # remove it from 'mostra' or suppress a validation failure.
        clipped = []
        for error in scene["corrigir"]:
            match = re.match(r"^(.+?) aparece cortad[oa] pela borda da tela", error)
            if match:
                clipped.append(match[1])
        if clipped:
            name = scene["plano"]
            objects = sorted(set(object_plans.get(name, [])) | set(clipped))
            zoom = min(2.1, camera_zoom.get(name, 0.9) + 0.4)
            if objects != object_plans.get(name) or zoom != camera_zoom.get(name):
                object_plans[name] = objects
                camera_zoom[name] = zoom
                changed.append(name)
        if any(
            "personagem colado na câmera" in e or "cabeça do personagem sai" in e
            for e in scene["corrigir"]
        ):
            name = scene["plano"]
            if not re.fullmatch(r"[a-z][a-z0-9_]{0,40}", name):
                raise ValueError("Invalid camera plan")
            if name not in known:
                changed.append(name)
                known.add(name)
    if changed:
        script["layoutSeguro"]["cameraPlans"] = sorted(known)
        atomic(root / "roteiro.json", script)
    return changed


def _local_review(
    root, machine, argv, command, *, max_repairs=2, stage="visual_review"
):
    enable(root, machine)
    records = []
    for attempt in range(max_repairs + 1):
        from autoshorts.camera_editing import acceptance, candidate, native_report

        native_paths = [
            root / "testes" / name for name in ("revisao.txt", "cenas.json")
        ]
        previous = {
            p: p.stat().st_mtime_ns if p.exists() else None for p in native_paths
        }
        try:
            command(root, stage, argv, machine)
        except RuntimeError:
            fresh = all(
                p.exists() and p.stat().st_mtime_ns != previous[p] for p in native_paths
            )
            if not fresh or native_report(root) is None:
                raise
        data = json.loads((root / "testes/cenas.json").read_text())
        failures = [
            dict(plan=s["plano"], errors=s["corrigir"])
            for s in data["cenas"]
            if s["corrigir"]
        ]
        records.append(dict(attempt=attempt, failures=failures))
        atomic(root / "testes" / (stage + "-repairs.json"), dict(attempts=records))
        try:
            # Prior evidence is replaced only after a fresh passing review.
            editorial_candidate = candidate(root)
            if native_report(root) is not None:
                audit_path = root / "testes/visual-dense.json"
                audit_path.unlink(missing_ok=True)
                try:
                    command(
                        root,
                        stage + "_dense",
                        [
                            argv[0],
                            str(ASSET.with_name("visual-audit.js")),
                            str(machine),
                            str(root),
                        ],
                        machine,
                    )
                except RuntimeError:
                    if not audit_path.exists():
                        raise
                audit = json.loads(audit_path.read_text())
                # Evidence ledger is descriptive, not an editorial approval gate.
                # It never changes the existing visual QA pass/fail decision.
                from autoshorts.editorial_evidence import build_report

                try:
                    editorial_ledger = build_report(
                        json.loads((root / "roteiro.json").read_text()),
                        audit,
                    )
                except (OSError, ValueError, TypeError, KeyError) as exc:
                    editorial_ledger = dict(
                        version="editorial-evidence-v1",
                        julgamento_editorial="INCONCLUSIVO",
                        error_type=type(exc).__name__,
                        reason=str(exc),
                    )
                atomic(root / "testes/editorial-evidence.json", editorial_ledger)
                records[-1]["dense"] = dict(
                    passed=audit["passed"],
                    frames=audit["frames"],
                    failures=audit["failures"],
                )
                atomic(
                    root / "testes" / (stage + "-repairs.json"), dict(attempts=records)
                )
                editorial_acceptance = (
                    acceptance(root, audit) if editorial_candidate else None
                )
                if audit["passed"] and (not failures or editorial_acceptance):
                    atomic(
                        root / "testes/visual-review-evidence.json",
                        dict(
                            passed=True,
                            inputs=inputs(root, machine),
                            dense_frames=audit["frames"],
                            dense_sha256=hashlib.sha256(audit_path.read_bytes()).hexdigest(),
                            camera_editorial=editorial_acceptance,
                        ),
                    )
                    assert_review(root, machine)
                    return
                failures = audit["failures"]
        except OSError:
            pass
        archive = root / "testes" / f"{stage}-attempt-{attempt}"
        archive.mkdir(exist_ok=True)
        for name in ["revisao.txt", "cenas.json", "folha.jpg"]:
            if (root / "testes" / name).exists():
                shutil.copy2(root / "testes" / name, archive / name)
        if attempt >= max_repairs or not repair_policy(
            root, failures if failures and "issues" in failures[0] else []
        ):
            break
    raise RuntimeError(
        "Visual review still requires corrections; no automatic approval"
    )


def review(root, machine, argv, command, *, max_repairs=2, stage="visual_review"):
    from autoshorts.scene_codex_repair import repair_gate

    result = repair_gate(
        root,
        machine,
        stage,
        lambda: _local_review(
            root, machine, argv, command, max_repairs=max_repairs, stage=stage
        ),
        node=argv[0],
    )
    from autoshorts.repair_memory import promote

    promote(root, machine)
    return result

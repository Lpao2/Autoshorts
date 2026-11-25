"""Keep legacy cached episodes separate from the current recurring visual standard."""

import json


class VisualStandardError(ValueError):
    pass


def issues(root, *, require_assembly=False):
    try:
        script = json.loads((root / "roteiro.json").read_text())
        selected = json.loads((root / "testes/visual-selection.json").read_text())
        source = (root / "cena.js").read_text()
    except (OSError, ValueError):
        return ["missing_visual_contract"]
    failures = []
    if require_assembly:
        assembly = script.get("montagemGuiada") or {}
        subject = assembly.get("subject")
        ready = assembly.get("version") == 1 and subject in {
            "machine",
            "circuit",
            "natural_system",
        }
        if subject in {"machine", "circuit"}:
            ready = (
                ready
                and assembly.get("mode") == "construction"
                and bool(
                    assembly.get("system_object_id")
                    and assembly.get("foundation_ids")
                    and assembly.get("mechanism_ids")
                )
            )
        if not ready:
            failures.append("legacy_editorial_format")
    if script.get("direcaoVisual", {}).get("transitions") != "continuous-v1":
        failures.append("legacy_camera")
    environment = selected.get("environment") or {}
    placement = script.get("ambienteAutoShorts") or {}
    namespace = environment.get("namespace")
    assignment = environment.get("assignment_id")
    if not namespace or not assignment:
        failures.append("missing_selected_channel_package")
    elif (
        placement.get("scenario") != "custom"
        or placement.get("package") != namespace
        or placement.get("assignment_id") != assignment
        or assignment not in script.get("bibliotecaVisual", {}).get("packages", [])
        or namespace not in source
        or not environment.get("runtime_files")
    ):
        failures.append("selected_package_not_bound_to_scene")
    if not failures:
        from autoshorts.visual_catalog import assert_bundle

        try:
            assert_bundle(selected)
        except (OSError, ValueError, KeyError, TypeError):
            failures.append("visual_assets_changed")
    return failures


def assert_current(root, *, require_assembly=False):
    failures = issues(root, require_assembly=require_assembly)
    if failures:
        raise VisualStandardError(
            "Cached episode requires a visual upgrade before recurring production: "
            + ", ".join(failures)
        )

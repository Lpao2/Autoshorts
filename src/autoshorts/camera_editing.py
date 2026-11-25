"""Reconcile exact legacy editorial heuristics with measured dense evidence."""

import json
import re

STATIC = "câmera parada:"
SAME = "mesma câmera da frase "
ACTOR = "personagem parado:"
SIMILAR = "imagem quase igual à da frase "


def native_report(root):
    """A complete fresh report is required; unknown/global errors stay blocking."""
    try:
        scenes = json.loads((root / "testes/cenas.json").read_text())["cenas"]
        errors = [e for s in scenes for e in s["corrigir"]]
        text = (root / "testes/revisao.txt").read_text()
        if (
            not errors
            and "RESULTADO: APROVADO" in text
            and "RESULTADO: CORRIGIR" not in text
        ):
            return scenes
        count = re.search(r"RESULTADO: CORRIGIR \((\d+) ", text)
        if count and int(count[1]) == len(errors) and errors:
            return scenes
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return None


def candidate(root):
    try:
        policy = json.loads((root / "roteiro.json").read_text()).get(
            "direcaoVisual", {}
        )
        if policy.get("editing") != "motivated":
            return False
        scenes = native_report(root)
        if scenes is None:
            return False
        errors = [e for s in scenes for e in s["corrigir"]]
        return bool(
            errors
            and all(
                e.startswith((STATIC, SAME, SIMILAR))
                or (policy.get("acting") == "beats" and e.startswith(ACTOR))
                for e in errors
            )
        )
    except (OSError, ValueError, KeyError, TypeError):
        return False


def _smooth_group_change(audit, previous, current):
    """A similar frame across two anchors is valid only with a checked smooth path."""
    continuity = audit.get("camera_continuity") or {}
    if continuity.get("anchored") is not True:
        return False
    try:
        if not previous.startswith("anchor_") or not current.startswith("anchor_"):
            return False
        before, after = int(previous[7:]), int(current[7:])
        if after != before + 1 or before < 0:
            return False
        boundary = continuity["groups"][after]["start"]
        return any(
            s.get("mode") == "smooth" and abs(s["at"] - boundary) < 1e-5
            for s in continuity.get("segments", [])
        ) and any(
            c.get("passed") is True and abs(c["at"] - boundary) < 1e-5
            for c in audit.get("transition_checks", [])
        )
    except (ValueError, KeyError, TypeError, IndexError):
        return False


def acceptance(root, audit):
    if (
        not candidate(root)
        or not audit.get("passed")
        or audit.get("failures")
        or audit.get("errors")
    ):
        return None
    try:
        script = json.loads((root / "roteiro.json").read_text())
        scenes = native_report(root)
        phrases = script["frases"]
        if audit.get("frames", 0) < len(scenes) * 15:
            return None
        timeline = audit.get("timeline_plans")
        if timeline is not None and [x["plan"] for x in timeline] != [
            s["plano"] for s in scenes
        ]:
            return None
        if len(scenes) < len(phrases) or len(scenes) > len(phrases) + 1:
            return None
        editing = audit["camera_editing"]
        if editing.get("version") != 1:
            return None
        plans = editing["plans"]
        acting = {a["plan"]: a for a in audit.get("acting", [])}
        visibility = {a["plan"]: a for a in audit.get("object_visibility", [])}

        def measured_at(key, index, plan, fallback):
            rows = audit.get(key, [])
            if len(rows) == len(scenes):
                row = rows[index]
                return row if row.get("plan") == plan else None
            if sum(s["plano"] == plan for s in scenes) > 1:
                return None
            return fallback.get(plan)

        accepted = []
        for i, scene in enumerate(scenes):
            tail = i == len(phrases)
            if tail:
                if not timeline or not timeline[i].get("tail"):
                    return None
                phrase = {"plano": scene["plano"], "personagemObrigatorio": False}
            else:
                phrase = phrases[i]
                if scene["plano"] != phrase["plano"]:
                    return None
            for error in scene["corrigir"]:
                if error.startswith(ACTOR):
                    measured = measured_at("acting", i, scene["plano"], acting)
                    required = phrase.get("personagemObrigatorio") is True
                    if (
                        script["direcaoVisual"].get("acting") != "beats"
                        or not measured
                        or measured.get("required") != required
                    ):
                        return None
                    if required and (
                        not measured.get("passed")
                        or measured.get("measured_joints", 0) < 1
                        or measured.get("max_angle_radians", 0) < 0.04
                    ):
                        return None
                    reason = (
                        "Atuação corporal confirmada por amostragem densa."
                        if required
                        else "Pausa permitida em plano sem atuação obrigatória; "
                        "demais verificações passaram."
                    )
                elif error.startswith((STATIC, SAME, SIMILAR)):
                    if tail:
                        reason = (
                            "Cartão final identificado na timeline; "
                            "manter o plano é uma escolha editorial."
                        )
                    else:
                        plan = plans[scene["plano"]]
                        if (
                            not isinstance(plan.get("shot"), str)
                            or not plan["shot"].strip()
                            or plan.get("intent")
                            not in {"manter", "continuar", "aproximar", "corte"}
                            or not isinstance(plan.get("reason"), str)
                            or len(plan["reason"].strip()) < 20
                        ):
                            return None
                        if not phrase.get("objetoMovel"):
                            seen = (
                                measured_at(
                                    "object_visibility", i, scene["plano"], visibility
                                )
                                or {}
                            )
                            if (
                                plan.get("hold") is not True
                                or plan["intent"] not in {"manter", "continuar"}
                                or not phrase.get("mostra")
                                or seen.get("objects") != phrase["mostra"]
                                or seen.get("samples", 0) < 7
                                or seen.get("all_visible") is not True
                            ):
                                return None
                        if error.startswith((SAME, SIMILAR)):
                            if i == 0:
                                return None
                            previous = plans[phrases[i - 1]["plano"]]["shot"]
                            if previous != plan["shot"] and not _smooth_group_change(
                                audit, previous, plan["shot"]
                            ):
                                return None
                        if error.startswith(SIMILAR):
                            from autoshorts.narrative_policy import moving_targets

                            targets = moving_targets(phrase.get("objetoMovel"))
                            motion = (
                                measured_at("object_motion", i, scene["plano"], {})
                                or {}
                            )
                            measured = motion.get("targets", {})
                            if targets and (
                                set(measured) != set(targets)
                                or any(
                                    measured[t].get("distinct_transforms", 0) < 2
                                    for t in targets
                                )
                            ):
                                return None
                        reason = plan["reason"]
                else:
                    return None
                accepted.append(
                    {"plan": scene["plano"], "issue": error, "reason": reason}
                )
        return {"version": 2, "policy": "measured-editorial-v2", "accepted": accepted}
    except (OSError, ValueError, KeyError, TypeError):
        return None


def validated_render_args(root, machine, argv):
    """Only a current complete review can supersede the legacy heuristics."""
    evidence = root / "testes/visual-review-evidence.json"
    if evidence.exists() and json.loads(evidence.read_text()).get("camera_editorial"):
        from autoshorts.visual_repair import assert_review

        assert_review(root, machine)
        return [*argv, "--sem-revisar"]
    return argv

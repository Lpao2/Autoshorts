"""Bounded local speech repair. Cache entries and every rejected attempt survive."""

from __future__ import annotations

import difflib
import json
import re
import shutil
from collections import Counter
from pathlib import Path

from autoshorts.remote_worker import atomic
from autoshorts.speech_validation import EQUIVALENCE_VERSION, words

NEGATIONS = {"nao", "nunca", "jamais", "nem", "sem"}
CONTRASTS = {
    "mais",
    "menos",
    "maior",
    "menor",
    "dobro",
    "metade",
    "aumenta",
    "diminui",
    "reduz",
    "aumentam",
    "diminuem",
    "reduzem",
}
TECHNICAL_TERMS = {
    "estercar",
    "ocular",
    "buscadora",
    "telescopio",
    "objetiva",
    "disjuntor",
    "torque",
    "ejecao",
    "injecao",
}


def _assessment(record):
    expected, heard = words(record["expected"]), words(record["heard"])
    matcher = difflib.SequenceMatcher(None, expected, heard, autojunk=False)
    missing, extra = [], []
    for kind, a, b, c, d in matcher.get_opcodes():
        if kind in ("delete", "replace"):
            missing.extend(expected[a:b])
        if kind in ("insert", "replace"):
            extra.extend(heard[c:d])
    expected_counts, heard_counts = Counter(expected), Counter(heard)
    critical = TECHNICAL_TERMS | set(record.get("critical_terms", []))
    reasons = []
    if not expected or not heard:
        reasons.append("EMPTY_TRANSCRIPT")
    if [w for w in expected if w.isdigit()] != [w for w in heard if w.isdigit()]:
        reasons.append("NUMBER_MISMATCH")
    if any(expected_counts[w] != heard_counts[w] for w in NEGATIONS):
        reasons.append("NEGATION_MISMATCH")
    if any(expected_counts[w] != heard_counts[w] for w in CONTRASTS):
        reasons.append("MEANING_CRITICAL_MISMATCH")
    if any(expected_counts[w] != heard_counts[w] for w in critical):
        reasons.append("TECHNICAL_TERM_MISMATCH")
    ratio = len(expected) or 1
    if len(missing) / ratio > 0.08 or len(extra) / ratio > 0.08:
        reasons.append("TRANSCRIPT_MISMATCH")
    tail = record.get("tail_check", {})
    if tail.get("passed") is False:
        reasons.append(tail.get("reason") or "AUDIO_TAIL_FAILED")
    elif "passed" not in tail and record.get("passed") is not True:
        reasons.append("UNVERIFIED_AUDIO")
    return dict(
        frase=record["frase"],
        missing=missing,
        extra=extra,
        passed=not reasons,
        reasons=reasons,
        equivalence_version=EQUIVALENCE_VERSION,
        coverage=sum(b.size for b in matcher.get_matching_blocks()) / ratio,
        quality_status="APPROVED" if not reasons else "REJECTED",
        action="accept"
        if not reasons
        else "regenerate_audio"
        if "DETACHED_ENERGETIC_TAIL" in reasons
        else "confirm_recognition",
    )


def fidelity(record):
    result = _assessment(record)
    from autoshorts.speech_reservations import valid_approval

    if not result["passed"] and valid_approval(record, result):
        result.update(
            passed=True,
            quality_status="APPROVED_WITH_RESERVATIONS",
            warnings=result["reasons"],
            reasons=[],
            action="accept_with_reservations",
        )
    else:
        result["quality_status"] = "APPROVED" if result["passed"] else "REJECTED"
    return result


def critical_terms(phrase):
    terms = set()
    for term in phrase.get("mostra", []):
        terms.update(w for w in words(term.replace("_", " ")) if len(w) >= 4)
    for term in re.findall(r"\*([^*]+)\*", phrase["texto"]):
        terms.update(words(term))
    return sorted(terms)


def check(root, *, accept_reservations=True):
    source = root / "testes/qa-narracao.json"
    report = json.loads(source.read_text())
    script = json.loads((root / "roteiro.json").read_text())
    for record, phrase in zip(report["frases"], script["frases"], strict=True):
        record["critical_terms"] = critical_terms(phrase)
    records = [
        (fidelity(record) if accept_reservations else _assessment(record))
        for record in report["frases"]
    ]
    for record, result in zip(report["frases"], records, strict=True):
        record["passed"] = result["passed"]
        record["content_check"] = result
    passed = len(records) == len(script["frases"]) and all(r["passed"] for r in records)
    atomic(
        root / "testes/qa-fidelity.json",
        dict(
            passed=passed,
            frases=records,
            note=(
                "Offline ASR comparison is probabilistic; "
                "not a proof of perfect fidelity."
            ),
        ),
    )
    report["passed"] = passed
    report["quality_status"] = (
        "APPROVED_WITH_RESERVATIONS"
        if passed
        and any(r["quality_status"] == "APPROVED_WITH_RESERVATIONS" for r in records)
        else "APPROVED"
        if passed
        else "REJECTED"
    )
    report["warnings"] = [r for r in records if r.get("warnings")]
    report["equivalence_version"] = EQUIVALENCE_VERSION
    atomic(source, report)
    return passed, [r["frase"] for r in records if not r["passed"]]


def repair(
    root: Path, render, qa, machine, command, *, max_repairs=3, allow_reservations=False
):
    """Retry only failed phrase seeds; completed phrase cache keys remain unchanged."""
    journal = root / "testes/speech-repairs.json"
    state = json.loads(journal.read_text()) if journal.exists() else {"attempts": []}
    while True:
        try:
            command(root, "speech_qa", qa, machine)
        except RuntimeError:
            if not (root / "testes/qa-narracao.json").exists():
                raise
        passed, failed = check(root, accept_reservations=allow_reservations)
        if passed:
            return
        if failed:
            from autoshorts.speech_confirmation import confirm

            confirm(root, failed)
            passed, failed = check(root, accept_reservations=allow_reservations)
            if passed:
                return
        # Minor differences can be accepted once an independent recognizer and
        # at least one bounded attempt exist; don't replace a good seed needlessly.
        if allow_reservations and failed and state["attempts"]:
            from autoshorts.speech_reservations import approve_minor

            approve_minor(root, failed, len(state["attempts"]))
            passed, failed = check(root, accept_reservations=True)
            if passed:
                return
        if failed and len(state["attempts"]) >= max_repairs:
            from autoshorts.speech_candidate import restore_best

            if restore_best(root, failed, allow_reservations=allow_reservations):
                command(
                    root,
                    "narration-selected-cache",
                    render + ["--so-narracao", "--sem-painel"],
                    machine,
                )
                continue
        if not failed or len(state["attempts"]) >= max_repairs:
            if allow_reservations and failed:
                from autoshorts.speech_reservations import approve_minor

                approve_minor(root, failed, len(state["attempts"]))
                passed, failed = check(root, accept_reservations=allow_reservations)
                if passed:
                    return
            report = json.loads((root / "testes/qa-narracao.json").read_text())
            blockers = []
            for index in failed:
                record = report["frases"][index - 1]
                result = _assessment(record)
                blockers.append(
                    dict(
                        frase=index,
                        sha256=record.get("sha256"),
                        reasons=result["reasons"],
                        missing=result["missing"],
                        extra=result["extra"],
                        action="pronunciation_review"
                        if "TECHNICAL_TERM_MISMATCH" in result["reasons"]
                        else result["action"],
                    )
                )
            atomic(
                root / "testes/speech-blocker.json",
                dict(
                    schema_version=1,
                    attempts=len(state["attempts"]),
                    failed=blockers,
                    automatic_approval=False,
                ),
            )
            summary = "; ".join(
                f"frase {b['frase']}: {','.join(b['missing'])} -> "
                f"{','.join(b['extra'])} ({b['action']})"
                for b in blockers
            )
            raise RuntimeError(
                "Speech fidelity failed after bounded local repairs: " + summary[:500]
            )
        n = len(state["attempts"]) + 1
        archive = root / "versoes" / f"speech-attempt-{n}"
        archive.mkdir(parents=True, exist_ok=False)
        for name in (
            "roteiro.json",
            "narracao-relatorio.json",
            "testes/qa-narracao.json",
            "testes/qa-fidelity.json",
        ):
            shutil.copy2(root / name, archive / Path(name).name)
        script = json.loads((root / "roteiro.json").read_text())
        script["voz"].pop("alinhamento", None)
        for index in failed:
            phrase = script["frases"][index - 1]
            phrase["seed"] = int(phrase.get("seed", script["voz"].get("seed", 42))) + 1
            if n == 3:
                # Final local fallback: clearer technical diction, same voice reference.
                phrase.update(exaggeration=0.75, temperature=0.5, cfg_weight=0.7)
        # Persist the repair budget before synthesis.
        state["attempts"].append(dict(number=n, phrases=failed))
        atomic(journal, state)
        atomic(root / "roteiro.json", script)
        command(
            root,
            f"narration-repair-{n}",
            render + ["--so-narracao", "--sem-painel"],
            machine,
        )

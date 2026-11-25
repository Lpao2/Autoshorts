"""Bounded, auditable acceptance of small ASR/diction differences after retries."""

from __future__ import annotations

import difflib
import hashlib
import json
import re
from pathlib import Path

from autoshorts.remote_worker import atomic
from autoshorts.speech_validation import words

HARD_FAILURES = {
    "NUMBER_MISMATCH",
    "NEGATION_MISMATCH",
    "MEANING_CRITICAL_MISMATCH",
    "EMPTY_TRANSCRIPT",
    "UNVERIFIED_AUDIO",
    "DETACHED_ENERGETIC_TAIL",
    "MISSING_WORD_TIMESTAMPS",
    "AUDIO_TAIL_FAILED",
}
ARTICLES = {"a", "o", "as", "os"}
# A named technical variant, not unrestricted fuzzy acceptance of technical nouns.
TECHNICAL_VARIANTS = {("buscadora", "buscador")}


def eligible(record, assessment):
    from autoshorts.creative_speech import TECHNICAL_TERMS

    if (
        assessment["passed"]
        or set(assessment["reasons"]) & HARD_FAILURES
        or set(assessment["reasons"])
        - {"TECHNICAL_TERM_MISMATCH", "TRANSCRIPT_MISMATCH"}
    ):
        return False
    if record.get("tail_check", {}).get("passed") is not True:
        return False
    if assessment["coverage"] < 0.80:
        return False
    expected, heard = words(record["expected"]), words(record["heard"])
    critical = TECHNICAL_TERMS | set(record.get("critical_terms", []))
    changes = 0
    for kind, a, b, c, d in difflib.SequenceMatcher(
        None, expected, heard, autojunk=False
    ).get_opcodes():
        left, right = expected[a:b], heard[c:d]
        if kind == "equal":
            continue
        if kind == "replace" and len(left) == len(right):
            for x, y in zip(left, right, strict=True):
                if x in critical or y in critical:
                    if (x, y) not in TECHNICAL_VARIANTS and (
                        y,
                        x,
                    ) not in TECHNICAL_VARIANTS:
                        return False
                elif not (
                    {x, y} <= ARTICLES
                    or difflib.SequenceMatcher(None, x, y).ratio() >= 0.85
                ):
                    return False
                changes += 1
        elif kind in {"insert", "delete"} and set(left + right) <= ARTICLES:
            changes += len(left + right)
        else:
            return False  # No omitted content words or extra speech.
    return 0 < changes <= 2


def _fingerprint(text):
    return hashlib.sha256(text.encode()).hexdigest()


def valid_approval(record, assessment):
    approval = record.get("reservation_approval", {})
    return (
        approval.get("schema_version") == 1
        and approval.get("policy") == "bounded-approximation-v1"
        and approval.get("audio_sha256") == record.get("sha256")
        and approval.get("expected_sha256") == _fingerprint(record["expected"])
        and approval.get("heard_sha256") == _fingerprint(record["heard"])
        and approval.get("attempts", 0) >= 1
        and eligible(record, assessment)
    )


def approve_minor(root: Path, failed, attempts):
    from autoshorts.creative_speech import fidelity

    if attempts < 1:
        return []
    path = root / "testes/qa-narracao.json"
    report = json.loads(path.read_text())
    approved = []
    for index in failed:
        record = report["frases"][index - 1]
        sha = record.get("sha256", "")
        if not re.fullmatch(r"[a-f0-9]{64}", sha):
            continue
        audio = root / record["audio"]
        if hashlib.sha256(audio.read_bytes()).hexdigest() != sha:
            continue
        evidence = [p for p in (root / "testes").glob(f"asr-medium*{sha}.json")]
        if not any(
            json.loads(p.read_text()).get("verification_model")
            == "faster-whisper-medium-int8"
            for p in evidence
        ):
            continue  # Requires independent local recognition to have been tried.
        assessment = fidelity(record)
        if not eligible(record, assessment):
            continue
        record["reservation_approval"] = dict(
            schema_version=1,
            policy="bounded-approximation-v1",
            attempts=attempts,
            audio_sha256=sha,
            expected_sha256=_fingerprint(record["expected"]),
            heard_sha256=_fingerprint(record["heard"]),
            reasons=assessment["reasons"],
            evidence=[p.name for p in evidence],
            status="APPROVED_WITH_RESERVATIONS",
        )
        approved.append(index)
    atomic(path, report)
    return approved

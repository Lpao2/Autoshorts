"""Auditable acceptance of bounded mixed-ASR differences, never bad source speech."""

import hashlib
import json
import math
from collections import Counter

from autoshorts.remote_worker import atomic
from autoshorts.speech_validation import words


def accept_mixed_reservations(root):
    path = root / "testes/qa-fala-mix.json"
    try:
        report = json.loads(path.read_text())
        raw = json.loads((root / "testes/qa-narracao.json").read_text())
        fidelity = json.loads((root / "testes/qa-fidelity.json").read_text())
        script = json.loads((root / "roteiro.json").read_text())
        if not raw.get("passed") or not fidelity.get("passed"):
            return False
        if (
            report.get("sha256")
            != hashlib.sha256((root / "video.mp4").read_bytes()).hexdigest()
        ):
            return False
        if report.get("global_coverage", 0) < 0.90:
            return False
        records = report.get("phrases", report.get("frases", []))
        if not len(records) == len(raw["frases"]) == len(script["frases"]):
            return False
        total = sum(len(words(r["expected"])) for r in records)
        if not total or any(
            not math.isfinite(r.get("coverage", -1)) or not 0 <= r["coverage"] <= 1
            for r in records
        ):
            return False
        if (
            sum(r["coverage"] * len(words(r["expected"])) for r in records) / total
            < 0.90
        ):
            return False
        for r, q, s in zip(records, raw["frases"], script["frases"], strict=True):
            if words(r["expected"]) != words(s["texto"]) or words(
                q["expected"]
            ) != words(s["texto"]):
                return False
        for q in raw["frases"]:
            if not q.get("passed") or not q.get("tail_check", {}).get("passed"):
                return False
            if (
                hashlib.sha256((root / q["audio"]).read_bytes()).hexdigest()
                != q["sha256"]
            ):
                return False
        failed = [r for r in records if not r.get("passed")]
        if not 1 <= len(failed) <= 2:
            return False
        for r in failed:
            if r.get("coverage", 0) < 0.60:
                return False
            a, b = words(r["expected"]), words(r["heard"])
            if [w for w in a if w.isdigit()] != [w for w in b if w.isdigit()]:
                return False
            important = {
                "nao",
                "nunca",
                "jamais",
                "nem",
                "sem",
                "mais",
                "menos",
                "maior",
                "menor",
                "dobro",
                "metade",
                "aumenta",
                "diminui",
            }
            if Counter(w for w in a if w in important) != Counter(
                w for w in b if w in important
            ):
                return False
        report.update(
            raw_passed=False,
            passed=True,
            quality_status="APPROVED_WITH_RESERVATIONS",
            acceptance_policy="bounded-mixed-asr-v1",
            warnings=failed,
        )
        atomic(path, report)
        return True
    except (OSError, ValueError, KeyError, TypeError):
        return False

"""Map approved spoken equivalents to unchanged caption tokens, outside the motor."""

from __future__ import annotations

import copy
import hashlib
import json
import math
from pathlib import Path

from autoshorts.remote_worker import atomic
from autoshorts.speech_validation import EQUIVALENCE_VERSION, units


def _timed_units(items):
    normalized = units(items)
    by_source = {}
    for index, unit in enumerate(normalized):
        for source in unit["sources"]:
            by_source.setdefault(source, []).append(index)
    for index, unit in enumerate(normalized):
        if len(unit["sources"]) > 1:
            unit.update(
                start=items[unit["sources"][0]]["start"],
                end=items[unit["sources"][-1]]["end"],
            )
        else:
            source = unit["sources"][0]
            group = by_source[source]
            weights = [max(1, len(normalized[i]["text"])) for i in group]
            position = group.index(index)
            start, end = items[source]["start"], items[source]["end"]
            unit.update(
                start=start + (end - start) * sum(weights[:position]) / sum(weights),
                end=start + (end - start) * sum(weights[: position + 1]) / sum(weights),
            )
    return normalized


def align_caption(caption, observed, duration):
    if not math.isfinite(duration) or duration <= 0 or not observed:
        raise ValueError("Missing valid speech timing")
    previous = 0.0
    for word in observed:
        start, end = word["start"], word["end"]
        if (
            not math.isfinite(start)
            or not math.isfinite(end)
            or not 0 <= start <= end <= duration + 0.05
            or start < previous - 0.05
        ):
            raise ValueError("Invalid ASR word timing")
        previous = start
    caption_items = [{"text": text} for text in caption.replace("*", "").split()]
    expected = units(caption_items)
    heard = _timed_units(observed)
    n, m = len(expected), len(heard)
    if not n or not m:
        raise ValueError("Empty alignment")
    # Levenshtein mapping is restricted to already-approved speech. It never
    # decides fidelity or edits a transcript to make it pass.
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        dp[i][0] = i
    for j in range(m + 1):
        dp[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            cost = expected[i - 1]["text"] != heard[j - 1]["text"]
            dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    matched = [None] * n
    i, j = n, m
    while i or j:
        if (
            i
            and j
            and dp[i][j]
            == dp[i - 1][j - 1] + (expected[i - 1]["text"] != heard[j - 1]["text"])
        ):
            matched[i - 1] = (heard[j - 1]["start"], heard[j - 1]["end"])
            i -= 1
            j -= 1
        elif i and dp[i][j] == dp[i - 1][j] + 1:
            i -= 1
        else:
            j -= 1
    for k in range(n):
        if matched[k] is not None:
            continue
        end = k
        while end < n and matched[end] is None:
            end += 1
        start_time = matched[k - 1][1] if k else 0
        stop = matched[end][0] if end < n else duration
        for position in range(k, end):
            matched[position] = (
                start_time + (stop - start_time) * (position - k) / (end - k),
                start_time + (stop - start_time) * (position - k + 1) / (end - k),
            )
    groups = [[] for _ in caption_items]
    for unit, timing in zip(expected, matched, strict=True):
        sources = unit["sources"]
        weights = [max(1, len(caption_items[k]["text"])) for k in sources]
        for index, source in enumerate(sources):
            start, end = timing
            a = start + (end - start) * sum(weights[:index]) / sum(weights)
            b = start + (end - start) * sum(weights[: index + 1]) / sum(weights)
            groups[source].append((a, b))
    result = []
    last = 0.0
    for item, group in zip(caption_items, groups, strict=True):
        start = min(t[0] for t in group) if group else last
        end = max(t[1] for t in group) if group else start
        start = max(last, min(duration, start))
        end = max(start, min(duration, end))
        result.append(
            dict(
                text=item["text"],
                start=start,
                end=end,
                source="caption_alignment",
                estimated=True,
            )
        )
        last = end
    return result


def write_alignment(root: Path, *, speech_policy_mode="strict"):
    from autoshorts.creative_speech import fidelity

    report = json.loads((root / "testes/qa-narracao.json").read_text())
    script = json.loads((root / "roteiro.json").read_text())
    narration = json.loads((root / "narracao-relatorio.json").read_text())
    if speech_policy_mode not in {"strict", "diagnostic"}:
        raise ValueError("Unknown speech alignment policy")
    if speech_policy_mode == "diagnostic":
        from autoshorts.library_speech_policy import gate

        gate(root, report, speech_policy_mode)
    if (not report.get("passed") and speech_policy_mode == "strict") or not len(
        report["frases"]
    ) == len(script["frases"]) == len(narration["frases"]):
        raise ValueError("Cannot align unapproved/incomplete narration")
    output = copy.deepcopy(report)
    for record, phrase, audio in zip(
        output["frases"], script["frases"], narration["frases"], strict=True
    ):
        if (
            (not fidelity(record)["passed"] and speech_policy_mode == "strict")
            or record["expected"] != phrase["texto"].replace("*", "")
            or hashlib.sha256((root / audio["wav"]).read_bytes()).hexdigest()
            != record["sha256"]
        ):
            raise ValueError("Speech approval is stale")
        record["asr_words"] = copy.deepcopy(record["words"])
        preparation = audio.get("preparacao") or {}
        alignment_text = (
            preparation["texto_voz"] if preparation.get("alterado") else phrase["texto"]
        )
        record["alignment_text"] = alignment_text
        record["words"] = align_caption(
            alignment_text, record["asr_words"], record["duration"]
        )
        record["alignment_passed"] = True
    output.update(
        kind="caption-alignment",
        equivalence_version=EQUIVALENCE_VERSION,
        speech_policy_mode=speech_policy_mode,
        transcript_passed=report["passed"],
        alignment_passed=True,
    )
    atomic(root / "testes/qa-alinhamento.json", output)
    return "testes/qa-alinhamento.json"


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Align approved speech to original captions"
    )
    parser.add_argument("episode", type=Path)
    print(write_alignment(parser.parse_args().episode))

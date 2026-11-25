"""Distinguish the renderer's declared closing card from spoken phrases."""

import math


def is_closing_tail(timeline, index, script=None):
    try:
        script = script if script is not None else timeline["roteiro"]
        phrases = timeline["frases"]
        if index != len(script["frases"]) or len(phrases) != index + 1 or index < 1:
            return False
        phrase, closing = phrases[index], script["cauda"]
        seconds, start, end, total = (
            closing["segundos"],
            phrase["inicio"],
            phrase["fim"],
            timeline["total"],
        )
        return (
            all(
                type(v) in (int, float) and math.isfinite(v)
                for v in (seconds, start, end, total)
            )
            and 0 <= seconds <= 5
            and start >= phrases[index - 1]["fim"]
            and abs(end - total) <= 1e-6
            and abs(end - start - seconds) <= 1e-6
            and phrase["plano"] == closing["plano"]
            and phrase.get("texto") == ""
            and phrase.get("palavras") == []
        )
    except (KeyError, TypeError, IndexError):
        return False

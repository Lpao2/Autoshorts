"""Words the narrator voice really gets wrong, learned from the episodes' own speech checks.

Every narration goes through a first recognizer; a phrase it rejects goes to a second, larger one
(speech_confirmation, faster-whisper medium). Only words that the second recognizer also misses count
here: the first one alone mishears a lot ("esteira", "cocção" were said right in the 09/12 pilot), so
its rejections are not evidence that the voice failed. The list grows by itself with every episode
and goes to the planner, the writer and the reviewer, who replace these words or, for a part's own
name, give it a short sentence of its own.
"""

from __future__ import annotations

import json
import unicodedata
from collections import Counter
from pathlib import Path

# Small words the recognizers drop or merge ("a alavanca" -> "ala avlanca"): not the voice's fault
# to fix by vocabulary, and replacing them would make the text worse.
FUNCTION_WORDS = frozenset(
    "a o e os as um uma de do da dos das no na nos nas em ao aos por pra pro que com se sem esse essa este "
    "esta isso mais mas ele ela eles elas seu sua ja so nao ha ser ver ve".split()
)
LIMIT = 40


def _plain(word: str) -> str:
    text = unicodedata.normalize("NFD", word.lower())
    return "".join(c for c in text if c.isalnum() and not unicodedata.combining(c))


def _spelled(expected: str, plain: str) -> str | None:
    """The word as the script wrote it (with accents), for a normalized word the check reported."""
    for token in expected.split():
        if _plain(token) == plain:
            return token.strip(".,!?;:\"'()“”").lower()
    return None


def learn(videos: Path, limit: int = LIMIT) -> list[str]:
    """Words the voice often gets wrong for how often it says them; worst first, each audio counted once.

    A common word that failed once in a hundred phrases ("encaixa") is the recognizer's slip, not the
    voice's: a word stays only if it failed in at least a quarter of the phrases that used it, and either
    failed twice or is rare (said at most twice)."""
    failed, used, spelled, seen = Counter(), Counter(), {}, set()
    for path in sorted(Path(videos).glob("*/testes/asr-medium-v*.json")):
        try:
            record = json.loads(path.read_text())
        except (OSError, ValueError):
            continue
        # One malformed or legacy report must not stop the planning: skip it, keep the rest.
        check = record.get("content_check") if isinstance(record, dict) else None
        missing = check.get("missing") if isinstance(check, dict) else None
        sha = record.get("sha256") if isinstance(record, dict) else None
        if not isinstance(sha, str) or not isinstance(missing, list) or record.get("passed") is not False or sha in seen:
            continue
        seen.add(sha)
        for plain in {m for m in missing if isinstance(m, str)}:
            if len(plain) < 3 or plain in FUNCTION_WORDS or any(c.isdigit() for c in plain):
                continue
            word = _spelled(str(record.get("expected") or ""), plain)
            if word:
                failed[plain] += 1
                spelled.setdefault(plain, word)
    for path in Path(videos).glob("*/testes/qa-narracao.json"):
        try:
            phrases = json.loads(path.read_text()).get("frases") or []
        except (OSError, ValueError, AttributeError):
            continue
        for phrase in phrases if isinstance(phrases, list) else []:
            if isinstance(phrase, dict):
                used.update({_plain(t) for t in str(phrase.get("expected") or "").split()} & failed.keys())
    rate = {w: n / max(used[w], n) for w, n in failed.items()}
    kept = [w for w, n in failed.items() if rate[w] >= 0.25 and (n >= 2 or used[w] <= 2)]
    kept.sort(key=lambda w: (-rate[w], -failed[w], w))
    return [spelled[w] for w in kept[:limit]]


def found(text: str, words) -> list[str]:
    """Which of the hard words a text uses."""
    wanted = {_plain(w): w for w in words}
    return sorted({wanted[_plain(t)] for t in str(text).split() if _plain(t) in wanted})

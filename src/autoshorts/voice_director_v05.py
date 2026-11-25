"""Voice Director PT-BR v0.5 — integracao inicial.

Conservative contextual blocks. No inferred word timestamps or intra-block edits:
the two manually aligned edits in stage 11 cannot safely be located in new audio.
"""

from __future__ import annotations

import re

VERSION = "voice-director-ptbr-v0.5"


def enabled(cfg):
    policy = cfg.get("voice_director", {})
    if policy.get("enabled", False) and policy.get("version") != VERSION:
        raise ValueError("Unknown Voice Director version")
    if type(policy.get("enabled", False)) is not bool:
        raise ValueError("Voice Director enabled must be boolean")
    if policy.get("enabled"):
        if policy.get("internal_pause_edits") is not False:
            raise ValueError("Unaligned internal pause editing is unsupported")
        if (
            type(policy.get("short_lead_words")) is not int
            or not 1 <= policy["short_lead_words"] <= 30
        ):
            raise ValueError("Invalid contextual block limit")
        expected = {
            "pergunta",
            "resposta",
            "periodo",
            "contraste",
            "conclusao",
            "conectivo_introdutorio",
            "continuidade",
        }
        targets = policy.get("pause_targets_ms", {})
        if set(targets) != expected or any(
            type(v) is not int or not 0 <= v <= 710 for v in targets.values()
        ):
            raise ValueError("Invalid contextual pause targets")
        if targets["continuidade"] or targets["conectivo_introdutorio"]:
            raise ValueError("Internal contextual edits require verified alignment")
        approved = dict(
            exaggeration=0.56,
            temperature=0.8,
            cfg_weight=0.45,
            repetition_penalty=1.2,
            min_p=0.05,
            top_p=1.0,
        )
        if policy.get("params") != approved:
            raise ValueError("Voice Director v0.5 requires approved vocal parameters")
    return policy.get("enabled", False)


def transition(left, right):
    """Classify only explicit textual cues; ordinary commas remain continuity."""
    if left.rstrip().endswith("?"):
        return "resposta"
    if right.rstrip().endswith("?"):
        return "pergunta"
    if re.match(r"(?i)^(mas\b|porém\b|no entanto\b)", right):
        return "contraste"
    if re.match(r"(?i)^(sem esse cuidado\b|no fim,|por fim,|em resumo,)", right):
        return "conclusao"
    if left.rstrip().endswith((".", "!")):
        return "periodo"
    if re.search(r"(?i)(?:^|[.!?]\s+)(no fim|por fim|em resumo),$", left.rstrip()):
        return "conectivo_introdutorio"
    return "continuidade"


def plan(text, cfg, chunk_type):
    policy = cfg["voice_director"]
    sentences = [
        s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s.strip()
    ]
    blocks = []
    for sentence in sentences:
        # Preserve a short contextual lead with its explanation. Isolate questions,
        # contrast and conclusion; never split on commas, colons or decimal points.
        if (
            blocks
            and (
                transition(blocks[-1], sentence) == "periodo"
                or (
                    transition("", blocks[-1]) == "conclusao"
                    and transition("", sentence) == "conclusao"
                )
            )
            and len(blocks[-1].split()) < policy["short_lead_words"]
            and len(re.findall(r"[.!?](?:\s|$)", blocks[-1])) == 1
            and not blocks[-1].endswith(("?", "!"))
        ):
            blocks[-1] += " " + sentence
        else:
            blocks.append(sentence)
    if not blocks or " ".join(blocks) != " ".join(text.split()):
        raise ValueError("Voice Director changed synthesis text")
    chunks = [chunk_type(b, None, "explicacao", dict(policy["params"])) for b in blocks]
    kinds = [transition(a, b) for a, b in zip(blocks, blocks[1:], strict=False)]
    return chunks, [policy["pause_targets_ms"][k] for k in kinds], kinds

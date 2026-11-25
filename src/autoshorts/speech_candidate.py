"""Reuse a verified better seed instead of losing it to the final retry."""

import copy
import hashlib
import json

from autoshorts.remote_worker import atomic

VOICE_KEYS = ("seed", "exaggeration", "temperature", "cfg_weight")


def restore_best(root, failed, *, allow_reservations):
    from autoshorts.creative_speech import _assessment, critical_terms
    from autoshorts.speech_reservations import eligible

    state_path = root / "testes/automation.json"
    if state_path.exists() and json.loads(state_path.read_text()).get("receipt"):
        return False
    history_path = root / "testes/speech-selected-candidates.json"
    history = (
        json.loads(history_path.read_text())
        if history_path.exists()
        else {"selections": []}
    )
    tried = {row["sha256"] for row in history["selections"]}
    qa_path = root / "testes/qa-narracao.json"
    current = json.loads(qa_path.read_text())
    script = json.loads((root / "roteiro.json").read_text())
    choices = []
    for index in failed:
        phrase = script["frases"][index - 1]
        candidates = []
        for folder in sorted(root.glob("versoes/speech-attempt-*")):
            try:
                saved_script = json.loads((folder / "roteiro.json").read_text())
                saved_phrase = saved_script["frases"][index - 1]
                record = copy.deepcopy(
                    json.loads((folder / "qa-narracao.json").read_text())["frases"][
                        index - 1
                    ]
                )
                if saved_phrase["texto"] != phrase["texto"] or record[
                    "expected"
                ] != phrase["texto"].replace("*", ""):
                    continue
                audio = root / record["audio"]
                digest = hashlib.sha256(audio.read_bytes()).hexdigest()
                if (
                    digest in tried
                    or digest != record["sha256"]
                    or digest == current["frases"][index - 1].get("sha256")
                ):
                    continue
                record["critical_terms"] = critical_terms(phrase)
                assessment = _assessment(record)
                # Independent recognition must match bytes/text, not only filename.
                confirmed = False
                for p in (root / "testes").glob(f"asr-medium*{digest}.json"):
                    proof = json.loads(p.read_text())
                    if (
                        proof.get("sha256") == digest
                        and proof.get("expected") == record["expected"]
                        and proof.get("verification_model")
                        == "faster-whisper-medium-int8"
                    ):
                        confirmed = True
                if not confirmed or not (
                    assessment["passed"]
                    or allow_reservations
                    and eligible(record, assessment)
                ):
                    continue
                candidates.append(
                    (
                        assessment["passed"],
                        assessment["coverage"],
                        folder,
                        saved_phrase,
                        record,
                    )
                )
            except (OSError, ValueError, KeyError, IndexError, TypeError):
                continue
        if candidates:
            best = max(candidates, key=lambda c: (c[0], c[1]))
            _, _, folder, saved_phrase, record = best
            for key in VOICE_KEYS:
                phrase.pop(key, None)
                if key in saved_phrase:
                    phrase[key] = saved_phrase[key]
            choices.append(
                dict(frase=index, archive=str(folder), sha256=record["sha256"])
            )
    if choices:
        script["voz"].pop("alinhamento", None)
        atomic(root / "roteiro.json", script)
        atomic(
            root / "testes/speech-selected-candidates.json",
            dict(selections=history["selections"] + choices),
        )
    return bool(choices)

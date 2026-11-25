"""Offline speech QA with cached recognition and versioned content checks."""

import argparse
import copy
import difflib
import hashlib
import json
import time
from pathlib import Path

from autoshorts.creative_speech import critical_terms, fidelity
from autoshorts.speech_tail import check_record
from autoshorts.speech_validation import words


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("episode", type=Path)
    args = parser.parse_args()
    start = time.monotonic()
    model = None
    output = args.episode / "testes" / "qa-narracao.json"
    try:
        previous = {
            r["sha256"]: r
            for r in json.loads(output.read_text())["frases"]
            if r.get("words") and r.get("heard")
        }
    except (OSError, ValueError, KeyError):
        previous = {}
    script = json.loads((args.episode / "roteiro.json").read_text())
    records = []
    deadline = time.monotonic() + 1800
    for index, phrase in enumerate(script["frases"]):
        while True:
            try:
                report = json.loads(
                    (args.episode / "narracao-relatorio.json").read_text()
                )
                entry = report["frases"][index]
                break
            except (OSError, ValueError, IndexError):
                if time.monotonic() > deadline:
                    raise RuntimeError(
                        "Generation did not finish within QA deadline"
                    ) from None
                time.sleep(2)
        audio = args.episode / entry["wav"]
        audio_hash = hashlib.sha256(audio.read_bytes()).hexdigest()
        if audio_hash in previous and previous[audio_hash]["expected"] == phrase[
            "texto"
        ].replace("*", ""):
            cached = check_record(copy.deepcopy(previous[audio_hash]), audio)
            cached["frase"] = index + 1
            cached["audio"] = entry["wav"]
            cached["critical_terms"] = critical_terms(phrase)
            expected_end, heard_end = words(cached["expected"]), words(cached["heard"])
            cached["ending"] = bool(
                expected_end
                and heard_end
                and difflib.SequenceMatcher(
                    None, expected_end[-1], heard_end[-1]
                ).ratio()
                >= 0.7
            )
            cached["content_check"] = fidelity(cached)
            cached["passed"] = cached["content_check"]["passed"]
            cached["coverage"] = cached["content_check"]["coverage"]
            records.append(cached)
            print(
                json.dumps(
                    dict(frase=index + 1, qa_cache=True, passed=records[-1]["passed"])
                ),
                flush=True,
            )
            continue
        if model is None:
            from faster_whisper import WhisperModel

            model = WhisperModel(
                "small",
                device="cpu",
                compute_type="int8",
                cpu_threads=2,
                local_files_only=True,
            )
        segments, info = model.transcribe(
            str(audio),
            language="pt",
            word_timestamps=True,
            vad_filter=False,
            beam_size=5,
            condition_on_previous_text=False,
        )
        segments = list(segments)
        heard = " ".join(s.text for s in segments).strip()
        expected = phrase["texto"].replace("*", "")
        expected_words = words(expected)
        heard_words = words(heard)
        matcher = difflib.SequenceMatcher(
            None, expected_words, heard_words, autojunk=False
        )
        matched = sum(block.size for block in matcher.get_matching_blocks())
        coverage = matched / len(expected_words)
        ending = bool(
            heard_words
            and difflib.SequenceMatcher(
                None, expected_words[-1], heard_words[-1]
            ).ratio()
            >= 0.7
        )
        beginning = bool(set(expected_words[:2]) & set(heard_words[:3]))
        record = dict(
            frase=index + 1,
            expected=expected,
            heard=heard,
            coverage=coverage,
            beginning=beginning,
            ending=ending,
            passed=coverage >= 0.75 and ending and beginning,
            duration=entry["metadata"]["duration"],
            audio=entry["wav"],
            sha256=hashlib.sha256(audio.read_bytes()).hexdigest(),
            words=[
                dict(
                    text=w.word.strip(),
                    start=w.start,
                    end=w.end,
                    probability=w.probability,
                )
                for s in segments
                for w in (s.words or [])
            ],
        )
        record = check_record(record, audio)
        record["critical_terms"] = critical_terms(phrase)
        record["content_check"] = fidelity(record)
        record["passed"] = record["content_check"]["passed"]
        record["coverage"] = record["content_check"]["coverage"]
        records.append(record)
        output = args.episode / "testes" / "qa-narracao.json"
        partial = output.with_suffix(".part")
        partial.write_text(
            json.dumps(
                dict(
                    model="faster-whisper-small-int8",
                    elapsed=time.monotonic() - start,
                    frases=records,
                    passed=len(records) == len(script["frases"])
                    and all(r["passed"] for r in records),
                ),
                ensure_ascii=False,
                indent=2,
            )
        )
        partial.replace(output)
        print(
            json.dumps(
                {
                    k: record[k]
                    for k in [
                        "frase",
                        "coverage",
                        "beginning",
                        "ending",
                        "passed",
                        "heard",
                    ]
                },
                ensure_ascii=False,
            ),
            flush=True,
        )
    output.write_text(
        json.dumps(
            dict(
                model="faster-whisper-small-int8",
                elapsed=time.monotonic() - start,
                frases=records,
                passed=len(records) == len(script["frases"])
                and all(r["passed"] for r in records),
            ),
            ensure_ascii=False,
            indent=2,
        )
    )
    raise SystemExit(0 if all(r["passed"] for r in records) else 2)


if __name__ == "__main__":
    main()

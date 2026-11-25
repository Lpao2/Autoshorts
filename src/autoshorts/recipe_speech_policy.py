"""Temporary review-only transcript policy; raw Whisper evidence is never rewritten."""
import argparse, hashlib, json, math, subprocess, time
from pathlib import Path
POLICY = "transcript-advisory-review-v1"
ALLOWED = {"TECHNICAL_TERM_MISMATCH", "TRANSCRIPT_MISMATCH"}

def decision(speech):
    rows = speech.get("frases")
    if not isinstance(rows, list) or len(rows) != 4 or type(speech.get("passed")) is not bool:
        return False
    for i, row in enumerate(rows, 1):
        if not isinstance(row, dict) or row.get("frase") != i or type(row.get("passed")) is not bool:
            return False
        if row.get("beginning") is not True or row.get("ending") is not True or row.get("tail_check", {}).get("passed") is not True:
            return False
        if row["passed"] is False:
            reasons = row.get("content_check", {}).get("reasons")
            if not isinstance(reasons, list) or not reasons or not all(isinstance(r, str) and r in ALLOWED for r in reasons):
                return False
    return speech["passed"] == all(r["passed"] for r in rows)

def gate(work, py, helper):
    target=work/"testes/qa-narracao.json"
    if target.is_symlink(): raise ValueError("Relatório simbólico")
    before=target.stat().st_mtime_ns if target.exists() else -1
    run=subprocess.run([py,str(helper),str(work)], check=False)
    if run.returncode not in (0,1,2) or not target.is_file() or target.stat().st_mtime_ns == before:
        raise ValueError("Whisper não concluiu com relatório novo")
    speech=json.loads(target.read_text()); narration=json.loads((work/"narracao-relatorio.json").read_text()); script=json.loads((work/"roteiro.json").read_text())
    if not decision(speech) or len(narration["frases"])!=4 or len(script["frases"])!=4 or (run.returncode==0) != speech["passed"]:
        raise ValueError("Falha técnica ou não coberta pela política temporária")
    for q,f,s in zip(speech["frases"],narration["frases"],script["frases"]):
        path=(work/f["wav"]).resolve(strict=True)
        if not path.is_relative_to(work.resolve()) or not path.is_file() or f.get("engine")!="chatterbox" or q.get("expected")!=s["texto"].replace("*", "") or hashlib.sha256(path.read_bytes()).hexdigest()!=q.get("sha256") or q["sha256"]!=f["metadata"]["sha256"]:
            raise ValueError("Relatório de fala não corresponde ao áudio atual")
    print(json.dumps({"policy":POLICY,"whisper_passed":speech["passed"],"manual_review_required":True},ensure_ascii=False))

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("work",type=Path);p.add_argument("python");p.add_argument("helper",type=Path);a=p.parse_args();gate(a.work,a.python,a.helper)

REQUIRED_CHECKS = frozenset(['vertical_1080x1920', 'video_and_audio', 'duration_matches_timeline', 'shorts_duration', 'declared_phrase_count', 'all_chatterbox', 'speech_content', 'cache_integrity', 'speech_qa_current', 'timeline_words', 'timeline_text', 'speech_present_in_final_mix', 'cover_present', 'music_mixed', 'effects_mixed', 'mix_duration', 'effects_registered', 'full_decode', 'no_black_gaps', 'audible_audio', 'not_clipping'])

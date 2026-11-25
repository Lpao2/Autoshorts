import copy
import json
import subprocess
from pathlib import Path

import pytest

from autoshorts.creative_video import valid_timeline_words
from autoshorts.timeline_contract import is_closing_tail


def timeline(plan="ending", seconds=0):
    return dict(
        total=2.18 + seconds,
        roteiro=dict(
            frases=[dict(plano="ending")], cauda=dict(plano=plan, segundos=seconds)
        ),
        frases=[
            dict(
                plano="ending",
                texto="Uma frase.",
                inicio=0.15,
                fim=2,
                palavras=[dict(inicio=0.15, fim=2)],
            ),
            dict(plano=plan, texto="", inicio=2.18, fim=2.18 + seconds, palavras=[]),
        ],
    )


@pytest.mark.parametrize("plan", ["cartao", "ending"])
@pytest.mark.parametrize("seconds", [0, 0.8])
def test_declared_closing_card_is_not_a_spoken_phrase(plan, seconds):
    value = timeline(plan, seconds)
    assert is_closing_tail(value, 1)
    assert valid_timeline_words(value)
    assert not is_closing_tail(value, 0)


@pytest.mark.parametrize(
    "problem",
    ["words", "text", "missing_declaration", "duration", "plan", "extra", "overlap"],
)
def test_closing_exception_cannot_hide_bad_speech_or_unverified_markers(problem):
    value = timeline()
    if problem == "words":
        value["frases"][-1]["palavras"] = [dict(inicio=2.18, fim=3)]
    elif problem == "text":
        value["frases"][-1]["texto"] = "Fala cortada"
    elif problem == "missing_declaration":
        value["roteiro"].pop("cauda")
    elif problem == "duration":
        value["roteiro"]["cauda"]["segundos"] = 0.8
    elif problem == "plan":
        value["frases"][-1]["plano"] = "wrong"
    elif problem == "extra":
        value["frases"].append(copy.deepcopy(value["frases"][-1]))
    else:
        value["frases"][0]["fim"] = 2.3
    assert not is_closing_tail(value, len(value["frases"]) - 1)
    assert not valid_timeline_words(value)


def test_word_outside_real_phrase_is_still_rejected():
    value = timeline(seconds=0.8)
    value["frases"][0]["palavras"][0]["fim"] = 2.2
    assert not valid_timeline_words(value)


def test_python_and_real_js_contracts_agree():
    values = [timeline(p, d) for p in ("cartao", "ending") for d in (0, 0.8)]
    invalid = timeline()
    invalid["roteiro"].pop("cauda")
    values.append(invalid)
    asset = Path(__file__).parents[1] / "src/autoshorts/assets/camera-continuity.js"
    result = subprocess.run(
        [
            "node",
            "-e",
            "const {closingTail}=require(process.argv[1]);"
            "const v=JSON.parse(require('fs').readFileSync(0,'utf8'));"
            "console.log(JSON.stringify(v.map(t=>t.frases.map((_,i)=>closingTail(t,i)))));",
            str(asset),
        ],
        input=json.dumps(values),
        text=True,
        capture_output=True,
        check=True,
    )
    assert json.loads(result.stdout) == [
        [is_closing_tail(v, i) for i in range(len(v["frases"]))] for v in values
    ]

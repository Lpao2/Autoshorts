import copy
import json
import subprocess
import wave
from pathlib import Path

import numpy as np
import pytest

from autoshorts.rewind_media import mix
from autoshorts.rewind_policy import bundle_scene, compile_timeline, validate


def fixture():
    checkpoints = [
        dict(id="base", time=1.0, state=dict(column=False, brace=False)),
        dict(id="column", time=4.0, state=dict(column=True, brace=False)),
    ]
    events = []
    for i, (at, cp, reveal, persist, state) in enumerate(
        [
            ("one", "base", ["column"], [], dict(column=False, brace=False)),
            ("two", "column", ["brace"], ["column"], dict(column=True, brace=False)),
        ]
    ):
        events.append(
            dict(
                id=str(i),
                type="causal_branch",
                reason="Comparar causa e consequência com nova peça",
                checkpoint=cp,
                at=dict(plano=at, word="voltar"),
                duration=1.4,
                pre_state=state,
                post_state=copy.deepcopy(checkpoints[i]["state"]),
                reveal=reveal,
                persist=persist,
                visible_actions=["Mostrar nova solução"],
                camera=dict(during="hold"),
                audio=dict(kind="original_synthetic", gain=0.18),
            )
        )
    tl = dict(
        total=35,
        frases=[
            dict(
                plano="one",
                inicio=7,
                fim=12,
                palavras=[dict(texto="voltar", inicio=8, fim=8.5)],
            ),
            dict(
                plano="two",
                inicio=22,
                fim=28,
                palavras=[dict(texto="voltar", inicio=24, fim=24.5)],
            ),
        ],
    )
    return dict(version=1, checkpoints=checkpoints, events=events), tl


def test_optional_and_immutable_contract():
    assert validate(None) is None
    assert compile_timeline(None, {}) is None
    assert bundle_scene("old source", None) == "old source"
    c, t = fixture()
    before = copy.deepcopy(c)
    r = compile_timeline(c, t, content_end=30)
    assert c == before
    assert r["events"][1]["checkpoint_state"]["column"] is True
    assert r["events"][1]["from"] == pytest.approx(24 - (9.4 - 1))


@pytest.mark.parametrize(
    "kind", ["duration", "persistence", "audio", "cue", "overlap", "post_state"]
)
def test_reject_invalid_or_unlicensed_storyboard(kind):
    c, t = fixture()
    if kind == "duration":
        c["events"][0]["duration"] = 1.6
    if kind == "persistence":
        c["checkpoints"][1]["state"]["column"] = False
        c["events"][1]["post_state"]["column"] = False
    if kind == "audio":
        c["events"][0]["audio"]["kind"] = "private_reference"
    if kind == "cue":
        t["frases"][0]["palavras"] = []
    if kind == "overlap":
        t["frases"][1].update(
            inicio=8, fim=12, palavras=[dict(texto="voltar", inicio=8.5)]
        )
    if kind == "post_state":
        c["events"][1]["post_state"] = {}
    with pytest.raises(ValueError):
        compile_timeline(c, t, content_end=30)


def test_educational_replay_has_no_new_solution():
    c, t = fixture()
    c["events"] = c["events"][:1]
    c["events"][0].update(type="educational_replay", reveal=[])
    assert compile_timeline(c, t)["events"][0]["type"] == "educational_replay"


def test_runtime_is_seekable_and_continuous(tmp_path):
    c, t = fixture()
    compiled = compile_timeline(c, t)
    p = tmp_path / "compiled.json"
    p.write_text(json.dumps(compiled))

    asset = (
        Path(__file__).resolve().parents[1] / "src/autoshorts/assets/rewind-director.js"
    )
    subprocess.run(
        [
            "node",
            str(Path(__file__).parent / "js/rewind_director.cjs"),
            str(asset),
            str(p),
        ],
        check=True,
    )


def test_original_scratch_changes_only_declared_intervals(tmp_path):
    src = tmp_path / "voice.wav"
    out = tmp_path / "mix.wav"
    rate = 8000
    voice = (np.sin(np.arange(rate * 3) * 0.09) * 10000).astype("<i2")
    with wave.open(str(src), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(voice.tobytes())
    compiled = dict(
        events=[
            dict(
                id="one",
                start=1,
                end=2.4,
                audio=dict(kind="original_synthetic", gain=0.18),
            )
        ]
    )
    result = mix(src, out, compiled)
    with wave.open(str(out), "rb") as w:
        samples = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2")
    assert np.array_equal(samples[:rate], voice[:rate])
    assert np.array_equal(samples[round(2.4 * rate) :], voice[round(2.4 * rate) :])
    assert not np.array_equal(samples[rate : 2 * rate], voice[rate : 2 * rate])
    assert result["peak"] < 1 and result["duration"] == 3
    other = tmp_path / "copy.wav"
    mix(src, other, None)
    assert src.read_bytes() == other.read_bytes()


def test_production_runtime_matches_python(tmp_path):
    contract, timeline = fixture()
    timeline["roteiro"] = {
        "frases": [{"plano": "one"}, {"plano": "two"}, {"plano": "cta"}]
    }
    timeline["frases"].append(dict(plano="cta", inicio=30, fim=35, palavras=[]))
    expected = compile_timeline(contract, timeline, content_end=30)
    runtime = (
        Path(__file__).resolve().parents[1] / "src/autoshorts/assets/rewind-director.js"
    )
    actual = subprocess.run(
        [
            "node",
            "-e",
            "const a=require(process.argv[1]);"
            "console.log(JSON.stringify(a.compile(JSON.parse(process.argv[2]),"
            "JSON.parse(process.argv[3]))))",
            str(runtime),
            json.dumps(contract),
            json.dumps(timeline),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    assert json.loads(actual.stdout) == expected
    root = tmp_path
    (root / "testes").mkdir()
    (root / "roteiro.json").write_text(
        json.dumps(dict(rewindDirector=contract, frases=timeline["roteiro"]["frases"]))
    )
    (root / "timeline.json").write_text(json.dumps(timeline))
    from autoshorts.rewind_policy import resolve

    assert resolve(root) == expected
    assert json.loads((root / "testes/rewind-resolved.json").read_text()) == expected

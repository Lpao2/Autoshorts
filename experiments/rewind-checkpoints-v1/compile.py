"""Resolve this rehearsal against actual spoken word boundaries."""

import json
from pathlib import Path
from autoshorts.rewind_policy import compile_timeline, bundle_scene
from autoshorts.rewind_media import mix

root = Path.home() / "Desktop/maquina-preguica-3d/videos/lab-rewind-causal-v1-20261110"
tl = json.loads((root / "timeline.json").read_text())
phrases = {p["plano"]: p for p in tl["frases"]}


def cue(plan, word):
    import unicodedata

    normal = lambda s: "".join(
        c
        for c in unicodedata.normalize("NFD", s.lower())
        if c.isalpha() and not unicodedata.combining(c)
    )
    return next(
        w["inicio"]
        for w in phrases[plan]["palavras"]
        if normal(w["texto"]) == normal(word)
    )


first = cue("volta_apoio", "voltar")
cp0 = max(0, cue("tentativa", "caixa") - 0.8)
first_end = first + 1.4
cp1 = phrases["tentativa_lateral"]["inicio"] - (first_end - cp0) - 0.25
checkpoints = [
    dict(id="antes_carga", time=cp0, state=dict(column=False, brace=False, load=False)),
    dict(id="apoio_pronto", time=cp1, state=dict(column=True, brace=False, load=True)),
]
events = []
for id, plan, word, checkpoint, reveal, persist, pre in [
    (
        "retorno1",
        "volta_apoio",
        "voltar",
        "antes_carga",
        ["column"],
        [],
        dict(column=False, brace=False, load=True),
    ),
    (
        "retorno2",
        "volta_diagonal",
        "novo",
        "apoio_pronto",
        ["brace"],
        ["column"],
        dict(column=True, brace=False, load=True),
    ),
]:
    target = next(c["state"] for c in checkpoints if c["id"] == checkpoint)
    events.append(
        dict(
            id=id,
            type="causal_branch",
            reason="Voltar à decisão para comparar uma solução com a consequência anterior.",
            checkpoint=checkpoint,
            at=dict(plano=plan, word=word),
            duration=1.4,
            pre_state=pre,
            post_state=target,
            reveal=reveal,
            persist=persist,
            visible_actions=[
                "Retirar a consequência, preservar a solução anterior e introduzir a nova peça"
            ],
            camera=dict(during="hold"),
            audio=dict(kind="original_synthetic", gain=0.18),
            overlay=dict(desaturate=0.72, static=0.035, icon="rewind"),
        )
    )
contract = dict(version=1, checkpoints=checkpoints, events=events)
compiled = compile_timeline(contract, tl, content_end=phrases["convite"]["inicio"])
(root / "rewind-storyboard.json").write_text(
    json.dumps(contract, ensure_ascii=False, indent=2)
)
(root / "testes/rewind-resolved.json").write_text(
    json.dumps(compiled, ensure_ascii=False, indent=2)
)
scene = Path("experiments/rewind-checkpoints-v1/scene.js").read_text()
(root / "cena.js").write_text(bundle_scene(scene, compiled))
result = mix(root / "narracao.wav", root / "narracao-rewind.wav", compiled)
(root / "testes/rewind-audio.json").write_text(json.dumps(result, indent=2))
print(
    json.dumps(
        dict(
            duration=tl["total"],
            content_seconds=phrases["convite"]["inicio"],
            events=[
                {k: e[k] for k in ["id", "start", "end", "from", "to"]}
                for e in compiled["events"]
            ],
        ),
        ensure_ascii=False,
    )
)

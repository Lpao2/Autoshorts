"""Add the presenter-to-mechanism handoff to the compiled native scene."""
from pathlib import Path


def instrument(scene, *, version=1, staged_preview=False):
    runtime_version = 3 if version in (4, 5) else version
    helper = f"window.AutoShortsPresenterHookV{runtime_version}"
    brand = " window.LOGO=P.logo||null;card=K.cartaoSeguir(P.handle||P.channelName);"
    frame = " room.frame(K.camera);"
    prepare = "tl,shots,poses,targets.ator,V,K.camera"
    if runtime_version == 3:
        prepare = "tl,shots,poses,targets,V,K.camera,b.targets,adapter,P.openingProof"
    if version in (4, 5):
        prepare += ",P.openingQuestion,head"
    changes = (
        (brand, f" {helper}.prepare({prepare});\n" + brand),
        (frame, f" {helper}.apply(i,x,cover,V,K.camera);\n" + frame),
    )
    for before, after in changes:
        if scene.count(before) != 1:
            raise ValueError("Presenter hook executor anchor changed")
        scene = scene.replace(before, after, 1)
    assets = Path(__file__).with_name("assets")
    runtime = (assets / f"library-presenter-hook-v{runtime_version}.js").read_text()
    if runtime_version == 3 and staged_preview:
        for before, after in (
            ("const shot = shots.find(s => s.target === proof?.target && s.camera === proof?.camera)",
             "const shot = shots.find(s => s.action === proof.action)\n"
             "   || shots.find(s => s.target === proof.target && s.camera === proof.camera)"),
            ("   const midpoint = (shot.st + shot.end) / 2;\n"
             "   const start = Math.max(shot.st, Math.min(Math.max(cue - .22, midpoint), shot.end - 1.85));",
             "   const start = Math.max(shot.st, Math.min(cue + .04, shot.end - .55));"),
        ):
            if runtime.count(before) != 1:
                raise ValueError("Staged opening anchor changed")
            runtime = runtime.replace(before, after, 1)
    if version in (4, 5):
        # Add the new composition only for new builds. Archived v3 scenes
        # still compile byte-for-byte from the original handoff assets.
        for before, after in (
            ("adapter, proof) {", "adapter, proof, question, head) {\n"
             "  const portrait = firstFrame.prepare(question, head, visual, camera);"),
            (" const handoff = window.AutoShortsPresenterHookV2;",
             " const handoff = window.AutoShortsPresenterHookV2;\n"
             " const firstFrame = window.AutoShortsFirstFrameV1;"),
            ("targets.ator, visual, camera);", "targets.ator, visual, camera, portrait);"),
            ("joint || visual.planPose(camera, [targets.ator], {\n"
             "   direction: [.03, .04, 1], rect: [.35, .34, .94, .66], fov: 37, maxDistance: 250,\n"
             "  })", "joint || portrait"),
            ("rect: [.06, .14, .94, .64]", "rect: [.06, .24, .94, .65]"),
            ("getSize(new T.Vector2()).y >= .20", "getSize(new T.Vector2()).y >= .30"),
            ("left:6%;top:11%;width:50%", "left:7%;top:25%;width:42%"),
            ("panel.width = panelWidth;",
             "panel.className = 'autoshorts-opening-preview';\n  panel.width = panelWidth;"),
            ("const hook = window.AUTOSHORTS_HOOK_FRAME;",
             "const hook = window.AUTOSHORTS_HOOK_FRAME;\n  firstFrame.apply(time, hook, cover);"),
        ):
            if runtime.count(before) != 1:
                raise ValueError("First frame composition anchor changed")
            runtime = runtime.replace(before, after, 1)
        if version == 5:
            for before, after in (
                ("shots.find(s => s.target === proof?.target && s.camera === proof?.camera)",
                 "shots.find(s => s.id === proof?.id)"),
                ("const joint = movingAtStart(parts[shot.target], adapter, shots[0])\n"
                 "   && sharedPose(camera, visual, targets.ator, subject);",
                 "const joint = null;"),
                ("   const midpoint = (shot.st + shot.end) / 2;\n"
                 "   const start = Math.max(shot.st, Math.min(Math.max(cue - .22, midpoint), shot.end - 1.85));",
                 "   const at = window.AUTOSHORTS_ASSEMBLY_CUES?.[shot.action] ?? cue;\n"
                 "   const start = Math.max(shot.st, Math.min(at - .30, shot.end - .55));"),
            ):
                if runtime.count(before) != 1:
                    raise ValueError("Opening result preview anchor changed")
                runtime = runtime.replace(before, after, 1)
        runtime = (assets / "library-first-frame-v1.js").read_text() + "\n;\n" + runtime
    if runtime_version == 3:
        handoff = (assets / "library-presenter-hook-v2.js").read_text()
        for before, after in (
            ("actorBox, visual, camera) {", "actorBox, visual, camera, openingPose) {"),
            ("const from = reveal === 0 ?", "const from = openingPose ?? (reveal === 0 ?"),
            (
                "}) : poses[0].from;",
                "}) : poses[0].from);",
            ),
        ):
            if handoff.count(before) != 1:
                raise ValueError("Presenter handoff anchor changed")
            handoff = handoff.replace(before, after, 1)
        if version == 5:
            handoff = handoff.replace(
                "shots.findIndex(shot => ['detalhe', 'conjunto'].includes(shot.camera))",
                "shots.findIndex(shot => shot.action === 'resultado')", 1,
            )
        runtime = handoff + "\n;\n" + runtime
    return runtime + "\n;\n" + scene

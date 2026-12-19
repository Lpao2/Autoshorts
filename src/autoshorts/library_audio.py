"""Use the known original soundtrack and time additional effects to actions."""

import json
import re
from pathlib import Path

from .library_archive import sha

SOUNDTRACK = {
    "path": "motor/sons/trilha.wav",
    "sha256": "84fc5fe5f313ea238060b77b0e8d7334f945c5a43a2aff47facb3a9750be9d83",
    "source": "motor/sintetizar-sons.js",
    "provenance": "motor/sons/ORIGEM.md",
    "origin": "local_synthesis",
}


def configure_music(script, machine):
    """Check the exact file the native mixer will choose at t=0."""
    from .audio_remix import DEFAULT_MUSIC

    path = Path(machine) / SOUNDTRACK["path"]
    try:
        tracks = sorted(p for p in path.parent.iterdir()
                        if re.fullmatch(r"trilha(?:-\d+)?\.(?:wav|mp3|ogg)", p.name))
        verified = bool(tracks and tracks[0] == path and sha(path.read_bytes()) == SOUNDTRACK["sha256"])
    except OSError:
        verified = False
    if verified:
        script["trilha"] = DEFAULT_MUSIC.copy()
        return SOUNDTRACK.copy()
    script.pop("trilha", None)
    return None


def verify_music_mix(episode, soundtrack):
    mix = json.loads((Path(episode) / "testes/mix-relatorio.json").read_text())
    expected = {key: soundtrack[key] for key in ("path", "sha256")} if soundtrack else None
    if mix["music"] != expected:
        raise ValueError("Native mix does not match the admitted soundtrack")


def with_action_sounds(source):
    anchor = "  const rules = [\n"
    evidence = "        const evidence = text(cue.word + ' ' + cue.label);"
    condition = "&& !rule.exclude?.test(evidence) && (!rule.context || rule.context.test(context)));"
    for token in (anchor, evidence, condition):
        if source.count(token) != 1:
            raise ValueError("Physical sound anchor changed")
    return source.replace(anchor, anchor + r"""    {
      targets: /\b(ferramenta|buril|fresa|broca|serra)\b/,
      words: /\b(toca|encosta|arranca|corta|cavacos?)\b/,
      context: /\b(metal|cavacos?|usinag\w*|cort\w*)\b/,
      actionWord: true,
      clips: [['metal', 0, .72], ['range', .09, .49, .8]],
    },
    {
      targets: /\b(cilindro|atuador|pistao|trem|roda|haste)\b/,
      words: /\b(recolhe\w*|estende\w*|dobra\w*)\b/,
      context: /\b(rodas?|trem de pouso|pressao|hidraulic\w*|atuador)\b/,
      actionWord: true,
      clips: [['range', 0, .53, .65]],
    },
""", 1).replace(evidence, evidence + "\n        const actionWord = text(cue.word);", 1).replace(
        condition,
        "&& (!rule.actionWord || rule.words.test(actionWord))\n"
        "          && !rule.exclude?.test(evidence) && (!rule.context || rule.context.test(context)));",
        1,
    )


# Trilha composta por episódio (piloto aprovado pelo usuário em 19/12: preferiu a
# versão B). Liga só com o arquivo abaixo; sem ele, a trilha fixa continua.
EPISODE_MUSIC_SWITCH = Path.home() / ".config/autoshorts/trilha-episodio.on"
EPISODE_MUSIC_GAIN = 0.15  # com o abaixamento do render.js fica ~11 dB abaixo da voz


def compose_episode_music(script, episode, machine, *, switch=None):
    """Compose this episode's soundtrack from its timeline; None keeps the fixed track.

    Writes motor/sons/ep_<sha12>.ogg (content-addressed, so a rerun reuses it),
    points script["trilha"] at it and returns the admission that verify_music_mix
    will hold the native mix to.
    """
    import hashlib
    import subprocess
    import tempfile

    switch = EPISODE_MUSIC_SWITCH if switch is None else Path(switch)
    if not switch.exists():
        return None
    try:
        from .episode_score import VERSION, compose, write_wav

        timeline = json.loads((Path(episode) / "timeline.json").read_text())
        seed = str(script.get("arroba") or Path(episode).name)
        audio, meta = compose(timeline, seed)
        sounds = Path(machine) / "motor/sons"
        with tempfile.TemporaryDirectory() as tmp:
            wav = Path(tmp) / "score.wav"
            write_wav(wav, audio)
            name = "ep_" + hashlib.sha256(wav.read_bytes()).hexdigest()[:12]
            target = sounds / (name + ".ogg")
            if not target.is_file():
                part = sounds / ("." + name + ".part.ogg")
                subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-v", "error", "-i", str(wav),
                                "-c:a", "libvorbis", "-q:a", "6", str(part)], check=True, timeout=300)
                part.replace(target)
        script["trilha"] = {"arquivo": name, "ganho": EPISODE_MUSIC_GAIN}
        return {
            "path": f"motor/sons/{name}.ogg",
            "sha256": sha(target.read_bytes()),
            "origin": "episode_score",
            "score_version": VERSION,
            "bpm": meta["bpm"],
            "key_offset": meta["key_offset"],
        }
    except Exception as error:  # noqa: BLE001 - a música nunca bloqueia o episódio
        print(f"Trilha do episódio indisponível, mantendo a fixa: {error}", flush=True)
        return None

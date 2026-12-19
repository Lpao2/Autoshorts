import json
import re
import shutil
from pathlib import Path

import pytest

from autoshorts import episode_score, library_audio

REAL = Path.home() / "Desktop/maquina-preguica-3d/videos/original-64ee05bbaede91aceb9266c7/timeline.json"


def tiny_timeline():
    def frase(plano, a, b):
        return {"plano": plano, "inicio": a, "fim": b, "palavras": []}
    return {
        "total": 30.0,
        "frases": [frase("gancho", 0.1, 5.9), frase("falha_1", 6.0, 11.9), frase("conserto_1", 12.0, 19.9),
                   frase("virada", 20.0, 23.9), frase("fecho", 24.0, 28.9), frase("cta", 29.0, 30.0)],
        "sons": [{"nome": "congela", "em": 10.5}, {"nome": "m2-encaixe", "em": 13.0}, {"nome": "brilho", "em": 25.0}],
    }


def test_plan_follows_story_events():
    plan = {s["plano"]: s for s in episode_score.plan(tiny_timeline())}
    assert plan["falha_1"]["freeze"] == 10.5
    assert plan["conserto_1"]["downbeat"] == 13.0
    assert plan["fecho"]["sparkles"] == [25.0]


def test_music_stops_at_freeze_and_hits_on_snap():
    audio, meta = episode_score.compose(tiny_timeline(), "@canal")
    sr = episode_score.SR
    rms = lambda a, b: float(abs(audio[int(a * sr):int(b * sr)]).mean())
    assert rms(10.6, 11.9) == 0.0            # mudo depois do congela
    assert rms(13.0, 13.15) > 3 * rms(12.6, 12.95)  # ataque no encaixe
    assert rms(23.7, 23.98) == 0.0           # respiro antes do fecho
    assert audio.shape[0] == int(30.0 * sr) and abs(audio).max() < 1.0


def test_same_channel_same_identity_other_channel_differs():
    a = episode_score.compose(tiny_timeline(), "@lente")[1]
    b = episode_score.compose(tiny_timeline(), "@lente")[1]
    assert (a["bpm"], a["key_offset"]) == (b["bpm"], b["key_offset"])
    seen = {(episode_score.compose(tiny_timeline(), f"@c{i}")[1]["bpm"]) for i in range(8)}
    assert len(seen) > 1


def make_episode(tmp_path, timeline):
    episode, machine = tmp_path / "ep", tmp_path / "machine"
    episode.mkdir()
    (machine / "motor/sons").mkdir(parents=True)
    (episode / "timeline.json").write_text(json.dumps(timeline))
    return episode, machine


def test_switch_off_keeps_fixed_track(tmp_path):
    episode, machine = make_episode(tmp_path, tiny_timeline())
    script = {"trilha": {"arquivo": "trilha", "ganho": 0.15}}
    assert library_audio.compose_episode_music(script, episode, machine, switch=tmp_path / "off") is None
    assert script["trilha"]["arquivo"] == "trilha"
    assert list((machine / "motor/sons").iterdir()) == []


def test_switch_on_writes_admitted_track_render_can_find(tmp_path):
    episode, machine = make_episode(tmp_path, tiny_timeline())
    switch = tmp_path / "on"
    switch.touch()
    script = {"arroba": "@lente", "trilha": {"arquivo": "trilha", "ganho": 0.15}}
    admission = library_audio.compose_episode_music(script, episode, machine, switch=switch)
    name = script["trilha"]["arquivo"]
    path = machine / admission["path"]
    assert path.is_file() and admission["sha256"] == library_audio.sha(path.read_bytes())
    # render.js arquivoSom: tira extensão e um sufixo -N; o nome tem que sobreviver intacto
    assert re.sub(r"-\d+$", "", path.stem) == name and re.fullmatch(r"[A-Za-z0-9_-]+", name)
    assert script["trilha"]["ganho"] == library_audio.EPISODE_MUSIC_GAIN
    # rodar de novo reaproveita o mesmo arquivo
    again = {"arroba": "@lente"}
    assert library_audio.compose_episode_music(again, episode, machine, switch=switch)["path"] == admission["path"]
    # a checagem do mix continua exigindo exatamente esse arquivo
    (episode / "testes").mkdir()
    (episode / "testes/mix-relatorio.json").write_text(json.dumps({"music": {"path": admission["path"], "sha256": admission["sha256"]}}))
    library_audio.verify_music_mix(episode, admission)
    (episode / "testes/mix-relatorio.json").write_text(json.dumps({"music": {"path": "motor/sons/trilha.wav", "sha256": "x"}}))
    with pytest.raises(ValueError):
        library_audio.verify_music_mix(episode, admission)


def test_failure_falls_back_to_fixed_track(tmp_path):
    episode, machine = make_episode(tmp_path, {"total": 10})  # timeline sem frases
    switch = tmp_path / "on"
    switch.touch()
    script = {"trilha": {"arquivo": "trilha", "ganho": 0.15}}
    assert library_audio.compose_episode_music(script, episode, machine, switch=switch) is None
    assert script["trilha"]["arquivo"] == "trilha"


@pytest.mark.skipif(not REAL.is_file(), reason="episódio real indisponível")
def test_real_episode_timeline(tmp_path):
    episode, machine = make_episode(tmp_path, json.loads(REAL.read_text()))
    switch = tmp_path / "on"
    switch.touch()
    admission = library_audio.compose_episode_music({"arroba": "@lente"}, episode, machine, switch=switch)
    assert admission and (machine / admission["path"]).stat().st_size < 6_000_000

import json
from copy import deepcopy

from autoshorts.closing_policy import CHANNEL_THEMES, apply


def profile(slug):
    channels = json.loads(CHANNEL_THEMES.read_text())["channels"]
    return {"channel_id": next(k for k, v in channels.items() if v["slug"] == slug)}


def test_measured_cta_keeps_the_payoff_and_is_idempotent():
    script = {
        "encerramento": {"tema": "instalações elétricas"},
        "frases": [{"plano": "resposta", "texto": "O disjuntor protege os fios."}],
    }
    plan = "Fala: O disjuntor protege os fios."
    channel = profile("casa-em-corte")
    updated = apply(script, plan, profile=channel)
    assert script["frases"][-1]["texto"].startswith("O disjuntor protege os fios.")
    assert "sobre construção e funcionamento das casas? Segue a gente!" in updated
    assert script["encerramentoAutoShorts"]["plano"] == "resposta"
    before = deepcopy(script)
    assert apply(script, updated, profile=channel) == updated
    assert script == before


def test_unsafe_theme_is_not_spoken_and_channel_language_is_preserved():
    script = {
        "encerramento": {"tema": "<script>bad</script>"},
        "frases": [{"plano": "payoff", "texto": "It protects the wires."}],
    }
    apply(script, "", "en-US")
    assert script["frases"][-1]["texto"].endswith(
        "about the topics on this channel? Follow us!"
    )
    assert "script>" not in script["frases"][-1]["texto"]


def test_model_marker_alone_cannot_suppress_the_required_spoken_ending():
    script = {
        "encerramentoAutoShorts": {"version": 1},
        "frases": [{"plano": "resposta", "texto": "A peça protege os fios."}],
    }
    apply(script, "")
    assert script["frases"][-1]["texto"].endswith("Segue a gente!")


def test_channel_theme_is_stable_across_different_episode_subjects():
    endings = []
    for topic in ["colheitadeiras", "formação de fardos"]:
        script = {
            "encerramento": {"tema": topic},
            "frases": [{"plano": "fim", "texto": "Essa peça resolve o problema."}],
        }
        apply(script, "", profile=profile("colheita-3d"))
        endings.append(script["encerramentoAutoShorts"]["texto"])
        assert script["encerramentoAutoShorts"]["scope"] == "channel"
    assert endings[0] == endings[1]
    assert "sobre colheitas e plantações?" in endings[0]


def test_updating_an_existing_episode_specific_cta_keeps_only_one_invitation():
    old = "Gostou do conteúdo e quer saber mais sobre fusos de esferas? Segue a gente!"
    script = {
        "frases": [{"plano": "fim", "texto": "Agora a mesa se move. " + old}],
        "encerramentoAutoShorts": {"version": 1, "plano": "fim", "texto": old},
    }
    apply(script, "", profile=profile("fabrica-aberta"))
    text = script["frases"][-1]["texto"]
    assert text.startswith("Agora a mesa se move.")
    assert text.count("Gostou") == 1
    assert "sobre máquinas e processos industriais?" in text


def test_all_configured_channel_themes_are_used_without_model_input():
    for channel_id, channel in json.loads(CHANNEL_THEMES.read_text())[
        "channels"
    ].items():
        script = {"frases": [{"plano": "fim", "texto": "Conclusão."}]}
        apply(script, "", profile={"channel_id": channel_id})
        assert script["encerramentoAutoShorts"]["tema"] == channel["themes"]["pt"]


def test_final_qa_requires_spoken_channel_closing_and_measured_cue():
    from autoshorts.closing_policy import verify

    script = {"frases": [{"plano": "fim", "texto": "A peça permite girar."}]}
    assert not verify(script, {})
    apply(script, "")
    timeline = dict(
        total=12,
        frases=[
            dict(
                plano="fim",
                texto=script["frases"][0]["texto"],
                inicio=0,
                fim=12,
                palavras=[dict(texto="Gostou", inicio=5, fim=5.3)],
            )
        ],
    )
    assert verify(script, timeline)
    timeline["frases"][0]["palavras"] = []
    assert not verify(script, timeline)
    timeline["frases"][0]["palavras"] = [dict(texto="Gostou", inicio=15)]
    assert not verify(script, timeline)


def test_legacy_resume_gets_cta_without_reauthoring_or_overwriting_delivery(tmp_path):
    from autoshorts.closing_policy import ensure_episode

    (tmp_path / "testes").mkdir()
    p = tmp_path / "roteiro.json"
    p.write_text(
        json.dumps({"frases": [dict(plano="fim", texto="A peça permite girar.")]})
    )
    (tmp_path / "video.mp4").write_bytes(b"old-render")
    state = dict(completed=["authoring", "syntax", "narration", "render", "video_qa"])
    assert ensure_episode(tmp_path, state)
    assert state["completed"] == ["authoring", "syntax"]
    assert not (tmp_path / "video.mp4").exists()
    assert (
        __import__("pathlib").Path(state["closing_refresh"]["archive"]) / "video.mp4"
    ).read_bytes() == b"old-render"
    assert not ensure_episode(tmp_path, state)
    assert json.loads(p.read_text())["frases"][0]["texto"].endswith("Segue a gente!")
    before = p.read_bytes()
    state["receipt"] = {"status": "SCHEDULED"}
    assert not ensure_episode(tmp_path, state)
    assert p.read_bytes() == before

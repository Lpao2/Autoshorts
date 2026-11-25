"""Measured spoken ending and the Machine's native follow card for new episodes."""

import json
import re
from pathlib import Path

CHANNEL_THEMES = (
    Path(__file__).resolve().parents[2] / "config/production/closing-channels.json"
)


def channel_theme(profile, language):
    """Use the channel's configured editorial scope, never generated episode text."""
    channel_id = (
        profile.get("channel_id")
        if profile is not None
        else "80ccd65e-05e3-5b4d-b9af-52978a32d1d8"
    )
    try:
        config = json.loads(CHANNEL_THEMES.read_text())
        theme = config["channels"].get(channel_id, {}).get("themes", {}).get(language)
    except (OSError, ValueError, KeyError):
        theme = None
    return channel_id, theme


GUIDANCE = """
ENCERRAMENTO PADRÃO: conclua a explicação e reserve 6..9s do orçamento para o
convite final. O produtor usa o TEMA EDITORIAL DO CANAL configurado por ID,
por exemplo "colheitas e plantações", independentemente do assunto deste vídeo.
Não escolha o assunto do episódio para o convite; não gere encerramento.tema.
O produtor acrescenta à última fala a pergunta "Gostou do conteúdo e quer saber
mais sobre [tema]? Segue a gente!" e mostra o cartão nativo K.cartaoSeguir,
sincronizado à narração medida. Não repita esse convite no texto nem crie outro
cartão no cena.js. O último plano mantém o resultado e o personagem presentes,
com movimento discreto, acomodando a fala adicional e o cartão no topo.
O convite vem APÓS a conclusão causal; não substitui a resposta ao gancho.
"""


def apply(script, scene_plan, language="pt", *, profile=None):
    """Append once before synthesis; no guessed duration or unspoken caption tail."""
    existing = script.get("encerramentoAutoShorts")
    language = language.split("-")[0].lower()
    defaults = {
        "pt": (
            "os temas do nosso canal",
            "Gostou do conteúdo e quer saber mais sobre {}? Segue a gente!",
        ),
        "en": (
            "the topics on this channel",
            "Enjoyed this and want to learn more about {}? Follow us!",
        ),
        "es": (
            "los temas de este canal",
            "¿Te gustó y quieres saber más sobre {}? ¡Síguenos!",
        ),
    }
    fallback, template = defaults.get(language, defaults["pt"])
    channel_id, theme = channel_theme(profile, language)
    if (
        not isinstance(theme, str)
        or not 1 <= len(theme.split()) <= 7
        or len(theme) > 70
        or not re.fullmatch(r"[\wÀ-ÿ '-]+", theme)
    ):
        theme = fallback
    phrase = script["frases"][-1]
    original = phrase["texto"].rstrip()
    cta = template.format(theme.strip())
    if (
        isinstance(existing, dict)
        and existing.get("version") == 1
        and existing.get("plano") == phrase["plano"]
        and existing.get("texto") == cta
        and existing.get("scope") == "channel"
        and existing.get("channel_id") == channel_id
        and original.endswith(cta)
    ):
        return scene_plan
    base = original
    if isinstance(existing, dict) and existing.get("plano") == phrase["plano"]:
        previous = existing.get("texto")
        prefix, _, suffix = template.partition("{}")
        if (
            isinstance(previous, str)
            and previous.startswith(prefix)
            and previous.endswith(suffix)
            and original.endswith(previous)
            and 1 <= len(previous) - len(prefix) - len(suffix) <= 70
        ):
            base = original[: -len(previous)].rstrip()
    separator = " " if base.endswith((".", "!", "?")) else ". "
    phrase["texto"] = base + separator + cta
    script["encerramentoAutoShorts"] = dict(
        version=1,
        plano=phrase["plano"],
        texto=cta,
        tema=theme.strip(),
        scope="channel",
        channel_id=channel_id,
    )
    # Keep the production scene sheet's final narration in sync with the spoken text.
    before, separator, after = scene_plan.rpartition(original)
    if separator:
        return before + phrase["texto"] + after
    return scene_plan + f"\nEncerramento do plano {phrase['plano']}: {cta}\n"


def verify(script, timeline):
    """Require the channel invitation in both script and measured spoken timeline."""
    try:
        spec = script["encerramentoAutoShorts"]
        last = script["frases"][-1]
        if spec.get("version") != 1 or spec.get("scope") != "channel":
            return False
        from copy import deepcopy

        expected = deepcopy(script)
        apply(
            expected,
            "",
            script.get("idioma", "pt"),
            profile={"channel_id": spec["channel_id"]},
        )
        if expected["encerramentoAutoShorts"] != spec:
            return False
        if spec["plano"] != last["plano"] or not last["texto"].endswith(spec["texto"]):
            return False
        phrase = next(
            f
            for f in timeline["frases"]
            if f["plano"] == spec["plano"] and f.get("texto")
        )
        if phrase["texto"] != last["texto"].replace("*", ""):
            return False

        def normalize(s):
            return re.sub(r"[^\w]", "", s.casefold())

        marker = normalize(spec["texto"].split()[0])
        cues = [w for w in phrase["palavras"] if normalize(w["texto"]) == marker]
        return bool(
            cues and 0 <= cues[-1]["inicio"] < phrase["fim"] <= timeline["total"]
        )
    except (KeyError, TypeError, ValueError, IndexError, StopIteration):
        return False


def ensure_episode(root, state, profile=None):
    """Upgrade only undelivered resumes; retain authoring and per-phrase TTS cache."""
    import shutil
    import time

    from autoshorts.remote_worker import atomic

    if state.get("receipt") or (root / "testes/central-receipt.json").exists():
        return False
    path = root / "roteiro.json"
    script = json.loads(path.read_text())
    before = json.dumps(script, sort_keys=True)
    plan_path = root / "roteiro.md"
    plan = plan_path.read_text() if plan_path.exists() else ""
    plan = apply(script, plan, script.get("idioma", "pt"), profile=profile)
    if before == json.dumps(script, sort_keys=True):
        return False
    archive = root / "versoes" / ("closing-" + str(time.time_ns()))
    archive.mkdir(parents=True)
    shutil.copy2(path, archive / "roteiro.json")
    if plan_path.exists():
        shutil.copy2(plan_path, archive / "roteiro.md")
    for name in [
        "video.mp4",
        "video.partial.mp4",
        "entrega",
        "testes/qa-video.json",
        "testes/visual-review-evidence.json",
    ]:
        source = root / name
        if source.exists():
            target = archive / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(source, target)
    # Invalidate before writing speech so an interrupted resume cannot skip stages.
    state["completed"] = [x for x in state["completed"] if x in {"authoring", "syntax"}]
    state["closing_refresh"] = dict(
        at=time.time(), archive=str(archive), reason="mandatory_channel_cta"
    )
    atomic(root / "testes/automation.json", state)
    atomic(path, script)
    plan_path.write_text(plan)
    return True

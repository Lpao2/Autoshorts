import json

import pytest

from autoshorts import library_build_loop_v1 as bl

DESCRIPTOR = {"targets": [{"id": i} for i in ("carcaca", "copo", "vedacao", "laminas", "liquido")]}


def plan(**overrides):
    value = {
        "title": "t", "cover": "c",
        "shots": [
            {"id": "gancho", "camera": "ator", "target": "carcaca"},
            {"id": "cena_02", "camera": "conjunto", "target": "copo"},
            {"id": "cena_03", "camera": "conjunto", "target": "copo"},
            {"id": "cta", "camera": "cta", "target": "carcaca"},
        ],
        "buildLoop": [
            {"shot_id": "cena_02", "falha": {"tipo": "vaza", "alvo": "copo", "origem": "vedacao"}},
            {"shot_id": "cena_03", "entra": {"alvo": "vedacao", "tipo": "encaixa", "nome": "vedação"}},
        ],
    }
    value.update(overrides)
    return value


def test_valid_cycle_passes_and_base_plan_strips_field():
    p = plan()
    bl.validate(p, DESCRIPTOR)
    assert "buildLoop" not in bl.base_plan(p)
    assert bl.base_plan({"shots": []}) == {"shots": []}


@pytest.mark.parametrize("cycle", [
    [{"shot_id": "nada", "falha": {"tipo": "vaza", "alvo": "copo"}}],
    [{"shot_id": "cena_02", "falha": {"tipo": "explode", "alvo": "copo"}}],
    [{"shot_id": "cena_02", "falha": {"tipo": "vaza", "alvo": "pia"}}],
    [{"shot_id": "cena_02", "falha": {"tipo": "vaza", "alvo": "copo"}, "entra": {"alvo": "copo"}}],
    [{"shot_id": "cena_03", "entra": {"alvo": "vedacao", "tipo": "teleporta"}}],
])
def test_invalid_cycles_are_refused(cycle):
    with pytest.raises(ValueError):
        bl.validate(plan(buildLoop=cycle), DESCRIPTOR)


def test_part_cannot_be_framed_before_it_enters_except_in_failure_shot():
    p = plan()
    p["shots"][1]["target"] = "vedacao"
    bl.validate(p, DESCRIPTOR)
    p["shots"][1] = {**p["shots"][1], "id": "cena_02"}
    p["buildLoop"] = p["buildLoop"][1:]
    with pytest.raises(ValueError):
        bl.validate(p, DESCRIPTOR)


def test_apply_and_game_events():
    p = plan()
    scene = bl.apply("x={update(t){model.atualizar(t);}}", p, DESCRIPTOR)
    assert "AutoShortsModelClockV1" in scene and "update(t){model.atualizar(t);}" not in scene
    config = json.loads(scene.split("const CFG = ", 1)[1].split(";\n", 1)[0])
    assert config["base"] == "carcaca" and config["liquid"] == "liquido"
    assert config["shots"][1]["falha"]["tipo"] == "vaza" and config["shots"][2]["entra"]["alvo"] == "vedacao"
    script = {"frases": [{} for _ in p["shots"]]}
    bl.game_events(script, p)
    assert [f.get("jogo") for f in script["frases"]] == [None, "falha", "conserta", None]


def test_switch_and_marker(tmp_path, monkeypatch):
    monkeypatch.delenv("AUTOSHORTS_BUILD_LOOP", raising=False)
    from autoshorts import library_runtime_policy as runtime
    original = runtime.settings
    monkeypatch.setattr(runtime, "settings", lambda: {**original(), "build_loop_v1": False})
    assert not bl.prepare(tmp_path) and not bl.enabled(tmp_path)
    monkeypatch.setenv("AUTOSHORTS_BUILD_LOOP", "1")
    assert bl.prepare(tmp_path) and bl.enabled(tmp_path)


def test_sanitize_keeps_good_cycles_and_drops_the_rest():
    p = plan(buildLoop=[
        {"shot_id": "cena_02", "falha": {"tipo": "vazamento", "alvo": "copo", "origem": "pia", "nativa": "x"}},
        {"shot_id": "cena_03", "entra": {"alvo": "vedacao", "tipo": "teleporta", "nome": "vedação"}},
        {"shot_id": "cta", "falha": {"tipo": "treme", "alvo": "copo"}},
        {"shot_id": "nada", "entra": {"alvo": "laminas"}},
    ])
    repairs = []
    bl.sanitize(p, DESCRIPTOR, repairs)
    bl.validate(p, DESCRIPTOR)
    assert p["buildLoop"] == [
        {"shot_id": "cena_02", "falha": {"tipo": "vaza", "alvo": "copo"}},
        {"shot_id": "cena_03", "entra": {"alvo": "vedacao", "tipo": "encaixa", "nome": "vedação"}},
    ]
    assert any("unfixed:cta" in r for r in repairs) and any(r.startswith("drop_build_cycle:shot") for r in repairs)


def test_sanitize_removes_the_field_when_nothing_is_usable():
    p = plan(buildLoop=[{"shot_id": "cena_02", "falha": {"tipo": "explode", "alvo": "copo"}}])
    repairs = []
    bl.sanitize(p, DESCRIPTOR, repairs)
    assert "buildLoop" not in p and "drop_build_loop" in repairs

import json

from autoshorts import library_build_loop_v1 as build_loop
from autoshorts import library_workshop_v1 as workshop


def plan(*ids):
    return {"shots": [{"id": i, "camera": "detalhe", "target": "base"} for i in ids]}


def test_window_spans_first_failure_to_last_fix():
    p = plan("gancho", "falha_1", "conserto_1", "falha_2", "conserto_2", "virada", "fecho", "cta")
    assert workshop.assembly_window(p) == {"de": "falha_1", "ate": "conserto_2"}
    assert workshop.assembly_window(plan("gancho", "virada", "fecho")) is None


def test_choose_skips_a_scenery_that_already_is_a_workshop(monkeypatch):
    data = {"kits": {"acervo-garagem": {"acervo": {"arquivo": "x.js"}}, "acervo-casa-corte": {"acervo": {}}}}
    monkeypatch.setattr(workshop._kits, "options",
                        lambda d, data: {"acervo-casa-corte": "a", "acervo-garagem": "kit-acervo-garagem"})
    assert workshop.choose({}, {"id": "acervo-casa-corte"}, data) == "acervo-garagem"
    assert workshop.choose({}, {"id": "acervo-garagem"}, data) is None
    assert workshop.choose({}, None, data) is None


def test_choose_needs_a_compatible_workshop(monkeypatch):
    data = {"kits": {"acervo-mina": {"acervo": {}}}}
    monkeypatch.setattr(workshop._kits, "options", lambda d, data: {"acervo-mina": "a"})
    assert workshop.choose({}, {"id": "acervo-mina"}, data) is None


def test_resumed_episode_keeps_its_own_record():
    assert workshop.plan_layer(plan("falha_1", "conserto_1"), {}, {"id": "x"}, previous={}) is None
    kept = {"version": 1, "kit_id": None, "window": None}
    assert workshop.plan_layer(plan("falha_1"), {}, {"id": "x"}, previous={"workshop": kept}) is kept


def test_apply_appends_the_real_acervo_kit_and_runtime():
    data = workshop._kits.catalog()
    acervo = data["kits"]["acervo-garagem"]["acervo"]
    record = {"version": 1, "kit_id": "acervo-garagem", "window": {"de": "falha_1", "ate": "conserto_2"},
              "source": {"file": acervo["arquivo"], "sha256": acervo["sha256"], "namespace": "MPF25GaragemCasaV1"}}
    scene = workshop.apply("// cena", record)
    assert scene.startswith("// cena")
    assert "root.MPF25GaragemCasaV1" in scene
    config = json.loads(scene.split("const CFG = ", 1)[1].split(";\n", 1)[0])
    assert config == {"namespace": "MPF25GaragemCasaV1", "kit": "acervo-garagem", "de": "falha_1", "ate": "conserto_2"}
    assert workshop.apply("// cena", {"version": 1, "kit_id": None, "window": None}) == "// cena"


def test_namespace_read_from_the_kit_source():
    acervo = workshop._kits.catalog()["kits"]["acervo-celeiro"]["acervo"]
    data = workshop._kits.load_checked(workshop._kits.ACERVO / acervo["arquivo"], acervo["sha256"])
    assert workshop._namespace(data) == "MPF27CeleiroTerreiroV1"


def test_backdrop_is_lighter_only_when_asked():
    assert workshop.BACKDROP["intensidade"] < build_loop.CLOSE_BACKDROP["intensidade"] == 1


def test_switch(tmp_path):
    switch = tmp_path / "oficina-montagem.on"
    assert not workshop.enabled(switch)
    switch.touch()
    assert workshop.enabled(switch)

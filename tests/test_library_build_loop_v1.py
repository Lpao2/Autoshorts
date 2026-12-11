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
    assert config["burst"]["title"] and 0 < config["ghost"]["fill"] < config["ghost"]["edge"] <= 1
    assert "ghostOf(part)" in scene and "runBurst(tc, time)" in scene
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


CAPS = {"detalhe": ["prato", "motor_prato", "cavidade"], "conjunto": ["carcaca", "porta", "alimento"]}
CONTEXT = {"targets": [{"id": "carcaca", "size": [4, 2.6, 2.4]}, {"id": "prato", "size": [1.8, 0.2, 1.8]},
                       {"id": "motor_prato", "size": [0.38, 0.31, 0.38]}, {"id": "cavidade", "size": [2.7, 2.1, 2.1]},
                       {"id": "porta", "size": [2.7, 2.2, 0.3]}, {"id": "alimento", "size": [1.3, 0.4, 1.3]}],
           "camera_target_capabilities": CAPS, "closing_view": {"camera": "conjunto", "target": "porta"}}
MICRO = {"targets": [{"id": t["id"]} for t in CONTEXT["targets"]]}


def chain_json():
    return json.dumps({"piada": "comida fria", "fecho": "é por isso", "ciclos": [
        {"peca": "cavidade", "nome": "cavidade", "problema": "x", "conserto": "y", "falha": {"tipo": "pisca", "alvo": "carcaca"}},
        {"peca": "prato", "nome": "prato", "problema": "x", "conserto": "y", "falha": {"tipo": "congela", "alvo": "alimento"}},
        {"peca": "motor_prato", "nome": "motor", "problema": "x", "conserto": "y", "falha": {"tipo": "tremer", "alvo": "prato"}},
        {"peca": "porta", "nome": "porta", "problema": "x", "conserto": "y", "falha": {"tipo": "pisca", "alvo": "cavidade"}},
        {"peca": "carcaca", "nome": "carcaça", "problema": "x", "conserto": "y", "falha": {"tipo": "esquenta", "alvo": "cavidade"}},
    ]})


def test_chain_drops_failures_on_parts_not_yet_installed():
    chain = bl.parse_chain(chain_json(), MICRO, CAPS)
    assert [c["peca"] for c in chain["ciclos"]] == ["prato", "motor_prato", "porta", "carcaca"]
    assert chain["ciclos"][1]["falha"]["tipo"] == "treme"
    assert bl.parse_chain("não é json", MICRO, CAPS) is None


def test_skeleton_frames_small_parts_wide_and_ends_on_the_casing():
    sk = bl.skeleton(bl.parse_chain(chain_json(), MICRO, CAPS), CONTEXT)
    frames = {s["id"]: (s["camera"], s["target"]) for s in sk["shots"]}
    assert [s["id"] for s in sk["shots"]][0] == "gancho" and sk["shots"][-1]["id"] == "cta"
    assert frames["conserto_2"][0] == "conjunto"  # motor_prato is too small for a close-up
    assert frames["conserto_4"] == ("conjunto", "carcaca") and frames["fecho"] == ("conjunto", "porta")
    plan = {"shots": [{"id": s["id"], "camera": s["camera"], "target": s["target"]} for s in sk["shots"]],
            "buildLoop": sk["buildLoop"]}
    bl.validate(plan, MICRO)
    closed = [s["id"] for s in bl.xray_shots(plan) if s["camera"] == "fechado"]
    assert closed == ["conserto_4", "fecho"]
    # X-ray v2 keeps the camera of those shots and marks them closed: only a covered target is revealed.
    v2 = bl.xray_shots(plan, 2)
    assert [s["id"] for s in v2 if s.get("closed")] == ["conserto_4", "fecho"]
    assert [(s["camera"], s["target"]) for s in v2] == [(s["camera"], s["target"]) for s in plan["shots"]]
    assert bl.xray_shots(plan, 1) == bl.xray_shots(plan)


def test_skeleton_is_enforced_when_the_writer_keeps_its_ids(tmp_path):
    sk = bl.skeleton(bl.parse_chain(chain_json(), MICRO, CAPS), CONTEXT)
    bl.save_skeleton(tmp_path, sk)
    plan = {"shots": [{"id": s["id"], "camera": "conjunto", "target": "alimento"} for s in sk["shots"]],
            "buildLoop": [{"shot_id": "falha_1", "falha": {"tipo": "vaza", "alvo": "alimento"}}]}
    repairs = []
    bl.sanitize(plan, MICRO, repairs, tmp_path)
    assert plan["buildLoop"] == sk["buildLoop"]
    assert plan["shots"][2]["camera"] == sk["shots"][2]["camera"]


def test_early_calls_to_action_are_scrubbed_only_in_opted_in_episodes(tmp_path):
    def shots():
        return {"shots": [
            {"id": "cena_01", "text": "Você monta o microscópio e só vê um ponto claro no meio da lâmina?", "events": []},
            {"id": "cena_05", "text": "Então você coloca o condensador. Ele junta a luz na amostra. Curtiu essa luz? "
                                      "Deixe seu like e vamos montar o resto.",
             "events": [{"word": "condensador", "label": "C"}, {"word": "like", "label": "L"}]},
            {"id": "fecho", "text": "É por isso que a imagem cresce. Comente qual peça você colocaria primeiro.", "events": []},
            {"id": "cta", "text": "Siga o canal para mais.", "events": []},
        ]}
    plain = shots()
    bl.sanitize(plain, DESCRIPTOR, [], tmp_path)
    assert "like" in plain["shots"][1]["text"]
    (tmp_path / bl.RULES_MARKER).write_text("{}")
    p, repairs = shots(), []
    bl.sanitize(p, DESCRIPTOR, repairs, tmp_path)
    assert p["shots"][1]["text"] == "Então você coloca o condensador. Ele junta a luz na amostra."
    assert p["shots"][1]["events"] == [{"word": "condensador", "label": "C"}]
    assert "Comente" in p["shots"][2]["text"] and "Siga" in p["shots"][3]["text"]
    assert repairs == ["drop_early_call_to_action:cena_05"]


def test_new_episodes_opt_into_the_scrub_and_refusals_are_recognised(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOSHORTS_BUILD_LOOP", "1")
    assert bl.prepare(tmp_path) and (tmp_path / bl.RULES_MARKER).exists()
    refusal = RuntimeError("Remote AI request failed: Traceback...\nautoshorts.ai_openrouter.RateLimited: "
                           "OpenRouter HTTP 429 upstream_provider_shared_pool; nenhuma repetição automática.")
    assert bl.refused(refusal)
    assert not bl.refused(RuntimeError("Agent checkpoint needs inspection: build-chain"))
    assert not bl.refused(ValueError("not json"))


def test_failures_move_off_parts_that_are_still_ghosts(tmp_path):
    descriptor = {"targets": [{"id": i} for i in ("base", "amostra", "iluminador", "condensador", "platina")]}
    shots = [{"id": f"cena_0{i}", "camera": "detalhe", "target": t} for i, t in
             enumerate(["base", "amostra", "iluminador", "platina", "condensador", "amostra", "platina", "base"], 1)]
    loop = [
        {"shot_id": "cena_02", "falha": {"tipo": "apaga", "alvo": "amostra"}},
        {"shot_id": "cena_03", "entra": {"alvo": "iluminador", "tipo": "surge", "nome": "iluminador"}},
        {"shot_id": "cena_04", "falha": {"tipo": "treme", "alvo": "platina"}},
        {"shot_id": "cena_05", "entra": {"alvo": "condensador", "tipo": "encaixa", "nome": "condensador"}},
        {"shot_id": "cena_06", "falha": {"tipo": "tomba", "alvo": "amostra"}},
        {"shot_id": "cena_07", "entra": {"alvo": "platina", "tipo": "desliza", "nome": "platina"}},
    ]
    p = {"shots": [dict(s) for s in shots], "buildLoop": [json.loads(json.dumps(c)) for c in loop]}
    bl.sanitize(p, descriptor, [], tmp_path)
    assert p["buildLoop"][2]["falha"]["alvo"] == "platina"  # old episodes keep their plan
    (tmp_path / bl.RULES_MARKER).write_text("{}")
    p, repairs = {"shots": [dict(s) for s in shots], "buildLoop": [json.loads(json.dumps(c)) for c in loop]}, []
    bl.sanitize(p, descriptor, repairs, tmp_path)
    assert p["buildLoop"][2]["falha"]["alvo"] == "base" and "retarget_build_failure:cena_04" in repairs
    assert [c["falha"]["alvo"] for c in p["buildLoop"] if "falha" in c] == ["amostra", "base", "amostra"]


def test_chain_carries_hook_and_facts_into_the_skeleton():
    raw = json.loads(chain_json())
    raw["gancho"] = "Esse micro-ondas gira o prato 5 vezes por minuto."
    for c in raw["ciclos"]:
        c["fato"] = "gira a 5 rpm"
    chain = bl.parse_chain(json.dumps(raw), MICRO, CAPS)
    sk = bl.skeleton(chain, CONTEXT)
    assert sk["shots"][0]["papel"].endswith("5 vezes por minuto.")
    assert "Fato: gira a 5 rpm" in next(s for s in sk["shots"] if s["id"] == "conserto_1")["papel"]


def test_scene_config_carries_framing_meter_and_short_pause():
    p = plan()
    scene = bl.apply("x={update(t){model.atualizar(t);}}", p, DESCRIPTOR)
    config = json.loads(scene.split("const CFG = ", 1)[1].split(";\n", 1)[0])
    assert config["shots"][0]["camera"] == "ator" and config["shots"][1]["target"] == "copo"
    assert config["pauseHold"] < 2 and set(config["cuts"]["views"]) == {"hero", "wide", "close"}
    assert config["meter"]["done"]


def test_model_ids_never_reach_the_narration(tmp_path):
    descriptor = {"targets": [{"id": i} for i in ("base", "eixo", "mancalEntrada", "compressor0", "estatorC0", "compressor1")]}
    plan_ = {"title": "Por que o compressor0 gira?", "cover": "c", "shots": [
        {"id": "gancho", "text": "Você monta a turbina e o compressor0 tomba?", "events": [{"word": "compressor0", "label": "X"}]},
        {"id": "falha_1", "text": "O eixo pende sem mancalEntrada e raspa no compressor1.", "events": []},
        {"id": "conserto_1", "text": "O mancalEntrada segura o eixo. Esse é o mancal de entrada.", "events": []},
        {"id": "cta", "text": "Siga o canal.", "events": []}],
        "buildLoop": [{"shot_id": "falha_1", "falha": {"tipo": "treme", "alvo": "eixo"}},
                      {"shot_id": "conserto_1", "entra": {"alvo": "mancalEntrada", "tipo": "encaixa", "nome": "mancal de entrada"}}]}
    (tmp_path / bl.RULES_MARKER).write_text("{}")
    repairs = []
    bl.sanitize(plan_, descriptor, repairs, tmp_path)
    text = " ".join(s["text"] for s in plan_["shots"]) + plan_["title"]
    assert not any(i in text for i in ("compressor0", "compressor1", "mancalEntrada"))
    assert "compressor um tomba" in plan_["shots"][0]["text"] and plan_["shots"][0]["events"] == []
    assert "sem mancal de entrada e raspa no compressor dois" in plan_["shots"][1]["text"]
    raw = json.loads(chain_json())
    raw["ciclos"][0]["problema"] = "sem cavidade o motor_prato para"
    chain = bl.parse_chain(json.dumps(raw), {"targets": MICRO["targets"]}, CAPS)
    assert "motor_prato" not in json.dumps(chain, ensure_ascii=False).replace('"motor_prato"', "")


def test_unwritten_episodes_take_the_second_rule_set_written_ones_do_not(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTOSHORTS_BUILD_LOOP", "1")
    early = tmp_path / "early"; early.mkdir()
    (early / bl.MARKER).write_text(json.dumps({"version": bl.VERSION}))
    assert bl.prepare(early) and (early / bl.RULES_MARKER).exists()
    written = tmp_path / "written"; written.mkdir()
    (written / bl.MARKER).write_text(json.dumps({"version": bl.VERSION}))
    (written / "writer-response.json").write_text("{}")
    assert bl.prepare(written) and not (written / bl.RULES_MARKER).exists()


def test_base_falls_back_to_the_largest_target_when_none_is_named_base():
    """A null base broke the burst (and the review) of the episode."""
    box = lambda lo, hi: {"min": lo, "max": hi}
    alvos = [{"id": "dosadora", "bounds": box([0, 0, 0], [1, 2, 1])},
             {"id": "esteira", "bounds": box([-6, 0, -1], [6, 1, 1])},
             {"id": "rotuladora", "bounds": box([0, 0, 0], [1, 1, 1])}]
    assert bl._base({"targets": alvos}) == "esteira"
    assert bl._base({"targets": alvos + [{"id": "base", "bounds": box([0, 0, 0], [1, .2, 1])}]}) == "base"
    assert bl._base({"targets": []}) is None


def test_chain_carries_the_failure_shout_and_the_everyday_comparison():
    raw = json.loads(chain_json())
    raw["ciclos"][1]["grito"] = "congelou!"
    raw["ciclos"][2]["falha"]["grito"] = "isso é uma frase longa demais para a tela"
    raw["ciclos"][1]["comparacao"] = "como um prato giratório de restaurante"
    chain = bl.parse_chain(json.dumps(raw), MICRO, CAPS)
    assert chain["ciclos"][0]["falha"]["grito"] == "CONGELOU!"
    assert "grito" not in chain["ciclos"][1]["falha"]
    sk = bl.skeleton(chain, CONTEXT)
    assert "Comparação: como um prato giratório" in next(s for s in sk["shots"] if s["id"] == "conserto_1")["papel"]
    assert sk["buildLoop"][0]["falha"]["grito"] == "CONGELOU!"


def test_plan_keeps_a_short_shout_and_drops_a_long_one():
    p = plan(buildLoop=[
        {"shot_id": "cena_02", "falha": {"tipo": "vaza", "alvo": "copo", "grito": "pinga!"}},
        {"shot_id": "cena_03", "entra": {"alvo": "vedacao", "tipo": "encaixa", "nome": "vedação"}},
    ])
    bl.sanitize(p, DESCRIPTOR, [])
    bl.validate(p, DESCRIPTOR)
    assert p["buildLoop"][0]["falha"]["grito"] == "PINGA!"
    long = plan()
    long["buildLoop"][0]["falha"]["grito"] = "a vitamina decora a bancada inteira"
    bl.validate(long, DESCRIPTOR)
    assert "grito" not in long["buildLoop"][0]["falha"]


def test_meter_shows_the_shout_instead_of_the_generic_failure():
    runtime = (bl.ASSETS / "library-build-loop-v1.js").read_text()
    assert "text = seg.falha.grito || CFG.meter.failed" in runtime


def test_casing_without_a_real_function_closes_the_machine_in_the_ending():
    raw = json.loads(chain_json())
    raw["ciclos"] = raw["ciclos"][:4]  # no cycle for the casing
    chain = bl.parse_chain(json.dumps(raw), MICRO, CAPS)
    sk = bl.skeleton(chain, CONTEXT)
    assert sk["buildLoop"][-1] == {"shot_id": "fecho", "entra": {"alvo": "carcaca", "tipo": "encaixa", "nome": "carcaça"}}
    ending = next(s for s in sk["shots"] if s["id"] == "fecho")
    assert ending["target"] == "carcaca" and "sem inventar um problema" in ending["papel"]
    assert all(item.get("falha", {}).get("alvo") != "carcaca" for item in sk["buildLoop"])
    bl.validate({"title": "t", "cover": "c", "shots": sk["shots"], "buildLoop": sk["buildLoop"]}, MICRO)


def test_casing_with_its_own_cycle_does_not_enter_twice():
    sk = bl.skeleton(bl.parse_chain(chain_json(), MICRO, CAPS), CONTEXT)
    assert [i["entra"]["alvo"] for i in sk["buildLoop"] if "entra" in i].count("carcaca") == 1
    assert not any(i["shot_id"] == "fecho" for i in sk["buildLoop"])


def test_planner_asks_for_the_real_problem_each_part_solves():
    assert "PROPÓSITO REAL" in bl.CHAIN_SYSTEM and "não ganha ciclo" in bl.CHAIN_SYSTEM
    assert "nunca invente um problema" in bl.WRITING and "problema inventado" in bl.REVIEW


def test_hook_and_ending_carry_what_the_machine_is_for():
    raw = json.loads(chain_json())
    raw["maquina"] = "micro-ondas"
    raw["proposito"] = "esquenta a comida que você leva pro trabalho em dois minutos"
    raw["gancho"] = "Você já quis saber como a marmita esquenta tão rápido?"
    sk = bl.skeleton(bl.parse_chain(json.dumps(raw), MICRO, CAPS), CONTEXT)
    hook = sk["shots"][0]["papel"]
    assert "(micro-ondas)" in hook and "leva pro trabalho" in hook and hook.endswith("tão rápido?")
    ending = next(s for s in sk["shots"] if s["id"] == "fecho")["papel"]
    assert "Volte ao uso do dia a dia: esquenta a comida" in ending


def test_writer_hook_presents_the_machine_before_the_first_failure():
    assert "a máquina apresentada pelo nome" in bl.WRITING and "Nunca comece a montagem" in bl.WRITING
    assert '"proposito"' in bl.CHAIN_SYSTEM and "para que ela serve antes da primeira falha" in bl.REVIEW


def test_chain_carries_the_question_the_old_way_and_one_victim():
    raw = json.loads(chain_json())
    raw["pergunta"] = "Por que a marmita esquenta por dentro?"
    raw["jeito_antigo"] = "esquentar no fogão leva quinze minutos e queima o fundo"
    raw["vitima"] = "a sua marmita"
    sk = bl.skeleton(bl.parse_chain(json.dumps(raw), MICRO, CAPS), CONTEXT)
    assert sk["titulo"] == "Por que a marmita esquenta por dentro?" and sk["vitima"] == "a sua marmita"
    assert "jeito antigo (esquentar no fogão" in sk["shots"][0]["papel"]
    fails = [s["papel"] for s in sk["shots"] if s["id"].startswith("falha_")]
    assert fails and all("Consequência em a sua marmita" in p for p in fails)


def test_skeleton_without_the_new_fields_stays_as_before():
    sk = bl.skeleton(bl.parse_chain(chain_json(), MICRO, CAPS), CONTEXT)
    assert "titulo" not in sk and "vitima" not in sk
    assert not any("Consequência em" in s["papel"] for s in sk["shots"])


def test_rules_ask_for_the_old_way_a_real_first_problem_and_the_hook_question_as_title():
    assert '"jeito_antigo"' in bl.CHAIN_SYSTEM and "só a ausência da peça" in bl.CHAIN_SYSTEM
    assert "o primeiro ciclo é o problema do jeito antigo" in bl.CHAIN_SYSTEM
    assert "roteiro_base.titulo" in bl.WRITING and "do jeito antigo" in bl.WRITING
    assert "mesma vítima" in bl.REVIEW and "title é a pergunta do dia a dia" in bl.REVIEW


def test_call_to_follow_names_the_channel_with_the_word_canal():
    assert "Siga o canal Prato Limpo" in bl.WRITING
    sk = bl.skeleton(bl.parse_chain(chain_json(), MICRO, CAPS), CONTEXT)
    assert "Siga o canal" in sk["shots"][-1]["papel"]


def test_chain_angle_is_promised_in_the_hook_turned_and_delivered_in_the_ending():
    raw = json.loads(chain_json())
    raw["gancho"] = "Você já quis saber como a marmita esquenta?"
    raw["angulo"] = "o micro-ondas não esquenta o prato, só a água da comida"
    raw["virada"] = "por isso o prato vazio sai frio e a borda da lasanha queima"
    sk = bl.skeleton(bl.parse_chain(json.dumps(raw), MICRO, CAPS), CONTEXT)
    ids = [s["id"] for s in sk["shots"]]
    assert ids.index("virada") == ids.index("fecho") - 1
    hook = sk["shots"][0]["papel"]
    assert "prometa a revelação do final sem entregá-la (o micro-ondas não esquenta o prato" in hook
    assert hook.endswith("esquenta?")
    ending = next(s for s in sk["shots"] if s["id"] == "fecho")["papel"]
    assert ending.startswith("entregue com clareza a revelação prometida no gancho (o micro-ondas")
    assert "borda da lasanha" in next(s for s in sk["shots"] if s["id"] == "virada")["papel"]


def test_chain_without_an_angle_keeps_the_old_shape():
    sk = bl.skeleton(bl.parse_chain(chain_json(), MICRO, CAPS), CONTEXT)
    assert "virada" not in [s["id"] for s in sk["shots"]]


def test_planner_and_reviewer_aim_at_a_curious_reveal():
    assert '"angulos"' in bl.CHAIN_SYSTEM and "mandaria este vídeo para um amigo" in bl.CHAIN_SYSTEM
    assert "O VÍDEO ENSINA O ANGULO" in bl.CHAIN_SYSTEM and "nunca invente um número" in bl.CHAIN_SYSTEM
    assert "roteiro_base.angulo" in bl.WRITING
    assert "abaixo de 8" in bl.REVIEW and "mandar o vídeo para alguém" in bl.REVIEW


def test_scene_shows_captions_in_word_groups():
    plan_value = {"shots": [{"id": "gancho", "camera": "ator", "target": "carcaca"}], bl.FIELD: []}
    scene = bl.apply("cena", plan_value, DESCRIPTOR)
    assert scene.rstrip().endswith("})();") and "K.mostrarLegenda = function" in scene
    assert "MAX_WORDS = 3" in scene


def illustrated_chain():
    raw = json.loads(chain_json())
    raw["vitima_icone"], raw["mancha"] = "xicara", "gordura"
    raw["antes"], raw["agora"] = {"icone": "balde", "texto": "horas"}, {"icone": "cronometro", "texto": "segundos"}
    raw["produtos"] = [{"icone": "caixa_leite", "texto": "desnatado"}, {"icone": "unicornio", "texto": "x"},
                       {"icone": "pote_creme", "texto": "creme de leite fresco"}]
    raw["ciclos"][1]["comparacao_icone"] = "lavadora"
    raw["ciclos"][2]["comparacao_icone"] = "disco_voador"
    return bl.parse_chain(json.dumps(raw), MICRO, CAPS)


def test_planner_drawings_reach_the_skeleton_and_unknown_ones_are_left_out():
    art = bl.skeleton(illustrated_chain(), CONTEXT)["ilustracoes"]
    assert art["vitima"] == {"icone": "xicara", "texto": "", "mancha": "gordura"}
    assert art["antes"] == {"icone": "balde", "texto": "HORAS"} and art["agora"]["icone"] == "cronometro"
    assert art["produtos"] == [{"icone": "caixa_leite", "texto": "DESNATADO"}, {"icone": "pote_creme", "texto": ""}]
    assert art["comparacoes"] == {"conserto_1": {"icone": "lavadora", "texto": ""}}


def test_only_the_skeleton_drawings_survive_and_validate(tmp_path):
    sk = bl.skeleton(illustrated_chain(), CONTEXT)
    bl.save_skeleton(tmp_path, sk)
    written = {"version": 1, "title": "t", "cover": "c", "shots": [dict(id=s["id"], camera=s["camera"], target=s["target"])
                                                               for s in sk["shots"]],
               "ilustracoes": {"vitima": {"icone": "disco_voador"}}}
    repairs = []
    bl.sanitize(written, MICRO, repairs, tmp_path)
    assert "drop_written_illustrations" in repairs and written["ilustracoes"] == sk["ilustracoes"]
    bl.validate_illustrations(written)
    assert "ilustracoes" not in bl.base_plan(written) and "buildLoop" not in bl.base_plan(written)
    written["ilustracoes"]["vitima"]["icone"] = "disco_voador"
    with pytest.raises(ValueError):
        bl.validate_illustrations(written)


def test_scene_draws_the_cards_only_when_the_plan_has_them():
    shots = [{"id": "gancho", "camera": "ator", "target": "carcaca"}]
    assert "__LIBRARY_ILLUSTRATIONS__" not in bl.apply("cena", {"shots": shots, bl.FIELD: []}, DESCRIPTOR)
    assert "ICONS = {" not in bl.apply("cena", {"shots": shots, bl.FIELD: []}, DESCRIPTOR)
    scene = bl.apply("cena", {"shots": shots, bl.FIELD: [], "ilustracoes": {"vitima": {"icone": "xicara", "texto": "",
                                                                                     "mancha": "agua"}}}, DESCRIPTOR)
    assert 'const CFG = {"vitima":{"icone":"xicara"' in scene and "__LIBRARY_ILLUSTRATIONS__" not in scene


def test_every_listed_drawing_exists_in_the_scene_art():
    art, js = bl.ICON_ART, (bl.ASSETS / "library-illustrations-v1.js").read_text()
    assert len(bl.ICONS) >= 130 and set(art["labels"]) == set(bl.ICONS)
    for name in bl.ICONS:
        assert "<" in art["icons"][name]
    for stain in bl.STAINS:
        assert stain in art["stains"] or f"{stain}: '#" in js


def test_twist_ends_on_a_question_and_sentences_stay_short():
    raw = json.loads(chain_json())
    raw["angulo"], raw["virada"] = "a", "b"
    sk = bl.skeleton(bl.parse_chain(json.dumps(raw), MICRO, CAPS), CONTEXT)
    assert "terminando com uma pergunta curta" in next(s for s in sk["shots"] if s["id"] == "virada")["papel"]
    assert "frases de até 15 palavras" in bl.WRITING and "golada, não" in bl.REVIEW


def test_scene_stages_the_installed_parts_in_order():
    shots = [{"id": "gancho", "camera": "ator", "target": "carcaca"},
             {"id": "conserto_1", "camera": "detalhe", "target": "tampa"},
             {"id": "conserto_2", "camera": "detalhe", "target": "eixo"}]
    loop = [{"shot_id": "conserto_1", "entra": {"alvo": "tampa", "tipo": "encaixa"}},
            {"shot_id": "conserto_2", "entra": {"alvo": "eixo", "tipo": "cai"}}]
    scene = bl.apply("cena", {"shots": shots, bl.FIELD: loop}, DESCRIPTOR)
    assert "__LIBRARY_STAGING__" not in scene
    assert 'const CFG = {"parts":["tampa","eixo"],"rewind":' in scene
    assert scene.index("Captions v1") < scene.index("Staging v1")


def _speech_record(folder, name, expected, missing, passed=False, sha=None):
    import json as _json
    tests = folder / name / "testes"
    tests.mkdir(parents=True, exist_ok=True)
    (tests / f"asr-medium-v7-{sha or name}.json").write_text(_json.dumps(
        {"sha256": sha or name, "passed": passed, "expected": expected, "content_check": {"missing": missing}}))
    report = tests / "qa-narracao.json"
    phrases = _json.loads(report.read_text())["frases"] if report.exists() else []
    phrases.append({"expected": expected})
    report.write_text(_json.dumps({"frases": phrases}))


def test_hard_words_are_the_ones_the_larger_recognizer_also_missed(tmp_path):
    from autoshorts.speech_hard_words import found, learn

    _speech_record(tmp_path, "a", "Na chegada, a palheta empurra a peça: é a ejeção.", ["palheta", "ejecao", "a"])
    _speech_record(tmp_path, "b", "Essa é a palheta.", ["palheta"])
    _speech_record(tmp_path, "c", "Então você encaixa o eixo.", ["encaixa"])
    for n in range(10):
        _speech_record(tmp_path, f"ok{n}", "Então você encaixa a tampa.", [], passed=True)
    _speech_record(tmp_path, "d", "O bulbo gira.", ["bulbo"], passed=True)
    _speech_record(tmp_path, "e", "Essa é a palheta.", ["palheta"], sha="b")  # same audio, counted once
    words = learn(tmp_path)
    assert words[:2] == ["ejeção", "palheta"] or set(words) == {"ejeção", "palheta"}
    assert "encaixa" not in words and "bulbo" not in words and "a" not in words
    assert found("Essa é a Palheta, veja.", words) == ["palheta"]


def test_planner_writer_and_reviewer_get_the_hard_words(monkeypatch):
    monkeypatch.setattr(bl, "hard_words", lambda: ["palheta"])
    assert bl.context(DESCRIPTOR)["palavras_que_a_voz_erra"] == ["palheta"]
    monkeypatch.setattr(bl, "hard_words", lambda: [])
    assert "palavras_que_a_voz_erra" not in bl.context(DESCRIPTOR)
    for prompt in (bl.CHAIN_SYSTEM, bl.WRITING, bl.REVIEW):
        assert "palavras_que_a_voz_erra" in prompt
    assert "por extenso" in bl.WRITING


def test_the_drawing_is_what_the_story_names():
    assert bl.icon_for("prato", "o pão do seu café da manhã") == "pao"
    assert bl.icon_for("pão") == "pao" and bl.icon_for("xícara de café") == "xicara"
    assert bl.icon_for("os pães quentinhos") == "pao"
    assert bl.icon_for("xicara", "a sua xícara de café") == "xicara"
    assert bl.icon_for("prato", "um sentimento abstrato qualquer") is None
    assert bl.icon_for("lavadora", "") == "lavadora"
    assert bl.icon_for("xicara", "o pão do seu café da manhã") == "pao"
    assert bl.icon_for("queijo", "o pão com queijo") == "pao"


def test_victim_card_follows_the_victim_and_unknown_drawings_are_dropped():
    raw = json.loads(chain_json())
    raw["vitima"], raw["vitima_icone"], raw["mancha"] = "o pão do seu café da manhã", "prato", "mofo"
    raw["produtos"] = [{"icone": "pão francês", "texto": "pão"}, {"icone": "disco_voador", "texto": "ovni"}]
    art = bl.skeleton(bl.parse_chain(json.dumps(raw), MICRO, CAPS), CONTEXT)["ilustracoes"]
    assert art["vitima"] == {"icone": "pao", "texto": "", "mancha": "mofo"}
    assert art["produtos"] == [{"icone": "pao", "texto": "PÃO"}]


def test_scene_carries_only_the_drawings_it_uses():
    shots = [{"id": "gancho", "camera": "ator", "target": "carcaca"}]
    plan = {"shots": shots, bl.FIELD: [], "ilustracoes": {"vitima": {"icone": "pao", "texto": "", "mancha": "mofo"}}}
    scene = bl.apply("cena", plan, DESCRIPTOR)
    assert "__LIBRARY_ICON_ART__" not in scene and "__LIBRARY_STAIN_ART__" not in scene
    assert 'const ICONS = {"pao":' in scene and '"bicicleta"' not in scene
    assert 'const OVERLAY = {"mofo":' in scene


def _bank_plan():
    texts = {
        "gancho": "Você já teve a porta giratória travando no seu celular? Antes levava horas.",
        "falha_1": "A porta trava e o seu celular cai no chão.",
        "conserto_1": "Então você coloca as folhas. Como pás de ventilador separando o ar.",
        "falha_2": "A fila trava e o seu celular racha a tela.",
        "conserto_2": "Então você encaixa o eixo. Como eixo de carrossel.",
        "fecho": "Por isso a porta prende quem carrega metal, como chave e celular.",
    }
    return {"shots": [{"id": k, "text": v} for k, v in texts.items()], "ilustracoes": {"vitima": {
        "icone": "xicara", "texto": "", "mancha": "agua"}}}


def test_illustrator_only_keeps_drawings_the_scene_names():
    plan = _bank_plan()
    art = bl.illustrated(plan, {
        "vitima": {"icone": "celular", "mancha": "rachado"},
        "antes": {"icone": "relogio", "texto": "horas"}, "agora": {"icone": "cronometro", "texto": "segundos"},
        "comparacoes": {"conserto_1": "ventilador", "conserto_2": "carro"},
        "produtos": [{"icone": "casa", "texto": "casa"}, {"icone": "celular", "texto": "celular"}]})
    assert art["vitima"] == {"icone": "celular", "texto": "", "mancha": "rachado"}
    assert art["antes"]["texto"] == "HORAS" and art["agora"]["icone"] == "cronometro"
    assert art["comparacoes"] == {"conserto_1": {"icone": "ventilador", "texto": ""}}
    assert art["produtos"] == [{"icone": "celular", "texto": "CELULAR"}]
    assert bl.illustrated(plan, {"vitima": {"icone": "xicara"}}) == {}


def test_illustrator_runs_after_review_and_falls_back_quietly(tmp_path, monkeypatch):
    from autoshorts import library_production as prod

    (tmp_path / "review-response.json").write_text("{}")
    plan, repairs = _bank_plan(), []
    monkeypatch.setattr(prod, "agent_checkpoint", lambda out, role, messages, model: {
        "content": '```json\n{"vitima": {"icone": "celular", "mancha": "rachado"}}\n```'})
    bl.illustrate(plan, tmp_path, repairs)
    assert plan["ilustracoes"] == {"vitima": {"icone": "celular", "texto": "", "mancha": "rachado"}}
    assert "celular" in bl.illustrator_messages(plan)[1]["content"]

    def broken(*args):
        raise RuntimeError("Agent checkpoint needs inspection: illustrator")

    plan, repairs = _bank_plan(), []
    monkeypatch.setattr(prod, "agent_checkpoint", broken)
    bl.illustrate(plan, tmp_path, repairs)
    assert repairs == ["illustrator_fallback"] and plan["ilustracoes"]["vitima"]["icone"] == "xicara"


def test_comparison_after_pense_or_parece_also_counts():
    plan = {"shots": [{"id": "conserto_2", "text": "Então você coloca o tubo. Pense no tubo de uma seringa."},
                      {"id": "conserto_3", "text": "A matriz dá forma. Parece um saco de papel."}]}
    art = bl.illustrated(plan, {"comparacoes": {"conserto_2": "seringa", "conserto_3": "papel"}})
    assert art["comparacoes"] == {"conserto_2": {"icone": "seringa", "texto": ""},
                                  "conserto_3": {"icone": "papel", "texto": ""}}
    assert len(bl.ICONS) >= 470 and "turbofan" in bl.ICONS


def test_drawings_for_what_real_scripts_compare_with():
    assert len(bl.ICONS) >= 560
    assert bl.icon_for("x", "como uma broca que leva serragem") == "broca"
    assert bl.icon_for("x", "como o bico de um saco de confeitar") == "saco_de_confeitar"
    assert bl.icon_for("x", "a bandeja de amostras") == "bandeja"



def _long_plan():
    filler = " ".join(["a peça gira devagar e empurra o ar para fora da caixa de novo"] * 6)
    shots = [{"id": "gancho", "text": "Por que o ventilador não para de girar quando você desliga?", "events": []}]
    for n in range(1, 11):
        shots.append({"id": f"cena_{n}", "text": f"Então o motor liga. {filler}.",
                      "events": [{"word": "motor", "label": "MOTOR"}]})
    shots.append({"id": "cta", "text": "Segue para ver a próxima máquina por dentro.", "events": []})
    return {"shots": shots}


def test_editor_keeps_only_valid_shorter_middle_scenes():
    plan = _long_plan()
    assert bl.spoken_words(plan) > bl.WORD_CAP
    edits = bl.condensed(plan, {
        "cena_1": "Então o motor liga e a peça empurra o ar para fora da caixa.",  # ok
        "cena_2": "Então a peça empurra o ar para fora da caixa sem parar nunca.",  # lost the event word
        "cena_3": "O motor e o motor giram e empurram o ar para fora da caixa.",  # event word twice
        "cena_4": "Motor curto.",  # too short
        "gancho": "Por que gira?", "cta": "Segue.", "nada": "texto qualquer com mais de quarenta letras aqui"})
    assert edits == {"cena_1": "Então o motor liga e a peça empurra o ar para fora da caixa."}
    assert bl.condensed(plan, ["cena_1"]) == {}
    scenes = json.loads(bl.editor_messages(plan)[1]["content"])["cenas"]
    assert [s["id"] for s in scenes] == [f"cena_{n}" for n in range(1, 11)] and scenes[0]["manter"] == ["motor"]


def test_condense_runs_after_review_only_when_too_long_and_falls_back_quietly(tmp_path, monkeypatch):
    from autoshorts import library_production as prod

    short = "Então o motor liga e a peça empurra o ar para fora da caixa."
    calls = []

    def answer(out, role, messages, model):
        calls.append(role)
        assert role == bl.EDITOR
        return {"content": "```json\n" + json.dumps({f"cena_{n}": short for n in range(1, 11)}) + "\n```"}

    monkeypatch.setattr(prod, "agent_checkpoint", answer)
    plan, repairs = _long_plan(), []
    bl.sanitize(plan, DESCRIPTOR, repairs, tmp_path)
    assert calls == []  # no review yet: the writer's draft is never condensed
    (tmp_path / "review-response.json").write_text("{}")
    bl.sanitize(plan, DESCRIPTOR, repairs, tmp_path)
    assert calls == [bl.EDITOR] and "condense:10" in repairs and bl.spoken_words(plan) < bl.WORD_CAP
    assert plan["shots"][0]["text"].startswith("Por que") and plan["shots"][-1]["text"].startswith("Segue")
    bl.sanitize(plan, DESCRIPTOR, repairs, tmp_path)
    assert calls == [bl.EDITOR]  # under the cap: no second call

    def broken(*args):
        raise RuntimeError("Agent checkpoint needs inspection: condense")

    monkeypatch.setattr(prod, "agent_checkpoint", broken)
    plan, repairs = _long_plan(), []
    before = [s["text"] for s in plan["shots"]]
    bl.sanitize(plan, DESCRIPTOR, repairs, tmp_path)
    assert "condense_fallback" in repairs and [s["text"] for s in plan["shots"]] == before


def test_native_machine_without_camera_lists_still_gets_a_target_in_every_shot():
    chain = bl.parse_chain(chain_json(), MICRO, None)
    assert chain is not None
    sk = bl.skeleton(chain, CONTEXT)
    ids = {t["id"] for t in MICRO["targets"]}
    assert all(s["target"] in ids for s in sk["shots"])
    assert {s["target"] for s in sk["shots"] if s["camera"] in ("conjunto", "ator", "cta")} == {"carcaca"}


def test_camera_moves_written_inside_a_shot_are_dropped():
    plan = {"shots": [{"id": "gancho", "text": "t", "direction": {"expandedEffects": []}}, {"id": "cta", "text": "t"}]}
    repairs = []
    bl.sanitize(plan, DESCRIPTOR, repairs)
    assert "direction" not in plan["shots"][0] and repairs == ["drop_shot_direction:gancho"]



def test_victim_card_lists_only_the_shots_whose_speech_names_it():
    shots = [{"id": "gancho", "text": "Como o pão fica pronto?"},
             {"id": "falha_1", "text": "A água vaza e o seu pão molha."},
             {"id": "conserto_1", "text": "Então você encaixa o cano."},
             {"id": "falha_2", "text": "O motor para e nada acontece."},
             {"id": "fecho", "text": "E o seu pão sai perfeito."}]
    plan = {"shots": shots, bl.FIELD: [], "ilustracoes": {"vitima": {"icone": "pao", "texto": "", "mancha": "agua"}}}
    scene = bl.apply("cena", plan, DESCRIPTOR)
    assert '"cenas":["falha_1","fecho"]' in scene
    assert "cenas" not in plan["ilustracoes"]["vitima"]  # the plan itself never changes
    assert "\"palavras\":[\"pao\"]" in scene
    js = (bl.ASSETS / "library-illustrations-v1.js").read_text()
    assert "const HOLD = 3.8" in js and "COMPARING" in js


def test_misspelt_fixed_action_is_corrected_and_others_are_left_alone():
    plan = {"shots": [{"id": "a", "text": "t", "action": "demostracao_a"},
                      {"id": "b", "text": "t", "action": "encaixe_tampa"},
                      {"id": "c", "text": "t", "action": "default"}]}
    repairs = []
    bl.sanitize(plan, DESCRIPTOR, repairs)
    assert [s["action"] for s in plan["shots"]] == ["demonstracao_a", "encaixe_tampa", "default"]
    assert repairs == ["fix_action_spelling:a:demostracao_a"]


def test_cold_open_demonstration_owns_the_first_shot(monkeypatch, tmp_path):
    from autoshorts import library_demonstration as demo

    monkeypatch.setattr(demo, "read", lambda out, descriptor: {"cold_open": True, "camera": "detalhe", "target": "copo"})
    plan = {"shots": [{"id": "gancho", "text": "t", "camera": "ator", "target": "carcaca"}, {"id": "cta", "text": "t"}]}
    repairs = []
    bl.sanitize(plan, DESCRIPTOR, repairs, tmp_path)
    assert (plan["shots"][0]["camera"], plan["shots"][0]["target"]) == ("detalhe", "copo")
    assert repairs == ["restore_cold_open:gancho"]
    monkeypatch.setattr(demo, "read", lambda out, descriptor: {"cold_open": False, "camera": "detalhe", "target": "copo"})
    plan["shots"][0]["camera"], repairs = "ator", []
    bl.sanitize(plan, DESCRIPTOR, repairs, tmp_path)
    assert plan["shots"][0]["camera"] == "ator" and repairs == []


def test_part_admitted_only_in_the_other_camera_swaps_the_camera(monkeypatch, tmp_path):
    from autoshorts import library_demonstration as demo
    from autoshorts import library_models_v1 as models

    monkeypatch.setattr(demo, "read", lambda out, descriptor: None)
    monkeypatch.setattr(models, "camera_targets", lambda d, s: {"detalhe": ["copo"], "conjunto": ["carcaca", "vidro"]})
    plan = {"shots": [{"id": "a", "text": "t", "camera": "detalhe", "target": "vidro"},
                      {"id": "b", "text": "t", "camera": "detalhe", "target": "copo"},
                      {"id": "c", "text": "t", "camera": "conjunto", "target": "copo"},
                      {"id": "d", "text": "t", "camera": "detalhe", "target": "nada"}]}
    repairs = []
    bl.sanitize(plan, {**DESCRIPTOR, "expanded_model_id": "m@1"}, repairs, tmp_path)
    assert [s["camera"] for s in plan["shots"]] == ["conjunto", "detalhe", "detalhe", "detalhe"]
    assert repairs == ["admitted_camera:a:conjunto", "admitted_camera:c:detalhe"]


def test_skeleton_survives_an_added_shot_but_not_a_missing_or_reordered_one(tmp_path):
    bl.save_skeleton(tmp_path, {"shots": [{"id": "gancho", "camera": "ator", "target": "carcaca"},
                                          {"id": "falha_1", "camera": "detalhe", "target": "copo"},
                                          {"id": "cta", "camera": "cta", "target": "carcaca"}],
                                "buildLoop": [{"shot_id": "falha_1", "falha": {"tipo": "vaza", "alvo": "copo"}}],
                                "ilustracoes": {"vitima": {"icone": "camisa", "texto": "", "mancha": "molhado"}}})
    shot = lambda i, camera="conjunto", target="carcaca": {"id": i, "camera": camera, "target": target}
    plan, repairs = {"shots": [shot("gancho"), shot("falha_1"), shot("retorno", "detalhe", "laminas"), shot("cta")]}, []
    bl.enforce_skeleton(plan, tmp_path, repairs)
    assert [(s["camera"], s["target"]) for s in plan["shots"]] == [
        ("ator", "carcaca"), ("detalhe", "copo"), ("detalhe", "laminas"), ("cta", "carcaca")]
    assert plan[bl.FIELD][0]["shot_id"] == "falha_1" and plan["ilustracoes"]["vitima"]["icone"] == "camisa"
    assert "build_skeleton_extra_shots:retorno" in repairs
    for ids in (["gancho", "cta"], ["falha_1", "gancho", "cta"], ["gancho", "falha_1", "falha_1", "cta"]):
        plan, repairs = {"shots": [shot(i) for i in ids]}, []
        bl.enforce_skeleton(plan, tmp_path, repairs)
        assert repairs == ["build_skeleton_ids_changed"] and bl.FIELD not in plan


def test_editor_gives_each_scene_a_maximum_and_passes_again_while_too_long(tmp_path, monkeypatch):
    from autoshorts import library_production as prod

    scenes = json.loads(bl.editor_messages(_long_plan())[1]["content"])["cenas"]
    assert all(8 <= s["maximo"] < s["palavras"] for s in scenes)
    roles = []

    def timid(out, role, messages, model):  # cuts one word per scene, like the free model did
        roles.append(role)
        cenas = json.loads(messages[1]["content"])["cenas"]
        return {"content": json.dumps({s["id"]: " ".join(s["fala"].split()[:-1]) for s in cenas})}

    monkeypatch.setattr(prod, "agent_checkpoint", timid)
    (tmp_path / "review-response.json").write_text("{}")
    plan, repairs = _long_plan(), []
    bl.sanitize(plan, DESCRIPTOR, repairs, tmp_path)
    assert roles == ["condense", "condense-2", "condense-3"]
    assert [r for r in repairs if r.startswith("condense")] == ["condense:10", "condense-2:10", "condense-3:10"]



def test_application_reaches_hook_ending_writer_and_card():
    raw = json.loads(chain_json())
    raw["aplicacao"] = {"onde": "umas quatrocentas dessas, empilhadas, movem um ônibus", "icone": "ônibus"}
    raw["vitima"] = "o ônibus"
    chain = bl.parse_chain(json.dumps(raw), MICRO, CAPS)
    assert chain["aplicacao"].startswith("umas quatrocentas")
    assert chain[bl.ILLUSTRATIONS]["aplicacao"] == {"icone": "onibus", "texto": ""}
    sk = bl.skeleton(chain, CONTEXT)
    assert "mostre onde ela trabalha de verdade (umas quatrocentas" in sk["shots"][0]["papel"]
    ending = next(s for s in sk["shots"] if s["id"] == "fecho")["papel"]
    assert "uso real" in ending and "movem um ônibus" in ending
    assert sk["aplicacao"].endswith("um ônibus") and sk[bl.ILLUSTRATIONS]["aplicacao"]["icone"] == "onibus"
    assert "roteiro_base.aplicacao" in bl.WRITING and "roteiro_base.aplicacao" in bl.REVIEW
    assert "o seu celular" not in bl.CHAIN_SYSTEM and "\"aplicacao\"" in bl.CHAIN_SYSTEM


def test_chain_without_application_is_unchanged():
    chain = bl.parse_chain(chain_json(), MICRO, CAPS)
    assert chain["aplicacao"] == "" and "aplicacao" not in chain[bl.ILLUSTRATIONS]
    sk = bl.skeleton(chain, CONTEXT)
    assert "aplicacao" not in sk and "trabalha de verdade" not in sk["shots"][0]["papel"]


def test_application_card_shows_where_the_voice_names_it():
    shots = [{"id": "gancho", "text": "Já viu um ônibus soltar só água?"},
             {"id": "falha_1", "text": "O ônibus engasga no ponto."},
             {"id": "fecho", "text": "É isso que move o seu ônibus."},
             {"id": "cta", "text": "Siga o canal."}]
    plan = {"shots": shots, bl.FIELD: [], "ilustracoes": {"aplicacao": {"icone": "onibus", "texto": ""}}}
    bl.validate_illustrations(plan)
    scene = bl.apply("cena", plan, DESCRIPTOR)
    assert '"aplicacao":{"icone":"onibus","texto":"","cenas":["gancho","fecho"],"palavras":["onibus"]}' in scene
    assert "cenas" not in plan["ilustracoes"]["aplicacao"]
    assert "slots.app" in (bl.ASSETS / "library-illustrations-v1.js").read_text()



def test_speech_digits_become_words_and_events_still_match():
    p = {"title": "Por que 88% sai?", "shots": [
        {"id": "gancho", "text": "São 14 conchas e 88% de rendimento a 1.500 rpm.",
         "events": [{"word": "88%", "label": "RENDIMENTO"}]},
        {"id": "fecho", "text": "A carcaca protege as 2 pás.", "events": [{"word": "carcaca", "label": "X"}]},
        {"id": "cta", "text": "Siga o canal Colheita 3D."}]}
    repairs = []
    bl.speak_numbers(p, repairs)
    assert p["shots"][0]["text"] == ("São catorze conchas e oitenta e oito por cento de rendimento a mil e "
                                     "quinhentas rotações por minuto.")
    assert p["shots"][0]["events"][0]["word"] == "oitenta e oito por cento"
    assert p["shots"][1]["text"] == "A carcaça protege as duas pás." and p["shots"][1]["events"][0]["word"] == "carcaça"
    assert p["shots"][2]["text"] == "Siga o canal Colheita 3D." and p["title"] == "Por que 88% sai?"
    assert repairs == ["speak_numbers:gancho,fecho"]
    bl.speak_numbers(p, repairs)
    assert repairs == ["speak_numbers:gancho,fecho"]  # already in words: nothing more to do


def test_part_names_from_ids_get_their_accents():
    assert bl.spoken("carcaca") == "carcaça" and bl.spoken("valvulaEntrada") == "válvula entrada"
    assert bl.spoken("compressor0") == "compressor"


def test_event_number_agrees_like_the_speech():
    p = {"shots": [{"id": "gancho", "text": "Você liga a 2900 rpm.", "events": [{"word": "2900", "label": "RPM"}]}]}
    bl.speak_numbers(p, [])
    assert p["shots"][0]["events"][0]["word"] == "duas mil e novecentas"
    assert p["shots"][0]["events"][0]["word"] in p["shots"][0]["text"]


def test_close_backdrop_runs_last_with_the_shot_cameras():
    p = plan()
    scene = bl.apply("x={update(t){model.atualizar(t);}}", p, DESCRIPTOR)
    module = (bl.ASSETS / "library-close-backdrop-v1.js").read_text()
    head = module.split("__LIBRARY_CLOSE_BACKDROP__", 1)[0]
    assert scene.count(head) == 1 and "__LIBRARY_CLOSE_BACKDROP__" not in scene
    tail = scene.split(head, 1)[1]
    config = json.loads(tail.split(";", 1)[0])
    assert config["intensidade"] == 1 and config["desfoque"] == 0.8
    assert [s["camera"] for s in config["shots"]] == ["ator", "conjunto", "conjunto", "cta"]
    assert scene.endswith(tail)  # the last module: after staging, the framing and the scenery kits


def test_long_phrases_keep_the_actor_gesture_in_the_rig_range():
    # The cinematic executor is hash-pinned; the build-loop runtime clamps the gesture around each cozy actor.
    js = (bl.ASSETS / "library-build-loop-v1.js").read_text()
    assert "Math.min(12, Math.max(0.35, cfg.duracao))" in js and "/^MPCozy\\w*V\\d+$/" in js

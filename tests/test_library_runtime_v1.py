import json
import subprocess
from datetime import datetime
from unittest.mock import Mock

import pytest

from autoshorts import library_models_v1 as models
from autoshorts import library_production as production
from autoshorts.library_runtime_policy import require_renderer
from autoshorts.library_runtime_policy import preview_warnings


@pytest.fixture(autouse=True)
def _no_style_retirement(monkeypatch, tmp_path_factory):
    """These tests pin the director contract itself, not the shipped style review."""
    monkeypatch.setattr(models, "RETIRED", tmp_path_factory.mktemp("retired") / "none.json")


@pytest.mark.parametrize(("rewind", "last_spoken_end", "can_rewind"), [
    (False, 4.36, False), (True, 3.71, True), (True, 4.36, True), (True, 4.72, False),
])
def test_opening_result_replays_final_assembly_then_returns_to_initial_parts(rewind, last_spoken_end, can_rewind):
    from autoshorts import library_demonstration as demo

    config = {
        "namespace": "Model",
        "initial_parts": ["base"],
        "initial_controls": {"giro": 0},
        "steps": [
            {"id": "montagem_disco", "add": ["disco"]},
            {"id": "montagem_giro", "animate": "giro"},
        ],
        "states": [{"giro": 0}, {"giro": 1}],
        "cues": ["entra", "gira"],
        "resultCue": "funciona",
    }
    runtime = (demo.ASSETS / "library-assembly-demo-v1.js").read_text()
    runtime = demo.with_opening_result(runtime, assembly_sound=False, rewind=rewind)
    bootstrap = """
const assert = require('node:assert/strict');
globalThis.window = globalThis;
let model;
globalThis.K = {Model: {criar() {
  return {
    partes: {base: {}, disco: {}},
    grupo: {updateMatrixWorld() {}},
    atualizar(time, controls) {
      this.partes.base.visible = this.partes.disco.visible = true;
      return controls.giro;
    },
  };
}}};
globalThis.CENA = {montar() {model = K.Model.criar();}, cena() {}, capa() {}};
"""
    assertions = f"const lastSpokenEnd = {last_spoken_end};\n" + """
const phrases = [[0,'pergunta'], [2,'funciona'], [5,'entra'], [8,'gira'], [12,'fim']];
CENA.montar({total: 13, frases: phrases.map(([inicio, texto]) => ({
  inicio, palavras: [{texto, inicio: inicio + .3, fim: inicio === 2 ? lastSpokenEnd : inicio + .6}],
}))});
assert.equal(AUTOSHORTS_ASSEMBLY_CUES.resultado, 2.3);
assert.equal(model.atualizar(3.6), 1);
assert.equal(model.partes.disco.visible, true);
assert.equal(model.atualizar(5.1), 0);
assert.equal(model.partes.disco.visible, false);
assert.equal(model.atualizar(10), 1);
assert.equal(model.atualizar(3.6), 1);
"""
    if can_rewind:
        assertions += """
const interval = AUTOSHORTS_RESULT_REWIND;
assert.equal(interval.end, 5);
assert.ok(interval.start >= lastSpokenEnd + .06);
assert.equal(interval.motionEnd, Math.min(interval.end, interval.start + .85));
assert.ok(interval.start > AUTOSHORTS_ASSEMBLY_CUES.resultado + 1.2);
model.atualizar(interval.start - .01);
assert.equal(model.partes.disco.visible, true);
model.atualizar(interval.end - .01);
assert.equal(model.partes.disco.visible, false);
if (interval.motionEnd < interval.end) {
  model.atualizar((interval.motionEnd + interval.end) / 2);
  assert.equal(model.partes.disco.visible, false);
}
model.atualizar(interval.start - .01);
assert.equal(model.partes.disco.visible, true);
"""
    elif rewind:
        assertions += "assert.equal(AUTOSHORTS_RESULT_REWIND, null);\n"
    script = bootstrap + runtime.replace("__ASSEMBLY_CONFIG__", json.dumps(config)) + assertions
    result = subprocess.run(["node", "-"], input=script, text=True, capture_output=True, timeout=10)
    assert result.returncode == 0, result.stderr


def test_assembly_cue_follows_the_command_after_the_question():
    from autoshorts import library_demonstration as demo

    step = {"id": "montagem_disco", "animate": "fase"}
    shot = {
        "id": "disco", "action": step["id"],
        "text": "Por que o disco gira solto? A resposta: gire o disco sem encostar nas pastilhas.",
        "events": [{"word": "gira", "label": "Disco livre no eixo"}],
    }
    repairs = []
    demo.align_assembly_cues([{"action": "default"}, shot], {"steps": [step]}, repairs, prefer_answer=True)
    assert shot["events"] == [{"word": "gire", "label": "Disco livre no eixo"}]
    assert repairs == ["align_assembly_action_disco"]


def test_discovery_assembly_can_announce_the_first_step():
    from autoshorts.library_creative_v1 import check_discovery_questions

    first = (
        "Vamos montar esse freio por partes. Primeiro, gire o disco no eixo. "
        "Repara na marca amarela. Ela dá uma volta inteira quando a peça ainda gira sem as pastilhas encostarem."
    )
    follow_up = (
        "O que muda quando a pastilha encosta? Ela cria atrito e diminui o giro. "
        "A marca amarela ajuda a perceber como a roda vai perdendo velocidade aos poucos até parar."
    )
    shots = [{}, {}, {"id": "disco", "text": first}, {"id": "pastilha", "text": follow_up}, {}]
    demonstration = {"steps": [{}, {}]}
    check_discovery_questions(shots, demonstration, assembly_intro=True)
    with pytest.raises(ValueError, match="perguntas causais"):
        check_discovery_questions(shots, demonstration)
    shots[3]["text"] = follow_up.replace("?", ".")
    with pytest.raises(ValueError, match="perguntas causais"):
        check_discovery_questions(shots, demonstration, assembly_intro=True)


@pytest.mark.parametrize(('target_admitted', 'camera', 'split'), [
    (True, 'detalhe', False), (True, 'detail', False), (True, 'detail', True), (False, 'detail', False),
])
def test_director_selects_and_pins_compatible_resource(tmp_path, monkeypatch, target_admitted, camera, split):
    row = next(r for r in models.catalog()['models'].values()
               if r['descriptor']['slug'] == 'motor-aberto')
    model_id = row['descriptor']['expanded_model_id']
    from autoshorts.library_cast_v1 import actors, environments
    proof = {
        'answer': 'A biela liga o vaivém do pistão ao giro do eixo.',
        'target': 'biela' if target_admitted else 'peca_inventada',
        'camera': camera,
        'visible_change': 'A biela acompanha o pistão enquanto o eixo gira.',
    }
    result = {
        'topic': 'Como este mecanismo transmite movimento?',
        'model_id': model_id, 'reason': 'Os alvos permitem mostrar a transmissão.',
        'proof': proof,
        'actor_id': next(iter(actors())), 'scene_id': next(k for k,r in environments().items() if 'oficina-mecanica' in r['name']),
        'composition': {'profile':'interior','vegetation':'none','buildings':'none','sky':'none','reason':'Oficina como lugar de uso.'},
    }
    if split:
        result.pop('proof')
        content = json.dumps(result) + ',' + json.dumps({'proof': proof})[1:]
    else:
        content = json.dumps(result)
    complete = Mock(return_value={'content': content})
    monkeypatch.setattr(production, 'complete', complete)
    if not target_admitted:
        with pytest.raises(ValueError, match='proof target is not admitted'):
            models.descriptor_for_plan('motor-aberto', tmp_path, [], {})
        assert not (tmp_path / 'asset-direction.json').exists()
        assert not (tmp_path / models.MARKER).exists()
        assert complete.call_count == 1
        return
    selected = models.descriptor_for_plan('motor-aberto', tmp_path, [], {})
    assert selected['expanded_model_id'] == model_id
    assert models.descriptor_for_plan('motor-aberto', tmp_path, [], {}) == selected
    assert complete.call_count == 1
    assert (tmp_path/'asset-cast-v1.json').exists()
    assert json.loads((tmp_path / 'asset-direction.json').read_text())['proof'] == (proof | {'camera': 'detalhe'})


def test_interrupted_director_is_not_replayed(tmp_path, monkeypatch):
    (tmp_path / 'asset-director-started.json').write_text('{}')
    complete = Mock()
    monkeypatch.setattr(production, 'complete', complete)
    with pytest.raises(RuntimeError, match='needs inspection'):
        models.descriptor_for_plan('motor-aberto', tmp_path, [], {})
    complete.assert_not_called()


def test_director_suggests_a_compatible_reusable_kit(tmp_path, monkeypatch):
    from autoshorts import library_scene_kits_v1 as kits, library_runtime_policy
    from autoshorts.library_cast_v1 import actors, environments, selected
    from autoshorts.library_operations import pinned_descriptor

    runtime = library_runtime_policy.settings() | {"scene_kit_selection_v2": True}
    monkeypatch.setattr(library_runtime_policy, "settings", lambda: runtime)
    descriptor = next(
        row["descriptor"] for row in models.catalog()["models"].values()
        if "mp-m02112-aspiradores-v1.js@" in row["descriptor"]["expanded_model_id"]
    )
    scene = next(key for key, row in environments().items() if "oficina-mecanica" in row["name"])
    reply = {
        "topic": "O que faz a sujeira subir pelo aspirador?",
        "model_id": descriptor["expanded_model_id"],
        "actor_id": next(iter(actors())),
        "scene_id": scene,
        "kit_id": "cozinha-quintal-servico",
        "reason": "Mostra a circulação de ar no aparelho de limpeza.",
        "proof": {"answer": "O motor puxa o ar junto com a sujeira.", "target": "mangueira",
                  "camera": "detalhe", "visible_change": "As marcas de fluxo seguem pela mangueira."},
        "composition": {"profile": "interior", "vegetation": "none", "buildings": "none",
                        "sky": "none", "reason": "Aparelho usado em casa."},
    }
    complete = Mock(return_value={"content": json.dumps(reply)})
    monkeypatch.setattr(production, "complete", complete)
    out = tmp_path / "eureca-rapida-library-ai"
    out.mkdir()
    native = pinned_descriptor("eureca-rapida")
    chosen = models.descriptor_for_plan("eureca-rapida", out, [], native)
    request = json.loads(complete.call_args.args[0][1]["content"])
    candidate = next(model for model in request["candidates"] if model["model_id"] == reply["model_id"])
    # The channel's acervo background comes first; the older kits stay as alternatives.
    # The channel's acervo background comes first; shared backgrounds and the older kits stay as alternatives.
    assert candidate["compatible_kits"][0] == "acervo-oficina-inventor"
    assert reply["kit_id"] in candidate["compatible_kits"]
    cast = selected(out, chosen)
    receipt = kits.prepare(out, chosen, cast)
    assert receipt["source"] == "director"
    assert receipt["assembly"] == "kit-cozinha-quintal-servico"
    assert kits.freeze(out, chosen, cast, "esquina-comercial-noite") == receipt
    fallback = kits.freeze(tmp_path / "fallback", chosen, cast, "esquina-comercial-noite")
    assert fallback["source"] == "compatibility"
    assert fallback["assembly"] == "kit-acervo-oficina-inventor"
    assert complete.call_count == 1


def test_prism_cannot_fall_back_to_default_lens_before_writing(tmp_path, monkeypatch):
    from autoshorts.library_demonstration import RECIPES
    from autoshorts.library_operations import prepare_plan

    optical_model = next(key for key, cases in RECIPES.items() if "prisma_espectro" in cases)
    complete = Mock(return_value={"content": json.dumps({
        "topic": "Por que a luz branca vira arco-íris num prisma?",
        "model_id": optical_model,
        "demonstration_id": "default",
        "scene_id": "unused",
        "actor_id": "unused",
        "composition": {},
        "reason": "Prisma triangular.",
        "proof": {"answer": "O prisma desvia cada cor de um jeito.", "target": "raios",
                  "camera": "detalhe", "visible_change": "As cores se separam ao sair do prisma."},
    })})
    monkeypatch.setattr(production, "complete", complete)

    with pytest.raises(ValueError, match="unverified demonstration"):
        prepare_plan("lente-aberta", tmp_path, [])

    assert complete.call_count == 1
    assert not (tmp_path / "writer-started.json").exists()
    assert not (tmp_path / models.MARKER).exists()


def test_verified_split_is_offered_in_regular_production(tmp_path, monkeypatch):
    from autoshorts import library_demonstration as demo
    from autoshorts.library_cast_v1 import environments
    from autoshorts.library_operations import pinned_descriptor

    model_id = next(model for model, choices in demo.RECIPES.items() if "trajeto_do_calor" in choices)
    scene_id = next(key for key, row in environments().items() if "quarto-sala" in row["name"])
    reply = {
        "topic": "Pra onde vai o calor do quarto?",
        "model_id": model_id,
        "demonstration_id": "trajeto_do_calor",
        "episode_format": "compact",
        "actor_id": "MPCozyEngenheiroMecanicoV1",
        "scene_id": scene_id,
        "reason": "As duas unidades permitem acompanhar o calor do quarto.",
        "proof": {"answer": "A unidade de fora libera o calor do quarto.", "target": "ar_interno",
                  "camera": "detalhe", "visible_change": "O circuito liga as duas unidades."},
        "composition": {"profile": "interior", "vegetation": "none", "buildings": "none",
                        "sky": "none", "reason": "Split de uso doméstico."},
    }
    complete = Mock(return_value={"content": json.dumps(reply)})
    monkeypatch.setattr(production, "complete", complete)
    slug = "engenharia-em-3d"
    chosen = models.descriptor_for_plan(slug, tmp_path, [], pinned_descriptor(slug))
    request = json.loads(complete.call_args.args[0][1]["content"])
    candidate = next(row for row in request["candidates"] if row["model_id"] == model_id)
    assert candidate["demonstrations"][0]["id"] == "trajeto_do_calor"
    demonstration = demo.read(tmp_path, chosen)
    assert demonstration["beats"][-1]["target"] == "ar_externo"
    saved = json.loads((tmp_path / 'asset-direction.json').read_text())['proof']
    assert saved['visible_change'] == demonstration['change']
    assert saved['target'] == demonstration['target']
    assert complete.call_count == 1


def test_regular_selector_can_commission_disc_brake_assembly(tmp_path, monkeypatch):
    from autoshorts import library_demonstration as demo
    from autoshorts.library_cast_v1 import actors, environments
    from autoshorts.library_operations import pinned_descriptor

    choice = 'freio_a_disco_em_etapas'
    model_id = next(key for key, choices in demo.RECIPES.items() if choice in choices)
    spec = demo.RECIPES[model_id][choice]
    reply = {
        'topic': spec['question'], 'model_id': model_id, 'demonstration_id': choice,
        'episode_format': 'compact', 'actor_id': next(iter(actors())),
        'scene_id': next(k for k, row in environments().items() if 'oficina-mecanica' in row['name']),
        'reason': 'A bancada permite ver o disco e a entrada das pastilhas.',
        'proof': {'answer': 'O atrito tira velocidade do disco.', 'target': 'disco', 'camera': 'detalhe',
                  'visible_change': 'O disco desacelera quando as pastilhas encostam.'},
        'composition': {'profile': 'interior', 'vegetation': 'none', 'buildings': 'none',
                        'sky': 'none', 'reason': 'Bancada de oficina.'},
    }
    complete = Mock(return_value={'content': json.dumps(reply)})
    monkeypatch.setattr(production, 'complete', complete)
    chosen = models.descriptor_for_plan('motor-aberto', tmp_path, [], pinned_descriptor('motor-aberto'),
                                       prefer_construction=True)
    saved = json.loads((tmp_path / 'asset-direction.json').read_text())
    assert saved['episode_format'] == 'standard'
    assert demo.read(tmp_path, chosen)['steps'] == spec['steps']
    measured = json.loads((tmp_path / demo.MARKER).read_text())['evidence']['measured']
    assert measured['rotorRPM'] == pytest.approx([60, 30, 0])
    request = json.loads(complete.call_args.args[0][1]['content'])
    assert request['commission']['required_demonstration']['id'] == choice
    assert models.construction_choice({choice: spec}, [spec['question'].upper()]) is None
    complete.assert_called_once()


@pytest.mark.parametrize(('issue', 'visible', 'accepted'), [
    ('câmera parada: quadro fixo', True, True),
    ('câmera parada: quadro fixo', False, False),
    ('peça escondida atrás da carcaça', True, False),
])
@pytest.mark.parametrize("opening_result", [False, True])
def test_assembly_hold_requires_visible_proof_and_no_other_issues(tmp_path, issue, visible, accepted, opening_result):
    from autoshorts import library_demonstration as demo

    choice = 'cilindro_em_etapas'
    model_id = next(key for key, choices in demo.RECIPES.items() if choice in choices)
    spec = demo.RECIPES[model_id][choice]
    shots = [{'id': 'gancho', 'action': 'default'}]
    if opening_result:
        shots.append(dict(id="resultado", action=demo.RESULT, target=spec["target"], camera=spec["camera"]))
    first_step = len(shots)
    shots += [
        dict(id=step['id'], target=step['target'], camera=step['camera'], action=step['id'], events=[{}])
        for step in spec['steps']
    ]
    base = tmp_path / 'testes'
    base.mkdir()
    (tmp_path / 'cena.js').write_text('compiled')
    (tmp_path / 'roteiro.json').write_text('{}')
    (base / 'revisao.txt').write_text('RESULTADO: CORRIGIR (1 coisa pra corrigir).')
    (base / 'cenas.json').write_text(json.dumps({'cenas': [
        {'plano': shot['id'], 'corrigir': [issue] if i == 1 else []} for i, shot in enumerate(shots)
    ]}))
    files = ('cena.js', 'roteiro.json', 'testes/revisao.txt', 'testes/cenas.json')
    hashes = {name: models.sha((tmp_path / name).read_bytes()) for name in files}
    rows = [dict(shot=s['id'], action=s['action'], target=s['target'],
                 samples=[dict(passed=visible if not opening_result else True, visible_pixels=32)] * 2)
            for s in shots[first_step:]]
    report = {'assembly_hashes': hashes, 'assembly': rows}
    if opening_result:
        report["opening_result"] = {
            "shot": "resultado", "target": spec["target"],
            "samples": [dict(passed=visible, visible_pixels=32)] * 2,
        }
    (base / 'library-spoken-cues.json').write_text(json.dumps(report))
    build = dict(native={'expanded_model_id': model_id}, demonstration=spec,
                 plan={'shots': shots}, scene_sha256=hashes['cena.js'], writing_version=5 if opening_result else 4)
    assert demo.fixed_assembly_camera_passed(tmp_path, build) is accepted


def test_new_verified_opening_requires_the_machine_at_the_start():
    from autoshorts.library_demonstration import RECIPES, validate_shots

    spec = next(cases["prisma_espectro"] for cases in RECIPES.values() if "prisma_espectro" in cases)
    mechanism = {"camera": "detalhe", "target": "raios", "action": "default"}
    actor = dict(mechanism, camera="ator")
    validate_shots([actor, mechanism], spec)
    opening = dict(spec, cold_open=True)

    with pytest.raises(ValueError, match="Opening must show"):
        validate_shots([actor, mechanism], opening)
    with pytest.raises(ValueError, match="Opening must show"):
        validate_shots([dict(mechanism, target="base"), mechanism], opening)
    validate_shots([mechanism, actor], opening)


@pytest.mark.parametrize('current_request', [True, False])
def test_native_channel_also_gets_dynamic_actor_and_scene(tmp_path, monkeypatch, current_request):
    from autoshorts.library_operations import pinned_descriptor
    from autoshorts.library_cast_v1 import environments, selected
    native = pinned_descriptor('prato-limpo')
    scene = next(k for k, r in environments().items() if 'cozinha' in r['name'])
    reply = {
        'topic': 'Como funciona este processo?', 'model_id': 'native',
        'actor_id': 'MPCozyCozinheiraDemonstradoraV1', 'scene_id': scene,
        'reason': 'Cozinha e apresentadora compatíveis com o tema.',
        'episode_format': 'compact',
        'composition': {'profile':'interior','vegetation':'none','buildings':'none','sky':'none','reason':'Ambiente de preparo.'},
    }
    if current_request:
        reply['proof'] = {
            'answer': 'O tubo dá tempo para o leite ficar quente enquanto passa.',
            'target': 'retencao', 'camera': 'detalhe', 'visible_change': 'O fluxo percorre a espiral.',
        }
    response = {'content': json.dumps(reply)}
    complete = Mock(return_value=response)
    monkeypatch.setattr(production, 'complete', complete)
    if not current_request:
        (tmp_path / 'asset-director-request.json').write_text(json.dumps([{
            'role': 'user', 'content': json.dumps({'cast_catalog': {'composition_contract': 1},
                                                  'demonstration_contract': 5}),
        }]))
        (tmp_path / 'asset-director-response.json').write_text(json.dumps(response))
    assert models.descriptor_for_plan('prato-limpo', tmp_path, [], native) == native
    assert selected(tmp_path, native)['actor']['id'] == 'MPCozyCozinheiraDemonstradoraV1'
    decision = json.loads((tmp_path / 'asset-direction.json').read_text())
    assert decision['episode_format'] == 'compact'
    assert decision.get('proof') == reply.get('proof')
    assert complete.call_count == int(current_request)


def test_director_cannot_invent_actor_or_scene(tmp_path, monkeypatch):
    from autoshorts.library_operations import pinned_descriptor
    monkeypatch.setattr(production, 'complete', Mock(return_value={'content': json.dumps({
        'topic': 'Como funciona?', 'model_id': 'native', 'actor_id': 'inventado',
        'scene_id': 'inventado', 'reason': 'Escolha inválida.',
        'proof': {'answer':'A linha guia o produto.', 'target':'retencao', 'camera':'detalhe',
                  'visible_change':'O fluxo passa pela retenção.'},
        'composition':{'profile':'interior','vegetation':'none','buildings':'none','sky':'none','reason':'Teste'}})}))
    with pytest.raises(ValueError, match='unlisted scene or actor'):
        models.descriptor_for_plan('prato-limpo', tmp_path, [], pinned_descriptor('prato-limpo'))


def test_automatic_publication_expires_in_local_time(monkeypatch):
    from autoshorts.library_runtime_policy import auto_schedule_enabled

    monkeypatch.setenv("AUTOSHORTS_3D_AUTO_SCHEDULE", "1")
    monkeypatch.setenv("AUTOSHORTS_3D_AUTO_SCHEDULE_UNTIL", "2026-11-24T00:00:00-03:00")
    assert auto_schedule_enabled(now=datetime.fromisoformat("2026-11-24T02:59:59+00:00"))
    assert not auto_schedule_enabled(now=datetime.fromisoformat("2026-11-24T03:00:00+00:00"))


def test_gpu_gate_rejects_software():
    require_renderer({'renderer': 'ANGLE AMD Radeon RX 590'})
    with pytest.raises(RuntimeError, match='CPU/software'):
        require_renderer({'renderer': 'ANGLE SwiftShader'})


def test_preview_keeps_visual_and_duration_problems_as_warnings():
    warnings = preview_warnings('RESULTADO: CORRIGIR', 98.16, True)
    assert len(warnings) == 2
    with pytest.raises(RuntimeError, match='visual review'):
        preview_warnings('RESULTADO: CORRIGIR', 110, False)
    with pytest.raises(RuntimeError, match='outside target'):
        preview_warnings('RESULTADO: APROVADO', 98.16, False)


def test_preview_cannot_ignore_invalid_duration():
    with pytest.raises(RuntimeError, match='Invalid timeline'):
        preview_warnings('RESULTADO: APROVADO', float('nan'), True)


def test_compact_target_does_not_change_length_checks_of_standard_episodes():
    from autoshorts.library_runtime_policy import episode_length

    approved = 'RESULTADO: APROVADO'
    compact = episode_length({'cold_open': True, 'compact': True})
    assert preview_warnings(approved, 59.21, False, duration_range=compact.duration) == []
    with pytest.raises(RuntimeError, match='outside target'):
        preview_warnings(approved, 59.21, False)
    with pytest.raises(RuntimeError, match='outside target'):
        preview_warnings(approved, 90, False, duration_range=compact.duration)

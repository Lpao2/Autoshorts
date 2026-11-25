import pytest
from autoshorts.library_cast_v1 import scene_choices
from autoshorts.library_composition import resolve
from autoshorts.library_background_v2 import composition


def test_home_tap_uses_room_candidates_with_complete_dependencies():
    rows=scene_choices('casa-em-corte','Como funciona a torneira?')
    assert rows and not any('agua-modular' in r['name'] for r in rows)
    kitchen=next(r for r in rows if r['name']=='mp-cozinha-v1.js')
    assert {'MPParedesV1','MPAmbientesInternosV1'} <= set(kitchen['dependencies'])


def test_residential_room_keeps_interior_and_forbids_generic_filler():
    choice={'profile':'residential','vegetation':'none','buildings':'none','sky':'none','reason':'Cozinha residencial.'}
    scene={'name':'mp-cozinha-v1.js'}
    assert resolve(scene,choice)['profile']=='interior'
    with pytest.raises(ValueError):
        resolve(scene,dict(choice,buildings='library_neighborhood',sky='day'))


def test_model_that_contains_the_house_owns_the_setting():
    kitchen = {'scene': {'name': 'mp-cozinha-v1.js'}}
    house = composition({'namespace': 'K.MPCasaModularV1'}, kitchen)
    worksite = composition({'namespace': 'K.MPCasaModularV1'}, kitchen, version=3)
    urban = composition({'namespace': 'K.MPRuaCorteV1'}, None, version=3)
    tap = composition({'namespace': 'MPM02100TorneirasV1'}, kitchen)

    assert (house['owner'], house['place']) == ('model', 'neighborhood')
    assert (worksite['owner'], worksite['place'], worksite['vegetation']) == ('model', 'worksite', 'none')
    assert urban['place'] == 'neighborhood'
    assert (tap['owner'], tap['place'], tap['sky']) == ('selected_scene', 'none', 'none')


def test_rural_population_stays_outside():
    native = {'slug': 'colheita-3d', 'environment_mode': 'outdoor'}
    scenery = {'scene': {'name': 'mp-montanhas-vales-v1.js'}}
    assert composition(native, scenery)['place'] == 'pasture'
    assert composition(native, {'scene': {'name': 'mp-armazem-industrial-v1.js'}})['place'] == 'none'

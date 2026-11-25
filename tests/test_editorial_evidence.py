import pytest
from autoshorts.editorial_evidence import build_report


def scene(mudanca='Instalar a peça no mecanismo.'):
    return {'frases': [
        {'plano': 'a', 'texto': 'O motor permite girar o eixo.',
         'mostra': ['eixo'], 'objetoMovel': 'eixo', 'mudancaVisual': mudanca},
        {'plano': 'b', 'texto': 'Agora compreendemos a máquina.',
         'mostra': ['motor'], 'mudancaVisual': mudanca},
        {'plano': 'c', 'texto': 'O resultado aparece.',
         'mostra': ['produto'], 'mudancaVisual': mudanca},
    ]}


def test_never_certifies_editorial_quality_even_when_visual_qa_passes():
    dense = {'passed': True, 'subject_pixels': [
        {'plan': 'a', 'objects': [{'id': 'eixo', 'passed': True}]}],
        'object_motion': [{'plan':'a','targets':{'eixo':{'distinct_transforms':3}}}],
    }
    r = build_report(scene(), dense)
    assert r['julgamento_editorial'] == 'PENDENTE_REVISAO_HUMANA'
    assert r['planos'][0]['sinal_tecnico'] == 'SEM_FALHA_NAS_MEDICOES_DISPONIVEIS'
    assert r['planos'][0]['avaliacao_humana']['demonstracao_corresponde_fala'] is None


def test_flags_bad_visibility_and_does_not_treat_it_as_proof():
    dense = {'passed': False, 'subject_pixels': [
        {'plan': 'a', 'objects': [{'id': 'eixo', 'passed': False}]}]}
    p = build_report(scene(), dense)['planos'][0]
    assert p['sinal_tecnico'] == 'FALHA_MEDIDA'
    assert 'objeto_essencial_falhou_visibilidade' in p['alertas']


def test_generic_repeated_visual_descriptions_are_warning_not_block():
    r = build_report(scene(), {})
    assert len(r['planos']) == 3
    assert 'descricao_visual_repetida_3_ou_mais_planos' in r['planos'][0]['alertas']
    assert r['julgamento_editorial'] == 'PENDENTE_REVISAO_HUMANA'


def test_installation_samples_are_used_and_failed_installation_is_flagged():
    s = scene()
    s['montagemGuiada'] = {'version': 1, 'subject': 'machine', 'components':[
        {'id':'motor','object_id':'motor','cue':{'plan':'a','word':'motor'},
         'need':'movimento','function':'rodar'}]}
    d = {'subject_pixels':[{'plan':'a','objects':[{'id':'eixo','passed':True}]}],
         'assembly_installation_visibility':[
             {'part':'motor','passed':False,'samples':[{'time':2,'passed':False}]}]}
    p = build_report(s,d)['planos'][0]
    assert p['medicoes']['componentes_instalados_neste_plano'][0]['installation_visible'] is False
    assert p['sinal_tecnico'] == 'FALHA_MEDIDA'


def test_no_plans_rejected():
    with pytest.raises(ValueError):
        build_report({'frases':[]}, {})


def test_causal_check_without_observation_stays_inconclusive():
    s=scene()
    s['montagemGuiada'] = {'version': 1, 'subject': 'machine', 'components': [
        {'id':'motor','object_id':'motor','cue':{'plan':'a'} }],
        'causalChecks':[{'id':'giro','requires':['motor'],
                         'object_id':'eixo','observable':'rotation'}]}
    d={'subject_pixels':[{'plan':'a','objects':[{'id':'eixo','passed':True}]}],
       'object_motion':[{'plan':'a','targets':{'eixo':{'distinct_transforms':3}}}]}
    p=build_report(s,d)['planos'][0]
    assert p['sinal_tecnico']=='INCONCLUSIVO'
    assert 'sem_medicao_causal_para_dependencia_declarada' in p['alertas']

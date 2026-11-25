from autoshorts.didactic_review import build_didactic_report


def sample():
    return {
        'narrativa': {'estrutura': 'problema_solucao_resultado', 'perguntaCentral': 'Como girar o eixo?', 'respostaSimples': 'Um motor fornece movimento.'},
        'didatica': {'ancoraConcreta': 'Queremos girar o eixo', 'ponteParaMecanismo': 'O motor gira o eixo',
                     'termosEssenciais': [{'termo': 'rotor', 'explicacaoNaFala': 'parte que gira'}]},
        'montagemGuiada': {'components': [
            {'id': 'motor', 'object_id': 'motor', 'need': 'girar', 'function': 'fornecer torque',
             'cue': {'plan': 'P2', 'word': 'motor'}, 'dependencies': []}],
            'causalChecks': [{'id': 'giro', 'requires': ['motor'], 'object_id': 'eixo'}]},
        'frases': [
            {'plano': 'P1', 'texto': 'Queremos girar o eixo.', 'funcaoNarrativa': 'gancho'},
            {'plano': 'P2', 'texto': 'O motor gira o eixo, esta parte que gira é o rotor.', 'funcaoNarrativa': 'explicacao'},
            {'plano': 'P3', 'texto': 'Agora conseguimos girar.', 'funcaoNarrativa': 'conclusao'},
        ],
    }


def editorial():
    return {'planos': [
        {'plano': 'P1', 'sinal_tecnico': 'INCONCLUSIVO', 'medicoes': {}},
        {'plano': 'P2', 'sinal_tecnico': 'SEM_FALHA_NAS_MEDICOES_DISPONIVEIS', 'medicoes': {'objetos_movimento_declarado_sem_confirmacao': []}},
        {'plano': 'P3', 'sinal_tecnico': 'INCONCLUSIVO', 'medicoes': {}},
    ]}


def test_four_pillars_and_non_gating():
    d = build_didactic_report(sample(), {}, editorial())
    assert len(d['prioridades']) == 4
    assert d['status_educativo'] == 'PENDENTE_REVISAO_HUMANA'
    assert d['auditoria_tecnica_aprova_explicacao'] is False
    assert d['evidencia_geral']['gancho_na_primeira_fala']


def test_expected_absence_before_cue_and_installation_on_cue():
    d = build_didactic_report(sample(), {}, editorial())
    assert d['planos'][0]['expectativas_temporais'][0]['estado_esperado_pela_ordem_dos_planos'] == 'antes_da_instalacao'
    assert d['planos'][1]['expectativas_temporais'][0]['estado_esperado_pela_ordem_dos_planos'] == 'durante_instalacao'
    assert d['planos'][2]['expectativas_temporais'][0]['estado_esperado_pela_ordem_dos_planos'] == 'depois_da_instalacao'
    assert d['planos'][0]['coerencia_audiovisual']['falha_tecnica_medida'] is False


def test_installation_times_are_measured_not_invented():
    d = build_didactic_report(sample(), {
        'subject_pixels': [{'plan': 'P2', 'time': 3.5, 'objects': []}],
        'assembly_installation_visibility': [{'part': 'motor', 'samples': [{'time': 3.1}, {'time': 3.9}]}]
    }, editorial())
    p = d['planos'][1]
    assert p['coerencia_audiovisual']['amostras_qa_no_tempo'] == [3.1, 3.5, 3.9]
    assert 'instalacao_declarada_sem_amostras_temporais_correspondentes' not in p['avisos']


def test_rewind_does_not_assert_simple_state_as_certain():
    s = sample()
    s['frases'][1]['acao'] = 'voltar no tempo em rewind'
    d = build_didactic_report(s, {}, editorial())
    assert d['planos'][2]['expectativas_temporais'][0]['confianca'] == 'INDICATIVO_APENAS'


def test_wording_does_not_force_explanation_of_simplification():
    d = build_didactic_report(sample(), {}, editorial())
    assert 'não exigem ressalva verbal automática' in d['simplificacoes']


def test_real_measurement_failure_is_preserved():
    e = editorial()
    e['planos'][1]['sinal_tecnico'] = 'FALHA_MEDIDA'
    d = build_didactic_report(sample(), {}, e)
    assert d['planos'][1]['coerencia_audiovisual']['falha_tecnica_medida']
    assert d['avisos_por_tipo']['falha_visual_medida_que_pode_comprometer_a_explicacao'] == 1


def test_bad_input_fails_loudly():
    import pytest
    with pytest.raises(ValueError):
        build_didactic_report({'frases': []}, {}, {})


def test_editorial_report_includes_didactic_review_without_approval():
    from autoshorts.editorial_evidence import build_report
    r = build_report(sample(), {})
    assert r['qa_didatico']['status_educativo'] == 'PENDENTE_REVISAO_HUMANA'
    assert r['julgamento_editorial'] == 'PENDENTE_REVISAO_HUMANA'



def test_contract_kind_marks_rewind_without_keyword_in_action():
    s = sample()
    s['montagemGuiada']['narrativeBeat'] = {
        'kind': 'contrast_rewind', 'missing_component': 'motor',
        'trial_plan': 'P1', 'rewind_event_id': 'rewind_motor',
    }
    s['rewindDirector'] = {'events': [
        {'id': 'rewind_motor', 'type': 'causal_branch', 'at': {'plano': 'P1'}}
    ]}
    r = build_didactic_report(s, {}, editorial())
    assert r['planos'][0]['expectativas_temporais'][0]['confianca'] == 'INDICATIVO_APENAS'
    trace = r['contraste_rewind']
    assert trace['aplicado'] is True
    assert trace['status_do_contrato'] == 'SEQUENCIA_DECLARADA_COERENTE'
    assert trace['evidencia_do_resultado_corrigido'] == 'NAO_COMPROVADA_PELO_CONTRATO'
    assert trace['conclusao_editorial'] == 'REVISAO_HUMANA'


def test_incomplete_rewind_contract_is_not_mistaken_for_valid_evidence():
    s = sample()
    s['montagemGuiada']['narrativeBeat'] = {
        'kind': 'contrast_rewind', 'missing_component': 'motor',
        'trial_plan': 'P1', 'rewind_event_id': 'inexistente',
    }
    r = build_didactic_report(s, {}, editorial())
    assert r['contraste_rewind']['status_do_contrato'] == 'DECLARACOES_INCOMPLETAS_OU_INCOERENTES'


def test_no_rewind_does_not_fail_didactic_report():
    r = build_didactic_report(sample(), {}, editorial())
    assert r['contraste_rewind']['status_do_contrato'] == 'NAO_APLICAVEL'
    assert r['status_educativo'] == 'PENDENTE_REVISAO_HUMANA'

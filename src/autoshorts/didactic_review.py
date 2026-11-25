"""Didactic evidence review for educational 3D shorts.

Static annotations and sampled measurements are evidence, NOT proof that a
layperson understood the lesson. Deliberately not a publication gate.
"""
from __future__ import annotations

import re
import unicodedata
from collections import Counter
from typing import Any

VERSION = 'didactic-review-v1'
PRIORITIES = ('clareza_didatica', 'progressao_logica', 'causa_consequencia', 'coerencia_audiovisual')


def _dic(value: Any) -> dict:
    return value if isinstance(value, dict) else {}


def _arr(value: Any) -> list:
    return value if isinstance(value, list) else []


def _norm(value: Any) -> str:
    value = unicodedata.normalize('NFKD', str(value or '').casefold())
    value = ''.join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9]+', ' ', value)).strip()


def _spoken(script: dict) -> str:
    return _norm(' '.join(str(_dic(p).get('texto') or '') for p in _arr(script.get('frases'))))


def _obs_rows(dense: dict, key: str, plan: Any) -> list:
    return [r for r in _arr(dense.get(key)) if isinstance(r, dict) and r.get('plan') == plan]


def build_didactic_report(script: dict, dense: dict, editorial: dict) -> dict:
    """Four-pillar review, preserving the distinction declared vs measured.

    No general-purpose semantic judgment can be inferred from these data alone.
    Absence before the install cue is not an error by itself.
    """
    if not all(isinstance(v, dict) for v in (script, dense, editorial)):
        raise TypeError('Expected script, dense and editorial evidence dictionaries')
    phrases = _arr(script.get('frases'))
    if not phrases or any(not isinstance(p, dict) for p in phrases):
        raise ValueError('frases must contain at least one object')
    edplans = {r.get('plano'): r for r in _arr(editorial.get('planos')) if isinstance(r, dict)}
    narrative = _dic(script.get('narrativa'))
    didactic = _dic(script.get('didatica'))
    assembly = _dic(script.get('montagemGuiada'))
    components = [c for c in _arr(assembly.get('components')) if isinstance(c, dict)]
    causal_checks = [c for c in _arr(assembly.get('causalChecks')) if isinstance(c, dict)]
    all_speech = _spoken(script)
    plan_order = {p.get('plano'): idx for idx, p in enumerate(phrases)}
    # Rewind can legitimately violate the simple progression of visual time.
    rewind_mentioned = any('rewind' in _norm(p.get('acao')) or 'voltar' in _norm(p.get('acao')) for p in phrases)
    rewind_mentioned |= _dic(assembly.get('narrativeBeat')).get('kind') == 'contrast_rewind'
    glossary = []
    for item in _arr(didactic.get('termosEssenciais')):
        if not isinstance(item, dict):
            continue
        term = _norm(item.get('termo'))
        definition = _norm(item.get('explicacaoNaFala'))
        glossary.append({
            'termo': item.get('termo'),
            'termo_presente_na_fala': bool(term and term in all_speech),
            'explicacao_declarada_presente_na_fala': bool(definition and definition in all_speech),
            'nota': 'A presença do trecho não comprova que a definição esteja cientificamente correta.',
        })
    anchors = {}
    for k in ('ancoraConcreta', 'ponteParaMecanismo'):
        phrase = _norm(didactic.get(k))
        anchors[k] = None if not phrase else phrase in all_speech

    sequence = [p.get('funcaoNarrativa') for p in phrases]
    # These are non-blocking diagnostics. Do not force a particular structure.
    first_role = sequence[0] if sequence else None
    last_role = sequence[-1] if sequence else None
    records = []
    aggregate = Counter()
    for index, phrase in enumerate(phrases):
        plan = phrase.get('plano', f'plan_{index+1}')
        original = _dic(edplans.get(plan))
        observed = _dic(original.get('medicoes'))
        cue_components = []
        temporal = []
        for c in components:
            cue = _dic(c.get('cue'))
            cue_plan = cue.get('plan')
            if cue_plan == plan:
                cue_components.append({
                    'id': c.get('id'), 'object_id': c.get('object_id'),
                    'necessidade_declarada': c.get('need'),
                    'funcao_declarada': c.get('function'),
                    'palavra_gatilho': cue.get('word'),
                    'dependencias': _arr(c.get('dependencies')),
                })
            # Only present inferred order for documented cues, not as fact about frames.
            if cue_plan in plan_order:
                cue_index = plan_order[cue_plan]
                expectation = ('antes_da_instalacao' if index < cue_index else
                               'durante_instalacao' if index == cue_index else
                               'depois_da_instalacao')
                temporal.append({
                    'componente': c.get('id'), 'objeto': c.get('object_id'),
                    'estado_esperado_pela_ordem_dos_planos': expectation,
                    'confianca': 'INDICATIVO_APENAS' if rewind_mentioned else 'ORDENACAO_EDITORIAL',
                    'observacao': 'Sem verificação frame a frame; rewind e flash-forward exigem checagem de estados reais.',
                })

        pixel = _obs_rows(dense, 'subject_pixels', plan)
        pixel_times = [r.get('time') for r in pixel if isinstance(r.get('time'), (int, float))]
        installs = [r for r in _arr(dense.get('assembly_installation_visibility'))
                    if isinstance(r, dict) and any(r.get('part') == c.get('id') for c in cue_components)]
        install_times = [s.get('time') for r in installs for s in _arr(r.get('samples'))
                         if isinstance(s, dict) and isinstance(s.get('time'), (int, float))]
        failed = original.get('sinal_tecnico') == 'FALHA_MEDIDA'
        video_unverified = original.get('sinal_tecnico') != 'SEM_FALHA_NAS_MEDICOES_DISPONIVEIS'
        # A generic "passed": true in old QA is NEVER proof of alignment.
        declared_movement = phrase.get('objetoMovel')
        if isinstance(declared_movement, str):
            declared_movement = [declared_movement]
        if not isinstance(declared_movement, list):
            declared_movement = []
        motion_missing = _arr(observed.get('objetos_movimento_declarado_sem_confirmacao'))
        alignment_missing = not pixel_times and not install_times
        notices = []
        if failed:
            notices.append('falha_visual_medida_que_pode_comprometer_a_explicacao')
        if motion_missing:
            notices.append('movimento_declarado_nao_comprovado')
        if alignment_missing:
            notices.append('sem_amostras_temporais_para_correlacionar_fala_e_imagem')
        if cue_components and not install_times:
            notices.append('instalacao_declarada_sem_amostras_temporais_correspondentes')
        if cue_components and not all(c['necessidade_declarada'] and c['funcao_declarada'] for c in cue_components):
            notices.append('componente_sem_necessidade_ou_funcao_declarada')
        aggregate.update(notices)
        records.append({
            'plano': plan,
            'fala': phrase.get('texto'),
            'papel_editorial_declarado': phrase.get('funcaoNarrativa'),
            'clareza_didatica': {
                'trecho_narrado_disponivel': bool(_norm(phrase.get('texto'))),
                'compreensao_por_leigo': 'REVISAO_HUMANA',
                'observacao': 'Não inferimos clareza a partir da contagem de palavras.',
            },
            'progressao_logica': {
                'papel_anterior': sequence[index-1] if index else None,
                'papel_atual': phrase.get('funcaoNarrativa'),
                'papel_proximo': sequence[index+1] if index+1 < len(sequence) else None,
                'conexao_entre_falas': 'REVISAO_HUMANA',
            },
            'causa_consequencia': {
                'componentes_introduzidos': cue_components,
                'movimento_declarado': declared_movement,
                'movimento_sem_confirmacao': motion_missing,
                'relacoes_causais_medidas': _arr(observed.get('verificacoes_causais_relacionadas')),
                'a_necessidade_foi_demonstrada': 'REVISAO_HUMANA',
            },
            'coerencia_audiovisual': {
                'sinal_tecnico_existente': original.get('sinal_tecnico', 'INCONCLUSIVO'),
                'amostras_qa_no_tempo': sorted(pixel_times + install_times),
                'instalacoes_amostradas': len(installs),
                'concordancia_semantica_fala_imagem': 'REVISAO_HUMANA',
                'falha_tecnica_medida': failed,
                'sem_evidencia_suficiente': video_unverified,
            },
            'expectativas_temporais': temporal,
            'avisos': notices,
        })


    # Intentions alone are not evidence of a visible failed attempt or a corrected result.
    beat = _dic(assembly.get('narrativeBeat'))
    if beat.get('kind') == 'contrast_rewind':
        missing_id = beat.get('missing_component')
        component = next((c for c in components if c.get('id') == missing_id), None)
        trial = beat.get('trial_plan')
        install = _dic(_dic(component).get('cue')).get('plan')
        rewind_id = beat.get('rewind_event_id')
        event = next((e for e in _arr(_dic(script.get('rewindDirector')).get('events'))
                      if isinstance(e, dict) and e.get('id') == rewind_id), None)
        rewind_plan = _dic(_dic(event).get('at')).get('plano')
        valid_sequence = (component is not None and event is not None
                          and event.get('type') == 'causal_branch'
                          and all(p in plan_order for p in (trial, rewind_plan, install))
                          and plan_order[trial] <= plan_order[rewind_plan] <= plan_order[install])
        contrast_report = {
            'aplicado': True,
            'status_do_contrato': 'SEQUENCIA_DECLARADA_COERENTE' if valid_sequence else 'DECLARACOES_INCOMPLETAS_OU_INCOERENTES',
            'componente_ausente': missing_id,
            'plano_tentativa': trial,
            'evento_rewind': rewind_id,
            'plano_rewind': rewind_plan,
            'plano_instalacao': install,
            'tarefa_de_revisao': [
                'A tentativa sem a peça produziu uma consequência real e visível?',
                'O rewind retorna visualmente ao estado adequado, sem voltar áudio ou legendas?',
                'A peça entra depois do retorno e permanece instalada?',
                'O resultado corrigido foi demonstrado na tela?',
            ],
            'evidencia_da_consequencia': 'NAO_COMPROVADA_PELO_CONTRATO',
            'evidencia_do_resultado_corrigido': 'NAO_COMPROVADA_PELO_CONTRATO',
            'conclusao_editorial': 'REVISAO_HUMANA',
        }
    else:
        contrast_report = {
            'aplicado': False,
            'status_do_contrato': 'NAO_APLICAVEL',
            'motivo': 'Contraste com rewind é preferencial quando há consequência real e didática, mas não uma cota obrigatória.',
            'conclusao_editorial': 'REVISAO_HUMANA',
        }

    observations = {
        'primeiro_papel': first_role,
        'ultimo_papel': last_role,
        'gancho_na_primeira_fala': first_role == 'gancho',
        'conclusao_na_ultima_fala': last_role in ('conclusao', 'desfecho'),
        'estrutura_declarada': narrative.get('estrutura'),
        'pergunta_central_declarada': narrative.get('perguntaCentral'),
        'resposta_simples_declarada': narrative.get('respostaSimples'),
        'ancoras_literais': anchors,
        'glossario_declarado': glossary,
        'quantidade_de_componentes_declarados': len(components),
        'quantidade_de_testes_causais_declarados': len(causal_checks),
    }
    return {
        'version': VERSION,
        'prioridades': list(PRIORITIES),
        'status_educativo': 'PENDENTE_REVISAO_HUMANA',
        'auditoria_tecnica_aprova_explicacao': False,
        'aviso': 'Verificações textuais e medições visuais são indícios, não prova de clareza ou verdade científica.',
        'simplificacoes': 'Permitidas quando preservam o mecanismo causal; não exigem ressalva verbal automática.',
        'evidencia_geral': observations,
        'contraste_rewind': contrast_report,
        'avisos_por_tipo': dict(aggregate),
        'planos': records,
    }

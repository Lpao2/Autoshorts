"""Non-gating, plan-level evidence ledger for original 3D episodes.

Observations are derived from measured visual QA data; editorial judgments are
explicitly left to a human reviewer. Never assert that a narration claim is true
because a field is present or an object moved.
"""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone
from typing import Any

VERSION = 'editorial-evidence-v1'


def _dict(value: Any) -> dict:
    return value if isinstance(value, dict) else {}


def _list(value: Any) -> list:
    return value if isinstance(value, list) else []


def _unique(seq):
    seen = set()
    result = []
    for s in seq:
        if isinstance(s, str) and s not in seen:
            result.append(s)
            seen.add(s)
    return result


def build_report(script: dict, dense: dict) -> dict:
    """Summarize existing evidence without making editorial pass claims.

    A dense report can be historical/stale: the caller must validate its source
    hashes separately before using it for production acceptance.
    """
    if not isinstance(script, dict) or not isinstance(dense, dict):
        raise TypeError('script and visual-dense must be dictionaries')
    phrases = _list(script.get('frases'))
    if not phrases or any(not isinstance(p, dict) for p in phrases):
        raise ValueError('script must contain a nonempty list of scenes')

    counted = Counter(
        str(p.get('mudancaVisual', '')).strip().casefold()
        for p in phrases if p.get('mudancaVisual')
    )
    pixel_by_plan = {}
    for row in _list(dense.get('subject_pixels')):
        if isinstance(row, dict):
            pixel_by_plan.setdefault(row.get('plan'), []).append(row)
    motion_by_plan = {}
    for row in _list(dense.get('object_motion')):
        if isinstance(row, dict):
            motion_by_plan[row.get('plan')] = row
    visibility_by_plan = {}
    for row in _list(dense.get('object_visibility')):
        if isinstance(row, dict):
            visibility_by_plan[row.get('plan')] = row
    failures_by_plan = {}
    for row in _list(dense.get('failures')):
        if isinstance(row, dict):
            failures_by_plan.setdefault(row.get('plan'), []).append(row)
    spec = _dict(script.get('montagemGuiada'))
    by_cue = {}
    for component in _list(spec.get('components')):
        if isinstance(component, dict):
            by_cue.setdefault(_dict(component.get('cue')).get('plan'), []).append(component)
    install_by_id = {}
    for row in _list(dense.get('assembly_installation_visibility')):
        if isinstance(row, dict):
            install_by_id.setdefault(row.get('part'), []).append(row)
    checks = _list(spec.get('causalChecks'))
    causal_result = _dict(_dict(dense.get('assembly')).get('causal'))
    causal_records = {r.get('check'): r for r in _list(causal_result.get('records'))
                      if isinstance(r, dict)}
    component_plan = {c.get('id'): _dict(c.get('cue')).get('plan')
                      for c in _list(spec.get('components')) if isinstance(c, dict)}
    claims = []
    for index, phrase in enumerate(phrases, 1):
        plan = phrase.get('plano', f'plan_{index}')
        samples = pixel_by_plan.get(plan, [])
        objects = [o for sample in samples for o in _list(sample.get('objects')) if isinstance(o, dict)]
        good = sum(1 for o in objects if o.get('passed') is True)
        bad = sum(1 for o in objects if o.get('passed') is False)
        unknown = sum(1 for o in objects if o.get('passed') is not True and o.get('passed') is not False)
        movement = _dict(_dict(motion_by_plan.get(plan)).get('targets'))
        requested = phrase.get('objetoMovel')
        declared_motion = [requested] if isinstance(requested, str) and requested else _list(requested)
        moved = [name for name, val in movement.items()
                 if _dict(val).get('distinct_transforms', 0) > 1]
        missing_motion = [name for name in declared_motion if name not in moved]
        errors = [issue for fail in failures_by_plan.get(plan, [])
                  for issue in _list(fail.get('issues')) if isinstance(issue, dict)]
        components = []
        for c in by_cue.get(plan, []):
            installation = install_by_id.get(c.get('id'), [])
            components.append(dict(
                id=c.get('id'), object_id=c.get('object_id'),
                cue=_dict(c.get('cue')), declared_need=c.get('need'),
                declared_function=c.get('function'),
                installation_samples=sum(len(_list(r.get('samples'))) for r in installation),
                installation_visible=(
                    all(r.get('passed') is True for r in installation)
                    if installation else None
                ),
            ))
        related_causal = []
        for c in checks:
            if not isinstance(c, dict):
                continue
            last_dep_plan = [component_plan.get(dep) for dep in _list(c.get('requires'))]
            if plan in last_dep_plan:
                related_causal.append(dict(
                    id=c.get('id'), declared_object=c.get('object_id'),
                    observed=causal_records.get(c.get('id')),
                    global_causal_status=causal_result.get('status'),
                ))
        warnings = []
        if related_causal and any(x['observed'] is None for x in related_causal):
            warnings.append('sem_medicao_causal_para_dependencia_declarada')
        vchange = str(phrase.get('mudancaVisual') or '').strip()
        if vchange and counted[vchange.casefold()] >= 3:
            warnings.append('descricao_visual_repetida_3_ou_mais_planos')
        if declared_motion and not movement:
            warnings.append('movimento_declarado_sem_medicao_no_relatorio')
        if missing_motion and movement:
            warnings.append('movimento_declarado_nao_confirmado_para_alguns_ids')
        if not samples:
            warnings.append('nenhuma_medicao_de_pixels_no_plano')
        if bad:
            warnings.append('objeto_essencial_falhou_visibilidade')
        if errors:
            warnings.append('falhas_tecnicas_registradas_no_plano')
        if any(c['installation_visible'] is False for c in components):
            warnings.append('instalacao_sem_visibilidade_suficiente')

        if errors or bad or any(c['installation_visible'] is False for c in components):
            technical_signal = 'FALHA_MEDIDA'
        elif not samples or not objects or unknown or (declared_motion and missing_motion) or any(x['observed'] is None for x in related_causal):
            technical_signal = 'INCONCLUSIVO'
        else:
            technical_signal = 'SEM_FALHA_NAS_MEDICOES_DISPONIVEIS'

        claims.append(dict(
            plano=plan, ordem=index,
            narracao=phrase.get('texto'),
            declaracoes=dict(
                funcao_narrativa=phrase.get('funcaoNarrativa'),
                mudanca_visual=phrase.get('mudancaVisual'),
                objetos_mostrados=phrase.get('mostra'),
                objeto_movel=phrase.get('objetoMovel'),
                camera=phrase.get('camera'),
                acao=phrase.get('acao'),
            ),
            medicoes=dict(
                amostras_sujeito=len(samples),
                objetos_visiveis_aprovados=good,
                objetos_reprovados=bad,
                objetos_inconclusivos=unknown,
                objetos_com_movimento_medido=moved,
                objetos_movimento_declarado_sem_confirmacao=missing_motion,
                visibilidade_logica=_dict(visibility_by_plan.get(plan)).get('all_visible'),
                falhas_por_tipo=dict(Counter(e.get('kind', 'desconhecida') for e in errors)),
                componentes_instalados_neste_plano=components,
                verificacoes_causais_relacionadas=related_causal,
            ),
            sinal_tecnico=technical_signal,
            alertas=warnings,
            avaliacao_humana=dict(
                necessidade_compreensivel=None,
                demonstracao_corresponde_fala=None,
                causa_e_efeito_visiveis=None,
                enquadramento_didatico=None,
                ritmo_e_recompensa=None,
                status='PENDENTE',
            ),
            nota='Movimento e visibilidade não comprovam fidelidade causal, clareza ou narrativa.',
        ))
    # Four-pillars evidence: diagnostic only, never a publication gate.
    from autoshorts.didactic_review import build_didactic_report
    didactic = build_didactic_report(script, dense, {"planos": claims})
    return dict(
        qa_didatico=didactic,
        version=VERSION,
        contract=dict(
            subject=spec.get('subject'),
            assembly_version=spec.get('version'),
            component_count=len(_list(spec.get('components'))),
            causal_check_count=len(checks),
        ),
        input_qa=dict(
            qa_report_passed=dense.get('passed'),
            frame_count=dense.get('frames'),
            source_status='relatorio_existente_nao_recalculado',
        ),
        total_planos=len(claims),
        sinais=dict(Counter(p['sinal_tecnico'] for p in claims)),
        julgamento_editorial='PENDENTE_REVISAO_HUMANA',
        aviso='Nenhum campo desta saída deve ser usado para afirmar qualidade editorial aprovada.',
        planos=claims,
    )

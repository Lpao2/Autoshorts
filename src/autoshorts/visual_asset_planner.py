"""Planejador de assets para AutoShorts — Entrega C1.

Somente planeja a partir do registro REAL com hashes aprovados.
Não carrega geometria nem inventa APIs de peças ou concede fallback silencioso.
Foi criado para ser integrado ao gerador existente depois da revisão do plano.
"""
from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from pathlib import Path

from . import shared_visual_assets, visual_catalog, visual_packages

SCHEMA = 'autoshorts.visual-plan.v1'


def _normalize(text):
    text = unicodedata.normalize('NFKD', str(text)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', text).strip()


def _terms(text):
    # token comparison; does not imply the package exposes an individual mesh
    stop = {'para','como','com','uma','uns','das','dos','de','do','da','em','que','por','sem','v1','v2',
            'peca','pecas','pacote','mecanismo','mecanismos','engrenharia','manual'}
    return {x for x in _normalize(text).split() if len(x) > 2 and x not in stop}


def _overlap(a,b):
    # Conservative overlap with a limited plural/singular normalization.
    def singular(s):
        return s[:-1] if len(s)>5 and s.endswith('s') else s
    ta={singular(x) for x in _terms(a)}
    tb={singular(x) for x in _terms(b)}
    return len(ta & tb)


def _profile_id(profile):
    return str((profile or {}).get('channel_id') or '')


def plan_episode(machine, topic, profile, *, required_parts=(), registry=None,
                 causal_template=None, timeline=None):
    """Return an auditable plan, not a rendered/approved scene.

    Uses the EXISTING visual_catalog.bundle and shared registry. No separate
    registration database. Cross-channel packages are only suggestions until
    manual/API and visual compatibility are confirmed.
    """
    machine=Path(machine)
    if not topic or not _profile_id(profile):
        raise ValueError('Informe assunto e profile.channel_id real do canal')
    if registry is None:
        registry=shared_visual_assets.REGISTRY
    registry=Path(registry)
    if not registry.is_file():
        raise FileNotFoundError(f'Registro visual não encontrado: {registry}')
    available=shared_visual_assets.available(machine,registry=registry)
    if not available:
        raise ValueError('Nenhum asset do registro passou na checagem real de hashes')
    selected=visual_catalog.bundle(machine,topic,profile,registry=registry)
    visual_catalog.assert_bundle(selected)

    environment=selected.get('environment')
    env_score=0
    if environment:
        label=environment.get('package_id','')+' '+environment.get('assignment_id','')
        # read package_name from verified row rather than fabricating metadata
        row=next((x for x in available if x.get('assignment_id')==environment['assignment_id']),None)
        if row:
            label=row.get('package_name','')+' '+visual_catalog.ALIASES.get(row.get('package_name',''), '')
        env_score=_overlap(topic,label)
    # Existing catalog chooses a channel package even at score zero (hash tiebreak).
    # Keep it as an option, NOT as a confirmed appropriate scene.
    env_state=('CANDIDATE_TOPIC_MATCH' if env_score else 'REVIEW_REQUIRED_ZERO_TOPIC_OVERLAP') if environment else 'NO_VERIFIED_CHANNEL_SCENE'
    fallback_scene=visual_packages.selection(machine,topic,profile)
    actor_rows=selected['shared'].get('actors',[])
    action_rows=selected['shared'].get('actions',[])

    parts=[]
    for part in required_parts:
        part=str(part).strip()
        if not part:continue
        candidates=[]
        for row in available:
            if row.get('category')=='personagens': continue
            name=(row.get('package_name','')+' '+row.get('package_id',''))
            score=_overlap(part,name+' '+visual_catalog.ALIASES.get(row.get('package_name',''),''))
            if score:
                candidates.append({'assignment_id':row.get('assignment_id'),
                                   'namespace':row.get('namespace'),
                                   'package_name':row.get('package_name'),
                                   'score_terms':score,
                                   'group':row.get('group'),
                                   'runtime_verified':True,
                                   'api_compatible':False,
                                   'usage':'REFERENCIA_CONFERIR_CONTRATO',
                                   'manuals':row.get('manuals',[])[:3],
                                   'hand_adapter_required':bool(row.get('hand_adapter_required')),
                                   'camera_adapter_required':bool(row.get('camera_adapter_required'))})
        candidates.sort(key=lambda c:(-c['score_terms'], c['assignment_id'] or ''))
        parts.append({'part':part,'status':'REVIEW_API_REQUIRED' if candidates else 'NO_LEXICAL_MATCH',
                      'candidates':candidates[:8],
                      'fallback_procedural':{
                         'allowed_automatically':False,
                         'requirements':['verificar APIs e composição de pacotes próximos',
                                         'justificar ausência de peça compatível',
                                         'padrão de geometria/material e teste visual',
                                         'registrar novo recurso na biblioteca']}})
    causal_info={'state':'NOT_REQUESTED'}
    if causal_template is not None:
        if timeline is None:raise ValueError('Template causal exige a timeline real')
        from . import causal_template as causal_module
        compiled=causal_module.compile_template(causal_template,timeline)
        causal_info={'state':'VALIDATED_CONTRACT_NOT_RENDERED','compiled':compiled}

    return {
        'schema':SCHEMA,
        'integration':'PLANNER_API_ONLY_NOT_HOOKED_INTO_GENERATOR',
        'topic':topic,
        'profile':{'name':profile.get('name'),'channel_id':_profile_id(profile)},
        'registry':{'path':str(registry),'sha256':hashlib.sha256(registry.read_bytes()).hexdigest(),
                    'verified_entries':len(available)},
        'environment':{'status':env_state,'topic_score':env_score,
                       'catalog_candidate':{k:environment[k] for k in ['assignment_id','namespace','package_id'] if k in environment} if environment else None,
                       'native_scene_alternative':fallback_scene,
                       'policy':'DO_NOT_FORCE_RANDOM_MATCH; require real API and thematic check'},
        'presenter':{'status':'VERIFIED_FROM_EXISTING_CATALOG' if actor_rows else 'MISSING',
                     'selected':[{k:x.get(k) for k in ('assignment_id','namespace')} for x in actor_rows]},
        'shared_actions':{'status':'SUGGESTIONS_CONTRACT_REQUIRED',
                          'selected':[{k:x.get(k) for k in ('assignment_id','namespace','hand_adapter_required','camera_adapter_required')} for x in action_rows]},
        'parts':parts,
        'causal_template':causal_info,
        'provenance':visual_catalog.provenance(selected),
        'policies':{
            'asset_priority':['verified_library','compatible_composition','reviewed_procedural_fallback'],
            'no_silent_asset_substitution':True,
            'no_auto_publish':True,
            'require_manual_compatibility_for_components':True,
            'no_duplicate_visual_catalog':True,
            'narration_untouched':True,
        },
    }

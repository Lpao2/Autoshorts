"""AutoShorts: reusable causal episode contract (without changing the renderer).

Template B. Bind to channel asset catalog and renderer only after visual approval.
"""
from __future__ import annotations

import copy
import re
import unicodedata
from typing import Any

SCHEMA = 'autoshorts.causal-mechanism.v1'
STAGES = ('intro', 'build', 'attempt', 'failure', 'rewind', 'install', 'proof', 'cta')


def _word(s: str) -> str:
    return ''.join(c for c in unicodedata.normalize('NFD', str(s).casefold())
                   if c.isalnum() and not unicodedata.combining(c))


def _line(timeline: dict, plan: str) -> dict:
    matches = [f for f in timeline.get('frases', []) if f.get('plano') == plan]
    if len(matches) != 1:
        raise ValueError(f'Esperava exatamente uma frase do plano {plan!r}; encontrei {len(matches)}')
    return matches[0]


def _timestamp(timeline: dict, marker: dict) -> float:
    row = _line(timeline, marker['plano'])
    occurrences = [w for w in row.get('palavras', [])
                   if _word(w.get('texto','')) == _word(marker['word'])]
    idx = marker.get('occurrence', 0)
    if type(idx) is not int or idx < 0 or idx >= len(occurrences):
        raise ValueError(f'Marcador não localizado: {marker!r}')
    return float(occurrences[idx]['inicio'])


def compile_template(template: dict, timeline: dict, *, validate_existing_policy: bool = True) -> dict:
    """Resolve template vs measured timeline and checks preexisting rewind contract.

    Builds data/contracts only; physical animation, icon, SFX and video require
    separate runtime binding. Never indicates assets were loaded merely by name.
    """
    if template.get('schema') != SCHEMA:
        raise ValueError('Versão de schema não suportada')
    mapping = template.get('mapping', {})
    if not isinstance(mapping, dict) or set(mapping) != set(STAGES):
        raise ValueError('O template exige os oito estágios causais')
    builds = mapping['build']
    if not isinstance(builds, list) or not builds or not all(isinstance(x,str) for x in builds):
        raise ValueError('build deve ser uma lista não vazia de planos')
    sequence = [mapping['intro'], *builds, *[mapping[k] for k in STAGES[2:]]]
    if len(set(sequence)) != len(sequence):
        raise ValueError('Um plano não pode representar múltiplos estágios')
    positions = [float(_line(timeline, x)['inicio']) for x in sequence]
    if positions != sorted(positions) or len(set(positions)) != len(positions):
        raise ValueError('Ordem causal inválida na timeline')

    restore = _timestamp(timeline, template['failure_checkpoint'])
    rewind_at = _timestamp(timeline, template['rewind_cue'])
    failure_start = _line(timeline, mapping['failure'])['inicio']
    install_start = _line(timeline, mapping['install'])['inicio']
    if not (failure_start <= restore < rewind_at < install_start):
        raise ValueError('Checkpoint não está dentro da janela causal')
    rewind_duration = template.get('rewind_duration', 0)
    if type(rewind_duration) not in (int,float) or not 0 < rewind_duration <= 1.5:
        raise ValueError('Rewind deve durar entre 0 e 1.5 segundos')
    if rewind_at + rewind_duration >= install_start:
        raise ValueError('Rewind invade a instalação da peça')

    corrective = template.get('corrective_part')
    state = template.get('checkpoint_state')
    if not isinstance(corrective,str) or not corrective or not isinstance(state,dict):
        raise ValueError('Faltou a peça de correção ou o estado do mecanismo')
    if state.get(corrective) is not False:
        raise ValueError('Peça corretiva não pode estar presente antes da correção')
    if not template.get('reason') or len(template['reason'].strip()) < 12:
        raise ValueError('Rewind exige uma justificativa causal real')
    actions = template.get('visible_actions')
    if not isinstance(actions,list) or len(actions)<2:
        raise ValueError('Descrever queda reversa e instalação visíveis')
    sound = template.get('sound',{})
    if sound.get('required') is not True or not 0 < sound.get('mix_gain',0) <= 1:
        raise ValueError('Som de rewind requer ganho explícito positivo')
    if not sound.get('source_strategy') == 'user_installed_asset':
        raise ValueError('O efeito original deve ser localizado, não inventado')

    rewind = {'version':1,
              'checkpoints':[{'id':'antes_de_falha','time':round(restore,4),'state':copy.deepcopy(state)}],
              'events':[{'id':'corrigir_peca_ausente','type':'causal_branch',
                         'reason':template['reason'],
                         'checkpoint':'antes_de_falha',
                         'at':copy.deepcopy(template['rewind_cue']),
                         'duration':rewind_duration,
                         'pre_state':copy.deepcopy(state),
                         'post_state':copy.deepcopy(state),
                         'reveal':[corrective], 'persist':[],
                         'visible_actions':copy.deepcopy(actions),
                         'camera':{'during':'hold'},
                         'audio':{'kind':'original_synthetic','gain':round(sound['mix_gain'],3)},
                         'overlay':{'desaturate':.76,'static':.035,'icon':'rewind'}}]}
    if validate_existing_policy:
        from . import rewind_policy
        rewind_policy.validate(rewind)
        rewind_policy.compile_timeline(rewind, dict(timeline,roteiro={}),
                                       content_end=float(_line(timeline,mapping['cta'])['inicio']))

    return {'schema':SCHEMA,'state':'CONTRATO_VALIDADO_NAO_CONECTADO_AO_RENDER',
            'stages':[{ 'stage': k,
                        'plan': list(builds) if k == 'build' else mapping[k]}
                      for k in STAGES],
            'resolved':{'failure_checkpoint_sec':round(restore,4),
                        'rewind_start_sec':round(rewind_at,4),
                        'rewind_end_sec':round(rewind_at + rewind_duration,4),
                        'installation_start_sec':round(float(install_start),4)},
            'rewindDirector':rewind,
            'runtime_requirements':{
               'physical_time':'rollback ONLY failure movement; stop at checkpoint; never replay ascent',
               'narration':'absolute timeline remains forward',
               'camera':'hold during rewind; intro presenter -> mechanism; outro -> presenter + CTA',
               'hud':'show rewind icon throughout the rewind window',
               'sound':'use actual installed original SFX at specified gain; never add to already mixed preview',
               'assets':'catalog first, compatible composition second, procedural registered third',
               'human_review_required':True,
            },
            'autopublish':False}

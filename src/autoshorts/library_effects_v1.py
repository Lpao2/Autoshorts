"""AutoShorts cinematic extension v1: bounded, optional focus on admitted targets.
The original executor/admissions are not modified. Plans without an effect are byte-compatible.
"""
from pathlib import Path
import hashlib
import json
import re
import unicodedata

FIELD = 'expandedEffects'
CANARY = 'campo-em-camadas'
ROOT = Path(__file__).with_name('assets') / 'expanded-effects-v1'
BASE_SHA = '9ee1f84c4291f19ef4c959a6ea5d1f74db13ac3adea4d1adbd3a922bff7076db'
MARKER = '__LIBRARY_PLAN__'
CONTRACT = {'version': 1, 'channel': CANARY, 'capability': 'focus'}
PROMPT = (
    ' Recurso visual opcional: expandedEffects (lista vazia ou uma entrada '
    '{"kind":"focus","shot_id":"id_da_cena","word":"palavra"}). '
    'Use somente em cena de detalhe, quando uma seta curta apontando para o alvo '
    'INTEIRO melhorar a compreensão. A palavra deve ser uma ocorrência exata e única '
    'na fala e corresponder a uma palavra do ID do próprio alvo; não a subpeça não '
    'registrada. Não representa força, velocidade, fluxo nem medida. '
    'Não invente coordenadas, dimensões ou objetos. Se não ajudar, deixe a lista vazia '
    'ou omita o campo. Não mude o roteiro para forçar o efeito.'
)

def norm(s):
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s).lower())

def target_words(s):
    return {norm(x) for x in re.split(r'[^\w]+|_|(?<=[a-z])(?=[A-Z])', s) if len(norm(x)) >= 3}

def base_plan(plan):
    return {k:v for k,v in plan.items() if k != FIELD}

def validate_effect(plan, descriptor):
    if FIELD not in plan:
        return
    effects = plan[FIELD]
    if not isinstance(effects, list) or len(effects)>1:
        raise ValueError('Optional focus must be an empty list or one object')
    if not effects:
        return
    if descriptor.get('slug') != CANARY:
        raise ValueError('Focus not admitted for this channel')
    e = effects[0]
    if not isinstance(e, dict) or set(e) != {'kind','shot_id','word'} or e.get('kind') != 'focus':
        raise ValueError('Invalid optional focus object')
    if not isinstance(e['shot_id'], str) or not isinstance(e['word'], str) or not 1<=len(e['word'])<=50:
        raise ValueError('Invalid focus references')
    if not re.fullmatch(r'[^\W\d_]+', e['word'], re.UNICODE):
        raise ValueError('Focus word must be one literal word')
    s = next((s for s in plan.get('shots', []) if isinstance(s, dict) and s.get('id') == e['shot_id']), None)
    if not s or s.get('camera') != 'detalhe':
        raise ValueError('Focus requires a detail shot')
    target=s.get('target')
    if not isinstance(target,str) or target not in {t['id'] for t in descriptor['targets']}:
        raise ValueError('Focus target not admitted')
    if norm(e['word']) not in target_words(target):
        raise ValueError('Focus word must refer to the whole target')
    tokens=re.findall(r'[^\W\d_]+',s.get('text',''),re.UNICODE)
    if sum(norm(w)==norm(e['word']) for w in tokens)!=1 or len(re.findall(r'\b'+re.escape(e['word'])+r'\b',s['text'],re.I))!=1:
        raise ValueError('Focus word is not unique in narration')

def sanitize(plan, descriptor, allowed, repairs):
    if not isinstance(plan,dict) or FIELD not in plan:
        return plan
    e=plan[FIELD]
    if not allowed or e==[]:
        plan.pop(FIELD)
        if e: repairs.append('optional_focus_ignored:not_enabled_for_checkpoint')
        return plan
    if isinstance(e,list) and len(e)==1 and isinstance(e[0],dict) and isinstance(e[0].get('shot_id'),str):
        e[0]['shot_id']=e[0]['shot_id'].replace('-','_')
    try:
        validate_effect(plan,descriptor)
    except (ValueError,TypeError,KeyError,AttributeError) as exc:
        plan.pop(FIELD)
        repairs.append('optional_focus_ignored:'+str(exc))
    return plan

def context_enabled(slug, out, descriptor):
    if slug!=CANARY or descriptor.get('slug')!=CANARY:
        return False
    if not (ROOT/'enabled.json').is_file():
        # Existing opt-in checkpoints keep their contract, even after disabling new plans.
        pass
    marker=Path(out)/'expanded-effects-contract-v1.json'
    if marker.exists():
        return json.loads(marker.read_text())==CONTRACT
    if not (ROOT/'enabled.json').is_file() or any(Path(out).glob('writer-*.json')) or any(Path(out).glob('review-*.json')):
        return False
    if json.loads((ROOT/'enabled.json').read_text())!=CONTRACT:
        return False
    with marker.open('x',encoding='utf-8') as f:
        json.dump(CONTRACT,f)
    return True

def compile_expanded(value, asset):
    if hashlib.sha256(Path(asset).read_bytes()).hexdigest()!=BASE_SHA:
        raise ValueError('Base cinematic executor differs from admitted v1')
    sources=[]
    for name,digest in PINS.items():
        b=(ROOT/name).read_bytes()
        if hashlib.sha256(b).hexdigest()!=digest:
            raise ValueError('Expanded visual asset changed: '+name)
        sources.append(b.decode('utf-8'))
    runtime=sources[-1]
    if runtime.count(MARKER)!=1:
        raise ValueError('Expanded runtime marker differs')
    return '\n'.join(sources[:-1])+ '\n'+runtime.replace(MARKER,json.dumps(value,ensure_ascii=True,allow_nan=False,separators=(',',':')),1)

PINS = {'autoshorts-didactic-arrows-v1.js': '0fdb8e21567cf7562bebe7116709ced857c495ca2b4effb68c93ffc96698f7ef', 'effects.js': '1a4dd33acf70eece045e043efa62145da9d8bc43a04aa9d76ed8f6adf4459201', 'executor.js': 'f253f086fffb3b4189fb648d37b6e25fde3ceb8b25634bf95f082eb1669e416f'}

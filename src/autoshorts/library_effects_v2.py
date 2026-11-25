"""Optional measured camera composition, with per-channel admission and v1 compatibility."""
from pathlib import Path
import hashlib, json, copy
from . import library_effects_v1 as old
ROOT=Path(__file__).with_name('assets')/'expanded-direction-v2'
KINDS=('camera_push','camera_pull','camera_arc')
FIELD=old.FIELD
base_plan=old.base_plan

def digest(d):
    return hashlib.sha256(json.dumps(d,sort_keys=True,ensure_ascii=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()

def admission(descriptor):
    p=ROOT/'admission.json'
    if not p.is_file(): return []
    d=json.loads(p.read_text())
    if d.get('version')!=2: raise ValueError('Direction admission version differs')
    row=d['channels'].get(descriptor.get('slug'))
    if not row or row['descriptor_sha256']!=digest(descriptor): return []
    return [k for k in KINDS if k in row['capabilities']]

def _check_one(e,plan,descriptor,caps):
    if not isinstance(e,dict): raise ValueError('Invalid optional direction object')
    k=e.get('kind')
    if k=='focus':
        old.validate_effect(dict(plan,expandedEffects=[e]),descriptor); return
    if k not in caps or set(e)!={'kind','shot_id'} or not isinstance(e['shot_id'],str):
        raise ValueError('Camera capability not admitted or invalid fields')
    s=next((s for s in plan['shots'] if s['id']==e['shot_id']),None)
    if not s or s['camera'] not in ('detalhe','conjunto'): raise ValueError('Camera movement requires detail or wide shot')

def validate_effect(plan,descriptor):
    if FIELD not in plan: return
    effects=plan[FIELD]
    if not isinstance(effects,list) or len(effects)>3: raise ValueError('At most three optional direction choices')
    caps=admission(descriptor) if any(isinstance(e,dict) and e.get('kind') in KINDS for e in effects) else []
    seen=set(); focus=0
    for e in effects:
        _check_one(e,plan,descriptor,caps)
        if e['shot_id'] in seen: raise ValueError('One optional effect per shot')
        seen.add(e['shot_id']); focus+=e['kind']=='focus'
    if focus>1: raise ValueError('Only one focus effect')

def context_enabled(slug,out,descriptor):
    out=Path(out); marker=out/'expanded-effects-contract-v2.json'
    if marker.is_file():
        value=json.loads(marker.read_text()); expected={'version':2,'channel':slug,'capabilities':admission(descriptor)}
        if not expected['capabilities'] or value!=expected: raise ValueError('Pinned v2 checkpoint cannot be silently changed')
        return 'v2'
    if (out/'expanded-effects-contract-v1.json').exists() or any(out.glob('writer-*.json')) or any(out.glob('review-*.json')):
        return old.context_enabled(slug,out,descriptor)
    caps=admission(descriptor)
    if (ROOT/'enabled.json').is_file() and slug==descriptor.get('slug') and caps:
        enabled=json.loads((ROOT/'enabled.json').read_text())
        if enabled.get('version')==2 and slug in enabled.get('channels',[]):
            with marker.open('x',encoding='utf-8') as f: json.dump({'version':2,'channel':slug,'capabilities':caps},f)
            return 'v2'
    return old.context_enabled(slug,out,descriptor)

def capabilities(allowed,descriptor):
    if allowed!='v2': return ['focus'] if allowed else []
    return admission(descriptor)+(['focus'] if descriptor.get('slug')==old.CANARY else [])

def prompt(allowed,descriptor):
    if allowed!='v2': return old.PROMPT if allowed else ''
    s=(' Direcao opcional: expandedEffects e uma lista com 0 a 3 escolhas, no maximo uma por cena. '
       'Para camera use objetos com apenas kind e shot_id. Tipos permitidos: '+', '.join(admission(descriptor))+'. '
       'camera_push: aproxima gradualmente de um detalhe; camera_pull: abre o enquadramento para contexto; '
       'camera_arc: muda suavemente o angulo lateral. Somente em cenas detalhe ou conjunto. '
       'Use quando a mudanca ajuda a entender a explicacao; nao obrigatorio. '
       'Nao prometa que o movimento revela uma peca escondida; nao controla o mecanismo. '
       'Nao invente coordenadas, dimensoes, componentes ou dados. Preserve o gancho, CTA e contrato base. ')
    if descriptor.get('slug')==old.CANARY:
        s+=' Tambem pode usar uma entrada focus com kind, shot_id e word de acordo com a regra: '+old.PROMPT+' O limite total acima prevalece; no maximo um focus.'
    return s

def sanitize(plan,descriptor,allowed,repairs):
    if allowed!='v2': return old.sanitize(plan,descriptor,allowed,repairs)
    if not isinstance(plan,dict) or FIELD not in plan: return plan
    raw=plan.pop(FIELD); kept=[]; seen=set(); focus=0
    if not isinstance(raw,list): repairs.append('optional_direction_ignored:not_list'); return plan
    caps=admission(descriptor)
    for e in raw[:12]:
        try:
            e=copy.deepcopy(e)
            if isinstance(e,dict) and isinstance(e.get('shot_id'),str): e['shot_id']=e['shot_id'].replace('-','_')
            _check_one(e,plan,descriptor,caps)
            if len(kept)>=3 or e['shot_id'] in seen or (e['kind']=='focus' and focus): raise ValueError('Optional budget/duplicate')
            kept.append(e);seen.add(e['shot_id']);focus+=e['kind']=='focus'
        except (ValueError,TypeError,KeyError,AttributeError) as exc: repairs.append('optional_direction_ignored:'+str(exc))
    if kept: plan[FIELD]=kept
    return plan

def compile_expanded(value,asset):
    effects=value.get(FIELD,[])
    if not any(e['kind'] in KINDS for e in effects): return old.compile_expanded(value,asset)
    validate_effect(value,value['native'])
    if hashlib.sha256(Path(asset).read_bytes()).hexdigest()!=old.BASE_SHA: raise ValueError('Original executor changed')
    parts=[]
    for n in ('autoshorts-didactic-arrows-v1.js','effects.js'):
        b=(old.ROOT/n).read_bytes()
        if hashlib.sha256(b).hexdigest()!=old.PINS[n]: raise ValueError('v1 asset changed: '+n)
        parts.append(b.decode())
    b=(ROOT/'executor.js').read_bytes()
    if hashlib.sha256(b).hexdigest()!=EXECUTOR_SHA: raise ValueError('v2 executor changed')
    runtime=b.decode()
    if runtime.count(old.MARKER)!=1: raise ValueError('v2 executor marker changed')
    return '\n'.join(parts)+'\n'+runtime.replace(old.MARKER,json.dumps(value,ensure_ascii=True,allow_nan=False,separators=(',',':')),1)

EXECUTOR_SHA='b8efa77ced8c50f9eb5e47713b1baeed819907d001fa81cbb1209e3fd41d154b'

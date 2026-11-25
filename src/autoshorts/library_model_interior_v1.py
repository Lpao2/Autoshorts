"""Pinned optional shell effects; old models, markers and scene bytes remain supported."""
from pathlib import Path
import json, os, copy
from . import library_model_direction_v1 as old
ROOT=Path(__file__).with_name('assets')/'expanded-model-interior-v1'
ADMISSION='8ff5a42c11ad8c2eb084e6498f993ec7eadbc184fc202c5d46b6865991eeafdb'
EXECUTOR='9dab8e3b2223746101eea64f5c4e9ca58c85390fc9ed11784bd39d9771f16a2e'
HELPER='fb6f2d0681a6739d8ac6329e85921e915d52e9490c75b35bf666c14e4e55ff50'
MARKER='expanded-model-interior-contract-v1.json'
KINDS=('reveal','separate_cover')
FIELD=old.FIELD
base_plan=old.base_plan

def pairs(d):
    if not d.get('expanded_model_id'):return {}
    a=json.loads(old.read(ROOT/'admission.json',ADMISSION));r=a['models'].get(d['expanded_model_id'])
    return r['pairs'] if r and r['descriptor_sha256']==old.old.digest(d) else {}

def caps(d):
    c=copy.deepcopy(old.caps(d))
    for kind,by_camera in pairs(d).items():c[kind]={camera:list(by_target) for camera,by_target in by_camera.items()}
    return c

def marker(d):return {'version':1,'descriptor_sha256':old.old.digest(d),'admission_sha256':ADMISSION}

def context_enabled(slug,out,d):
    if not d.get('expanded_model_id'):return old.context_enabled(slug,out,d)
    out=Path(out);p=out/MARKER
    if p.is_file():
        if json.loads(p.read_text())!=marker(d) or not pairs(d):raise ValueError('Interior checkpoint mismatch')
        if (out/old.MARKER).exists():raise ValueError('Conflicting direction checkpoints')
        return 'expanded-interior-v1'
    if (out/old.MARKER).exists() or any(out.glob('writer-*.json')) or any(out.glob('review-*.json')) or any(out.glob('format-repair-*.json')) or (out/'plan-written.json').exists() or (out/'plan-reviewed.json').exists() or not (ROOT/'enabled.json').is_file() or not (old.ROOT/'enabled.json').is_file() or not pairs(d):return old.context_enabled(slug,out,d)
    with p.open('x',encoding='utf-8') as f:json.dump(marker(d),f);f.flush();os.fsync(f.fileno())
    return 'expanded-interior-v1'

def capabilities(allowed,d):
    if allowed!='expanded-interior-v1':return old.capabilities(allowed,d)
    return caps(d)

def prompt(allowed,d):
    if allowed!='expanded-interior-v1':return old.prompt(allowed,d)
    return old.prompt('expanded-v1',d).replace('Não prometa transparência, desmontagem, medidas ou movimento físico diferente de default.', 'Não prometa medidas ou movimento físico diferente de default. Não prometa desmontagem física real.')+(' Opcionalmente reveal torna uma carcaça específica semitransparente; separate_cover afasta uma tampa/carcaça de modo ILUSTRATIVO e retorna, não demonstra um procedimento real de desmontagem. Use só as combinações admitidas em optional_visual_capabilities, objetos com kind e shot_id; a carcaça correspondente é escolhida pelo motor. Não afirme que todo o interior está visível. Use esses efeitos apenas se fizerem sentido no roteiro. No máximo um efeito de interior por vídeo, dentro do limite de três efeitos.')

def bindings(plan,d):
    result=[];by=pairs(d)
    for e in plan.get(FIELD,[]):
        if not isinstance(e,dict) or e.get('kind') not in KINDS:continue
        if set(e)!={'kind','shot_id'} or not isinstance(e['shot_id'],str):raise ValueError('Invalid interior effect fields')
        s=next((s for s in plan['shots'] if s['id']==e['shot_id']),None)
        shell=by.get(e['kind'],{}).get(s['camera'],{}).get(s['target']) if s else None
        if not shell:raise ValueError('Interior combination not admitted')
        result.append(dict(e,shell=shell))
    if len(result)>1:raise ValueError('Interior effect budget')
    return result

def validate_effect(plan,d):
    if not d.get('expanded_model_id') or FIELD not in plan:return old.validate_effect(plan,d)
    es=plan[FIELD]
    if not isinstance(es,list) or len(es)>3 or any(not isinstance(e,dict) for e in es):raise ValueError('Invalid effect budget')
    if any(not isinstance(e.get('shot_id'),str) or not isinstance(e.get('kind'),str) for e in es):raise ValueError('Invalid effect IDs')
    if len({e['shot_id'] for e in es})!=len(es):raise ValueError('Duplicate scene effect')
    old.validate_effect(dict(plan,expandedEffects=[e for e in es if e['kind'] not in KINDS]),d)
    bindings(plan,d)

def sanitize(plan,d,allowed,repairs):
    if allowed!='expanded-interior-v1':return old.sanitize(plan,d,allowed,repairs)
    if not isinstance(plan,dict) or FIELD not in plan:return plan
    raw=plan.pop(FIELD);accepted=[]
    if isinstance(raw,list):
        for e in raw[:12]:
            try:
                e=copy.deepcopy(e)
                if isinstance(e,dict) and isinstance(e.get('shot_id'),str):e['shot_id']=e['shot_id'].replace('-','_')
                validate_effect(dict(plan,expandedEffects=accepted+[e]),d);accepted.append(e)
            except (ValueError,TypeError,KeyError,AttributeError) as exc:repairs.append('interior_ignored:'+str(exc))
    else:repairs.append('interior_ignored:invalid_list')
    if accepted:plan[FIELD]=accepted
    return plan

def scene(value,prefix):
    d=value['native'];validate_effect(value,d)
    b=bindings(value,d)
    if not b:return old.scene(value,prefix)
    value=dict(value,interiorBindings=b)
    parts=[prefix]
    if any(e['kind']=='focus' for e in value[FIELD]):parts.extend(old.read(old.ROOT/n,h).decode() for n,h in old.PINS.items())
    parts.append(old.read(ROOT/'interior.js',HELPER).decode());js=old.read(ROOT/'executor.js',EXECUTOR).decode()
    if js.count('__LIBRARY_PLAN__')!=1:raise ValueError('Executor marker changed')
    return '\n;\n'.join(parts+[js.replace('__LIBRARY_PLAN__',json.dumps(value,ensure_ascii=True,allow_nan=False,separators=(',',':')),1)])

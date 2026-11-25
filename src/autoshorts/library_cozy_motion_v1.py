"""Optional, source-pinned Cozy motions for fresh expanded-model plans only.

No agent-supplied JavaScript, no automatic motion assignment, no production activation.
"""
from pathlib import Path
import json, hashlib, os

ROOT=Path(__file__).with_name('assets')/'expanded-cozy-motion-v1'
ADMISSION_SHA='a2b02b5bf1cedb2c9052c937c4aa5ea8ef40cfafd4b3436c3785c10d3e2b0fb4'
ENABLED_SHA='37ed53a501f91083cb82cdc4bfa0b492b28add381782b3fe9303d8bcc30ab44e'
C38_SHA='668ec55eaba0a0723f77ba2cbac63765f7139cb7cccfc0c8910deb6bd7464d76'
A04_SHA='9fa8a052a9294db1015611dc28b208983fb4da4f244f0392c5b65faea4fccdfa'
BOOTSTRAP_SHA='d001dac3bb3f1690b55ca4bce234dda1df2c1e4c6672c78b2205a95be8b2a3da'
MARKER='expanded-cozy-motion-v1.json'
FIELD='cozyMotion'
PRESETS=('apresentar_bilateral','apresentar_esquerda','apresentar_direita',
         'olhar_camera','olhar_esquerda','olhar_direita','apresentar_e_olhar')

def checked(path,expected):
    path=Path(path)
    if path.is_symlink() or not path.is_file():raise ValueError('Cozy resource unavailable: '+str(path))
    data=path.read_bytes()
    if hashlib.sha256(data).hexdigest()!=expected:raise ValueError('Cozy resource hash changed: '+str(path))
    return data

def admission():
    d=json.loads(checked(ROOT/'admission.json',ADMISSION_SHA))
    if d.get('version')!=1 or d.get('source_step')!='037' or d.get('selection_policy')!='optional-fresh-plan':
        raise ValueError('Unexpected Cozy admission identity')
    return d

def family(d):
    if not d.get('expanded_model_id'):return None
    name=d.get('actor_namespace','').removeprefix('K.')
    row=admission()['families'].get(name)
    if row is None:return None
    if d['expanded_model_id'] not in row['models'] or row['factory']!=name:return None
    return row

def pinned_value(d):
    r=family(d)
    if r is None:raise ValueError('Cozy selection unavailable for this model')
    return {'version':1,'catalog_sha256':ADMISSION_SHA,
            'model_id':d['expanded_model_id'],'channel':d['slug'],
            'factory':r['factory'],'presets':list(PRESETS)}

def context_enabled(slug,out,d):
    r=family(d)
    if not r or d['slug']!=slug:return False
    out=Path(out);p=out/MARKER
    if p.is_file():
        if p.is_symlink() or json.loads(p.read_text())!=pinned_value(d):raise ValueError('Cozy checkpoint changed')
        return True
    if json.loads(checked(ROOT/'enabled.json',ENABLED_SHA))!={'enabled':True,'automatic':False}:
        return False
    if (out/'plan-written.json').exists() or (out/'plan-reviewed.json').exists() or any(out.glob('writer-*.json')) or any(out.glob('review-*.json')) or any(out.glob('format-repair-*.json')):
        return False
    with p.open('x',encoding='utf8') as f:
        json.dump(pinned_value(d),f,sort_keys=True,ensure_ascii=True)
        f.flush();os.fsync(f.fileno())
    return True

def capabilities(d):
    if family(d) is None:return []
    return [{'preset':p,'allowed_cameras':['ator','cta'],
             'note':'Only one optional movement per actor/CTA shot; no facial animation'} for p in PRESETS]

def prompt(d):
    return (' Para o ator Cozy deste modelo, cozyMotion é opcional: use [] ou até dois objetos '
            '{"shot_id":"ID_EXATO","preset":"PRESET_EXATO"}, somente em tomadas de câmera '
            '"ator" ou "cta", e usando apenas optional_cozy_motion_capabilities. '
            'Presets: '+', '.join(PRESETS)+'. Não prometa movimentos faciais, apontamento '
            'preciso, contato com peças ou sincronização labial. Escolha [] se desnecessário. '
            'Preserve cozyMotion na revisão.')

def base_plan(plan):
    return {k:v for k,v in plan.items() if k!=FIELD} if FIELD in plan else plan

def validate(plan,d):
    if FIELD not in plan:return
    if family(d) is None:raise ValueError('Cozy motion requested for unsupported actor')
    specs=plan[FIELD]
    if not isinstance(specs,list) or len(specs)>2:raise ValueError('Cozy motion needs at most two shot entries')
    shots={s['id']:s for s in plan['shots']}
    seen=set()
    for item in specs:
        if not isinstance(item,dict) or set(item)!={'shot_id','preset'}:
            raise ValueError('Cozy motion fields are restricted')
        sid,preset=item['shot_id'],item['preset']
        if not isinstance(sid,str) or sid in seen or sid not in shots or not isinstance(preset,str) or preset not in PRESETS:
            raise ValueError('Unapproved Cozy motion or duplicated shot')
        if shots[sid]['camera'] not in ('ator','cta'):
            raise ValueError('Cozy motion requires actor/CTA shot')
        seen.add(sid)

def sanitize(plan,d,allowed,repairs):
    if not isinstance(plan,dict) or FIELD not in plan:return plan
    v=plan.pop(FIELD)
    if not allowed:
        repairs.append('cozy_ignored:no_fresh_plan_checkpoint');return plan
    if not isinstance(v,list):
        repairs.append('cozy_ignored:invalid_type');return plan
    if not v:return plan
    candidate=dict(plan,cozyMotion=v)
    try:validate(candidate,d)
    except (TypeError,KeyError,ValueError):
        repairs.append('cozy_ignored:not_admitted');return plan
    plan[FIELD]=v
    return plan

def checkpoint(ai,plan,d):
    if not plan.get(FIELD):return
    if ai is None:raise ValueError('Cozy movement requires pinned directory')
    p=Path(ai)/MARKER
    if p.is_symlink() or not p.is_file() or json.loads(p.read_text())!=pinned_value(d):
        raise ValueError('Cozy checkpoint missing/changed')
    validate(plan,d)

def attach(plan,baseline):
    v=plan.get(FIELD)
    if not v:return baseline
    d=plan['native'];validate(plan,d)
    r=family(d)
    if r is None:raise ValueError('Cozy family not admitted')
    source38=checked(ROOT/'C38.js',C38_SHA).decode('utf8')
    source04=checked(ROOT/'A04.js',A04_SHA).decode('utf8')
    bootstrap=checked(ROOT/'bootstrap.js',BOOTSTRAP_SHA).decode('utf8')
    config={'factory':r['factory'],'pivots':r['pivots'],
            'motion':v,'shots':[{'id':x['id'],'camera':x['camera']} for x in plan['shots']]}
    if bootstrap.count('__COZY_CONFIG__')!=1:raise ValueError('Cozy bootstrap marker changed')
    return baseline+'\n;\n'+source38+'\n;\n'+source04+'\n;\n'+bootstrap.replace('__COZY_CONFIG__',json.dumps(config,ensure_ascii=True,separators=(',',':'),sort_keys=True))

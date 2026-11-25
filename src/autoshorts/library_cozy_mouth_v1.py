"""Pinned, optional and illustrative Cozy mouth poses for fresh expanded-model plans.

No TTS, no audio processing, no phoneme alignment, no implicit assignment.
"""
import hashlib, json, os
from pathlib import Path

ROOT=Path(__file__).with_name('assets')/'expanded-cozy-mouth-v1'
ADMISSION_SHA='76fc17379d438605be66446e77fdac81eb0d25d88e95bee8d2af135994b027fc'
ENABLED_SHA='37ed53a501f91083cb82cdc4bfa0b492b28add381782b3fe9303d8bcc30ab44e'
BOOTSTRAP_SHA='ed93767a57fa06dc4debd6ad3fbcf66176724bac10992f433e7fd239b757a22a'
MARKER='expanded-cozy-mouth-v1.json'
FIELD='cozyMouth'
MODE='illustrative'


def pinned(path,digest):
    p=Path(path)
    if p.is_symlink() or not p.is_file():raise ValueError('Mouth asset missing: '+str(p))
    b=p.read_bytes()
    if hashlib.sha256(b).hexdigest()!=digest:raise ValueError('Mouth hash mismatch: '+str(p))
    return b


def admission():
    r=json.loads(pinned(ROOT/'admission.json',ADMISSION_SHA))
    if r.get('version')!=1 or r.get('source_step')!='049' or r.get('policy')!='explicit-fresh-plan':
        raise ValueError('Unexpected mouth admission')
    return r


def family(d):
    mid=d.get('expanded_model_id')
    if not isinstance(mid,str) or not mid:return None
    ns=d.get('actor_namespace','').removeprefix('K.')
    r=admission()['families'].get(ns)
    if not r or mid not in r['models']:return None
    return r


def pin_value(d):
    r=family(d)
    if r is None:raise ValueError('Mouth unavailable for model')
    return {'version':1,'catalog_sha256':ADMISSION_SHA,'model_id':d['expanded_model_id'],
            'channel':d['slug'],'factory':r['factory'],'mode':MODE}


def context_enabled(slug,out,d):
    r=family(d)
    if not r or d.get('slug')!=slug:return False
    out=Path(out);p=out/MARKER
    if p.exists() or p.is_symlink():
        if p.is_symlink() or json.loads(p.read_text(encoding='utf8'))!=pin_value(d):
            raise ValueError('Mouth checkpoint changed')
        return True
    if json.loads(pinned(ROOT/'enabled.json',ENABLED_SHA))!={'automatic':False,'enabled':True}:
        return False
    if (out/'plan-written.json').exists() or (out/'plan-reviewed.json').exists() or any(out.glob('writer-*.json')) or any(out.glob('review-*.json')) or any(out.glob('format-repair-*.json')):
        return False
    with p.open('x',encoding='utf8') as f:
        json.dump(pin_value(d),f,ensure_ascii=True,sort_keys=True);f.flush();os.fsync(f.fileno())
    return True


def capabilities(d):
    if family(d) is None:return []
    return [{'mode':MODE,'cameras':['ator','cta'],'max_shots':2,
            'requires':'apresentador falando na tomada; ilustrativo sem alinhamento fonetico'}]


def prompt(d):
    return (' O campo cozyMouth é OPCIONAL: omita ou use [] quando a tomada não representar '
            'o personagem falando. Só para tomadas de câmera "ator" ou "cta", use no máximo '
            '2 objetos {"shot_id":"ID_EXATO","mode":"illustrative"}. '
            'A boca procedural é ILUSTRATIVA e não sincronizada com fonemas, voz ou TTS. '
            'Não prometa lip-sync, não use para narrador off-screen e preserve o campo na revisão.')


def base_plan(plan):
    return {k:v for k,v in plan.items() if k!=FIELD} if FIELD in plan else plan


def validate(plan,d):
    if FIELD not in plan:return
    if family(d) is None:raise ValueError('Unsupported Cozy mouth family')
    items=plan[FIELD]
    if not isinstance(items,list) or len(items)>2:raise ValueError('At most two mouth shots')
    shots={s['id']:s for s in plan['shots']}
    seen=set()
    for item in items:
        if not isinstance(item,dict) or set(item)!={'shot_id','mode'}:
            raise ValueError('Unexpected mouth fields')
        sid,mode=item['shot_id'],item['mode']
        if not isinstance(sid,str) or sid not in shots or sid in seen or mode!=MODE:
            raise ValueError('Invalid mouth shot or mode')
        if shots[sid]['camera'] not in ('ator','cta'):
            raise ValueError('Mouth requires actor/CTA camera')
        seen.add(sid)


def sanitize(plan,d,allowed,repairs):
    if not isinstance(plan,dict) or FIELD not in plan:return plan
    value=plan.pop(FIELD)
    if not allowed:
        repairs.append('mouth_ignored:not_new_checkpoint');return plan
    if not isinstance(value,list):
        repairs.append('mouth_ignored:invalid_type');return plan
    if not value:return plan
    candidate=dict(plan,cozyMouth=value)
    try:validate(candidate,d)
    except (KeyError,TypeError,ValueError):
        repairs.append('mouth_ignored:invalid_shot_or_mode');return plan
    plan[FIELD]=value
    return plan


def checkpoint(ai,plan,d):
    if not plan.get(FIELD):return
    if ai is None:raise ValueError('Mouth requires output directory')
    p=Path(ai)/MARKER
    if p.is_symlink() or not p.is_file() or json.loads(p.read_text(encoding='utf8'))!=pin_value(d):
        raise ValueError('Mouth checkpoint absent or changed')
    validate(plan,d)


def attach(plan,baseline):
    items=plan.get(FIELD)
    if not items:return baseline
    d=plan['native'];validate(plan,d)
    r=family(d)
    bootstrap=pinned(ROOT/'bootstrap.js',BOOTSTRAP_SHA).decode('utf8')
    if bootstrap.count('__MOUTH_CONFIG__')!=1:raise ValueError('Mouth marker changed')
    config={'factory':r['factory'],'motion':items,
            'shots':[{'id':s['id'],'camera':s['camera']} for s in plan['shots']]}
    return baseline+'\n;\n'+bootstrap.replace('__MOUTH_CONFIG__',json.dumps(config,ensure_ascii=True,separators=(',',':'),sort_keys=True))

"""Declarative C9 recipe contract candidate. No commands or paths in payload."""
import hashlib
import json
import re

CHANNEL = '80ccd65e-05e3-5b4d-b9af-52978a32d1d8'
YOUTUBE = 'UCBQp-H6k8qxvtQOwMIWizYg'
SOURCE = 'polias-fixa-movel-v1'


def canonical(x):
    return json.dumps(x, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


def digest(x):
    return hashlib.sha256(canonical(x)).hexdigest()


def clean(v, lo, hi):
    if not isinstance(v, str) or v != v.strip() or not lo <= len(v) <= hi or any(ord(c) < 32 for c in v) or any(c in v for c in ('<', '>', '__RECIPE__', '__BEATS__', '\u2028', '\u2029')):
        raise ValueError('Invalid recipe text')
    return v


def validate_envelope(x):
    if not isinstance(x, dict) or set(x) != {'receita', 'descricao', 'tags', 'declaracoes'}:
        raise ValueError('Invalid recipe envelope')
    r = x['receita']
    if not isinstance(r, dict) or set(r) != {'schema','adapter','titulo','capa','falas'} or r['schema'] != 'autoshorts.recipe.v1' or r['adapter'] != SOURCE:
        raise ValueError('Adapter not registered for native recipe contract')
    clean(r['titulo'], 8, 100); clean(r['capa'], 4, 70)
    if not isinstance(r['falas'], list) or len(r['falas']) != 4:
        raise ValueError('Expected four phrases')
    for v in r['falas']: clean(v,20,180)
    if len(set(r['falas'])) != 4: raise ValueError('Repeated phrases')
    d=x['descricao']
    if not isinstance(d,str) or not 10<=len(d)<=5000 or any(ord(c)<32 and c not in '\n\t' for c in d): raise ValueError('Invalid description')
    tags=x['tags']
    if not isinstance(tags,list) or not 1<=len(tags)<=15: raise ValueError('Invalid tags')
    for t in tags: clean(t,1,60)
    if sum(len(t)+1 for t in tags)>450: raise ValueError('Tags too long')
    flags=x['declaracoes']
    if not isinstance(flags,dict) or flags!={'nao_infantil':True,'midia_sintetica':True,'sem_patrocinio':True} or any(type(v) is not bool for v in flags.values()): raise ValueError('Explicit declarations required')
    if len(canonical(x))>16000: raise ValueError('Recipe too large')
    return json.loads(canonical(x))


def job_id(x):
    # Metadata changes must not create another render of the same recipe.
    x=validate_envelope(x)
    return 'mp3d-recipe-'+digest({'recipe':x['receita'],'channel_id':CHANNEL})[:32]


def validate_recipe_job(spec):
    p=spec['parameters']; x=validate_envelope(p['recipe'])
    if (spec['channel_id'],spec['youtube_channel_id'],spec['worker_id'],p['mode'],p['source']) != (CHANNEL,YOUTUBE,'principal','render',SOURCE) or 'script' in p or spec.get('origin') is not None or spec['job_id']!=job_id(x):
        raise ValueError('Recipe destination, mode or job identity mismatch')
    return x


def build_job(x):
    x=validate_envelope(x)
    return {'schema_version':1,'job_id':job_id(x),'channel_id':CHANNEL,'youtube_channel_id':YOUTUBE,'pipeline':'maquina-preguica-3d','worker_id':'principal','parameters':{'mode':'render','source':SOURCE,'recipe':x},'timeout_seconds':7200,'max_attempts':2}


def metadata(x):
    x=validate_envelope(x)
    return {'title':x['receita']['titulo'],'description':x['descricao'],'tags':x['tags'],'privacy_status':'private','made_for_kids':False,'contains_synthetic_media':True,'has_paid_product_placement':False,'publish_at':None}


def verify_manifest(spec, manifest):
    x=validate_recipe_job(spec)
    if any(manifest.get(k)!=spec[k] for k in ('job_id','channel_id','youtube_channel_id','worker_id')) or manifest.get('topic_id')!=spec['job_id'] or manifest.get('recipe_sha256')!=digest(x):
        raise ValueError('Recipe output does not match immutable order')
    md=manifest.get('metadata',{})
    if any(md.get(k)!=v for k,v in metadata(x).items()): raise ValueError('Recipe metadata mismatch')

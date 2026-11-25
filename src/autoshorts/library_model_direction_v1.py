"""Optional direction for expanded assets. Native policy remains delegated unchanged."""
from pathlib import Path
import json, hashlib, re, unicodedata, copy, os
from . import library_effects_v2 as old
ROOT=Path(__file__).with_name('assets')/'expanded-model-direction-v1'
FIELD=old.FIELD
base_plan=old.base_plan
KINDS=('camera_push','camera_pull','camera_arc','focus')
MARKER='expanded-model-direction-contract-v1.json'
CAT_SHA='89f608267151ed713619e4133ac283c7d8eddada3f67821c12f91808866d1433'
ADMISSION_SHA='07ea9b8237ca3af8d0d9c9e3ab43ea6e64efaa8662e0df218dfd6242a2d012d4'
EXECUTOR_SHA='78d0d7f3f71f6b92f222f0c1637be8ff0fbf7ce10fbe50d7fd744222f81870aa'
PINS={'autoshorts-didactic-arrows-v1.js':'0fdb8e21567cf7562bebe7116709ced857c495ca2b4effb68c93ffc96698f7ef','effects.js':'1a4dd33acf70eece045e043efa62145da9d8bc43a04aa9d76ed8f6adf4459201'}

def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h):
    p=Path(p)
    if p.is_symlink():raise ValueError('Unexpected symlink')
    b=p.read_bytes()
    if sha(b)!=h:raise ValueError('Expanded direction asset changed: '+p.name)
    return b

def caps(d):
    if not d.get('expanded_model_id'):return {}
    p=ROOT/'admission.json'
    if not p.exists():return {}
    a=json.loads(read(p,ADMISSION_SHA))
    if a['catalog_sha256']!=CAT_SHA:raise ValueError('Direction catalog differs')
    r=a['models'].get(d['expanded_model_id'])
    return r['capabilities'] if r and r['descriptor_sha256']==old.digest(d) else {}

def marker(d):return {'version':1,'descriptor_sha256':old.digest(d),'model':d['expanded_model_id'],'admission_sha256':ADMISSION_SHA}
def context_enabled(slug,out,d):
    if not d.get('expanded_model_id'):return old.context_enabled(slug,out,d)
    out=Path(out);p=out/MARKER
    if p.exists():
        if json.loads(p.read_text())!=marker(d) or not caps(d):raise ValueError('Pinned model direction changed')
        return 'expanded-v1'
    if any(out.glob('writer-*.json')) or any(out.glob('review-*.json')) or any(out.glob('format-repair-*.json')) or (out/'plan-written.json').exists() or (out/'plan-reviewed.json').exists():return None
    if not (ROOT/'enabled.json').is_file() or not caps(d):return None
    with p.open('x',encoding='utf-8') as f:json.dump(marker(d),f);f.flush();os.fsync(f.fileno())
    return 'expanded-v1'

def capabilities(allowed,d):
    if not d.get('expanded_model_id'):return old.capabilities(allowed,d)
    return caps(d) if allowed=='expanded-v1' else {}

def prompt(allowed,d):
    if not d.get('expanded_model_id'):return old.prompt(allowed,d)
    if allowed!='expanded-v1':return ''
    return (' Direção visual opcional: expandedEffects aceita 0 a 3 objetos, um por cena. '
      'camera_push aproxima, camera_pull afasta, camera_arc muda o ângulo lateral; '
      'use somente combinações de câmera e alvo listadas em optional_visual_capabilities, com kind e shot_id. '
      'focus destaca uma peça inteira com seta, usa kind, shot_id, word, somente em detalhe e nos alvos admitidos. '
      'word deve ser uma palavra única na fala, igual a um termo do ID da peça (ignore acentos e caixa). '
      'Não use a seta para indicar componentes menores ocultos, direção de força ou fluxo. '
      'Não prometa transparência, desmontagem, medidas ou movimento físico diferente de default. '
      'Efeitos não são obrigatórios; use apenas se ajudarem o entendimento. ')

def norm(s):return ''.join(c for c in unicodedata.normalize('NFKD',str(s).lower()) if not unicodedata.combining(c))
def words(s):return re.findall(r'[a-z0-9]+',norm(s))
def terms(s):return words(re.sub(r'([a-z])([A-Z])',r'\1 \2',s))
def check(e,plan,d,c):
    if not isinstance(e,dict):raise ValueError('Effect must be object')
    k=e.get('kind'); sid=e.get('shot_id')
    if not isinstance(k,str) or k not in KINDS or not isinstance(sid,str):raise ValueError('Unknown direction kind')
    if set(e)!=({'kind','shot_id','word'} if k=='focus' else {'kind','shot_id'}):raise ValueError('Unexpected fields')
    s=next((s for s in plan['shots'] if s['id']==sid),None)
    if not s or s['target'] not in c.get(k,{}).get(s['camera'],[]):raise ValueError('Effect/camera/target not admitted')
    if k=='focus':
        w=e['word']
        if not isinstance(w,str) or len(words(w))!=1 or len(norm(w))<3 or norm(w) not in terms(s['target']) or words(s['text']).count(norm(w))!=1:raise ValueError('Focus must name a unique exact target word')

def validate_effect(plan,d):
    if not d.get('expanded_model_id'):return old.validate_effect(plan,d)
    if FIELD not in plan:return
    es=plan[FIELD]
    if not isinstance(es,list) or len(es)>3:raise ValueError('Effect budget')
    c=caps(d);seen=set();focus=0
    for e in es:
        check(e,plan,d,c);sid=e['shot_id'];focus+=e['kind']=='focus'
        if sid in seen or focus>1:raise ValueError('Duplicate effect or focus')
        seen.add(sid)

def sanitize(plan,d,allowed,repairs):
    if not d.get('expanded_model_id'):return old.sanitize(plan,d,allowed,repairs)
    if not isinstance(plan,dict) or FIELD not in plan:return plan
    raw=plan.pop(FIELD);accepted=[]
    if allowed!='expanded-v1' or not isinstance(raw,list):repairs.append('expanded_direction_ignored:not_enabled_or_invalid');return plan
    for e in raw[:12]:
        try:
            e=copy.deepcopy(e)
            if isinstance(e,dict) and isinstance(e.get('shot_id'),str):e['shot_id']=e['shot_id'].replace('-','_')
            validate_effect(dict(plan,expandedEffects=accepted+[e]),d);accepted.append(e)
        except (KeyError,ValueError,TypeError,AttributeError) as ex:repairs.append('expanded_direction_ignored:'+str(ex))
    if accepted:plan[FIELD]=accepted
    return plan

def scene(value,prefix):
    validate_effect(value,value['native'])
    parts=[prefix]
    if any(e['kind']=='focus' for e in value[FIELD]):parts.extend(read(ROOT/n,h).decode() for n,h in PINS.items())
    js=read(ROOT/'executor.js',EXECUTOR_SHA).decode()
    if js.count('__LIBRARY_PLAN__')!=1:raise ValueError('Executor marker changed')
    return '\n;\n'.join(parts+[js.replace('__LIBRARY_PLAN__',json.dumps(value,ensure_ascii=True,allow_nan=False,separators=(',',':')),1)])

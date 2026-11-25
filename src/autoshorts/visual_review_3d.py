
import copy, json, math, re

def need(ok,msg):
    if not ok: raise ValueError(msg)
FIELDS=('p','q','end','fov','key','rim')
CAMERA_FIELDS=FIELDS[:4]

def fields(ref):
    need(type(ref) is dict and 1<=len(ref)<=12,'Invalid shots')
    first=next(iter(ref.values()))
    need(type(first) is dict,'Invalid shot')
    fs=FIELDS if 'key' in first or 'rim' in first else CAMERA_FIELDS
    for name,s in ref.items():
        need(type(name) is str and name.isidentifier() and type(s) is dict and set(s) in (set(fs)|{'actor'},set(fs)|{'actor','gesture'}),'Invalid shot')
        need(type(s['actor']) is bool and ('gesture' not in s or type(s['gesture']) is str),'Invalid actor metadata')
        for k in fs:
            v=s[k];bd=BOUNDS[k]
            if k in ('p','q','end'):
                need(type(v) is list and len(v)==3 and all(number(x,*b) for x,b in zip(v,bd)),'Invalid baseline vector')
            else:need(number(v,*bd),'Invalid baseline number')
    return fs
BOUNDS={'p':((-1.6,1.6),(1.2,2.6),(4.8,7.5)), 'end':((-1.6,1.6),(1.2,2.6),(4.8,7.5)), 'q':((-.65,.2),(1.05,1.55),(0,0)), 'fov':(38,46),'key':(.55,1.3),'rim':(.2,.8)}
DELTA={'p':.45,'q':.25,'end':.45,'fov':3,'key':.25,'rim':.2}

def canonical(x): return json.dumps(x,ensure_ascii=False,allow_nan=False,separators=(',',':'))
def split(source):
    prefix='const shots=';need(source.count(prefix)==1,'Expected one trusted shots block')
    a=source.index(prefix)+len(prefix); b=source.index(';',a); ref=json.loads(source[a:b]);need(type(ref) is dict and 1<=len(ref)<=12,'Invalid shots')
    fields(ref)
    return a,b,ref

def editable(ref):return {n:{k:copy.deepcopy(s[k]) for k in fields(ref)} for n,s in ref.items()}
def obj(p):return {'type':'object','properties':p,'required':list(p),'additionalProperties':False}
def schema(ref):
    s={k:({'type':'array','items':{'type':'number'},'minItems':3,'maxItems':3} if k in ('p','q','end') else {'type':'number','minimum':BOUNDS[k][0],'maximum':BOUNDS[k][1]}) for k in fields(ref)}
    return obj({'decision':{'type':'string','enum':['keep','revise']},'reason':{'type':'string','minLength':8,'maxLength':500},'shots':obj({n:obj(s) for n in ref})})
def number(x,lo,hi):return type(x) in (int,float) and math.isfinite(x) and lo<=x<=hi

def validator(ref):
    baseline=editable(ref)
    def validate(value):
        need(type(value) is dict and set(value)=={'decision','reason','shots'},'Unexpected review fields')
        need(value['decision'] in ('keep','revise') and type(value['reason']) is str and 8<=len(value['reason'])<=500 and not any(ord(c)<32 for c in value['reason']),'Invalid decision/reason')
        shots=value['shots'];need(type(shots) is dict and set(shots)==set(ref),'Unknown shot')
        for n,s in shots.items():
            need(type(s) is dict and set(s)==set(fields(ref)),'Unexpected shot fields')
            for k in fields(ref):
                v=s[k];old=baseline[n][k];bd=BOUNDS[k]
                if k in ('p','q','end'):
                    need(type(v) is list and len(v)==3 and all(number(x,*b) and abs(x-y)<=DELTA[k]+1e-9 for x,y,b in zip(v,old,bd)),'Vector outside allowed bounds/delta')
                else:need(number(v,*bd) and abs(v-old)<=DELTA[k]+1e-9,'Numeric value outside bounds/delta')
        need((shots==baseline)==(value['decision']=='keep'),'Decision inconsistent with changes')
        return True
    return validate

def apply(source,answer):
    a,b,ref=split(source);validator(ref)(answer)
    if answer['decision']=='keep':return source
    out=copy.deepcopy(ref)
    for n in out:out[n].update(answer['shots'][n])
    return source[:a]+canonical(out)+source[b:]
def prompt(ref, adapter="engrenagens", revision=0):
    return canonical({'adapter':adapter,'revision':revision,'frames':'folha com quatro imagens em ordem; avalie apenas o que está visível','current_shots':editable(ref),'absolute_bounds':{k:BOUNDS[k] for k in fields(ref)},'max_delta_per_value':{k:DELTA[k] for k in fields(ref)},'task':'Avalie enquadramento, legibilidade, luz e sobreposição. Ajuste somente os campos presentes; se luz não for configurável, preserve-a. Retorne keep para manter ou revise com valores absolutos de todos os planos. Não altere roteiro, personagens, mecanismos, timeline ou proporções. Não certifique movimento, física ou sincronismo auditivo. Respeite todos os limites numéricos e mantenha inalterado tudo que não precisa de revisão.'})


def review_loop(source, image, *, adapter, evaluate, render_preview, max_revisions=2):
    """Pure orchestration. Callbacks own transport/ledger and isolated rendering.
    No network, writes, publication, or automatic retries in this module.
    A keep decision is a still-frame opinion, not final media approval.
    """
    need(type(max_revisions) is int and 0<=max_revisions<=2,'Invalid revision limit')
    need(isinstance(adapter,str) and 0<len(adapter)<=80 and re.fullmatch(r'[A-Za-z0-9_-]+',adapter) is not None,'Invalid adapter')
    need(isinstance(image,bytes) and 0<len(image)<=8*1024*1024,'Invalid preview')
    split(source); current=source; history=[]
    for round_no in range(max_revisions+1):
        _,_,ref=split(current)
        answer=evaluate(prompt(ref,adapter,round_no),schema(ref),image,validator(ref),round_no)
        validator(ref)(answer)
        history.append({'round':round_no,'decision':answer['decision'],'reason':answer['reason']})
        if answer['decision']=='keep':
            return {'status':'VISUAL_KEEP','source':current,'history':history,'revisions':round_no,'human_review_required':True}
        if round_no==max_revisions:
            return {'status':'VISUAL_REVIEW_LIMIT','source':current,'history':history,'revisions':round_no,'human_review_required':True}
        candidate=apply(current,answer)
        image=render_preview(candidate,round_no+1)
        need(isinstance(image,bytes) and 0<len(image)<=8*1024*1024,'Invalid rendered preview')
        current=candidate
    raise AssertionError('unreachable')


def offline_contract(source, image, adapter):
    import hashlib
    need(type(image) is bytes and 0<len(image)<=1024*1024 and image.startswith(b'\xff\xd8\xff'),'Invalid JPEG')
    _,_,ref=split(source)
    def fake(prompt_text, response_schema, image_bytes, check, n):
        need(n==0 and response_schema==schema(ref) and image_bytes==image,'Offline contract mismatch')
        answer={'decision':'keep','reason':'FIXTURE OFFLINE: sem avaliacao de qualidade.','shots':editable(ref)}
        need(check(answer) is True,'Offline validator failed')
        return answer
    def forbidden(*args): raise AssertionError('Offline must not render')
    r=review_loop(source,image,adapter=adapter,evaluate=fake,render_preview=forbidden)
    need(r['status']=='VISUAL_KEEP' and r['source']==source,'Offline modified scene')
    return {'status':'OFFLINE_CONTRACT_ONLY','inference_requests':0,'human_review_required':True,
            'adapter':adapter,'editable_fields':list(fields(ref)),'shot_count':len(ref),
            'scene_sha256':hashlib.sha256(source.encode()).hexdigest(),'image_sha256':hashlib.sha256(image).hexdigest(),
            'schema_sha256':hashlib.sha256(canonical(schema(ref)).encode()).hexdigest()}

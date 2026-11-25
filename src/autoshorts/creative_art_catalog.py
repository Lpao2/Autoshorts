"""Local checked registry -> artistic candidates -> pinned native visual bundle."""
import hashlib,json
from pathlib import Path
from . import shared_visual_assets as s,visual_catalog as v

def digest(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def candidates(machine,topic,profile,registry=s.REGISTRY):
    machine=Path(machine);rows=s.available(machine,registry);cid=profile['channel_id']
    env=[r for r in rows if r.get('channel_id')==cid and r.get('group')=='Canais'];require(bool(env),'Sem cenário personalizado verificado')
    # Share only public catalog labels, not paths, credentials, or profile logos.
    options=[{k:r[k] for k in ('assignment_id','package_id','package_name','namespace','channel_id','group')} for r in env]
    def fingerprint(r):
        return digest(sorted((Path(i['path']).name,i['sha256']) for i in r.get('runtime_files',[])+r.get('contract_files',[])))
    for opt,row in zip(options,env):opt['contract_fingerprint']=fingerprint(row)
    shared=s.choose(machine,topic,profile,registry)
    require(bool(shared['actors']),'Sem personagem verificado')
    thin={g:[{**{k:r[k] for k in ('assignment_id','namespace') if k in r},'contract_fingerprint':fingerprint(r)} for r in a] for g,a in shared.items()}
    result={'schema':'autoshorts.art-catalog.v1','channel_id':cid,'profile':{k:profile[k] for k in ('name','language','style','color','visual_direction') if k in profile},'environments':options,'shared':thin}
    result['catalog_sha256']=digest(result);return result

def bind(machine,topic,profile,catalog,direction,registry=s.REGISTRY):
    require(direction.get('status')=='ART_CANDIDATE_NOT_RENDERED','Direção inválida')
    current=candidates(machine,topic,profile,registry);require(current==catalog and direction['catalog_sha256']==current['catalog_sha256'] and direction['channel_id']==current['channel_id'],'Catálogo ou canal alterado')
    selected=direction['plan']['environment_id'];require(selected in {r['assignment_id'] for r in current['environments']},'Ambiente não autorizado')
    rows=[r for r in s.available(Path(machine),registry) if r['assignment_id']==selected];require(len(rows)==1,'Ambiente ausente ou ambíguo');r=rows[0]
    fields=('assignment_id','package_id','namespace','root','manuals','demos','runtime_files','contract_files')
    env={k:r[k] for k in fields};env.update(version=1,reason='art_direction_verified_channel_package',options=[{'assignment_id':x['assignment_id'],'name':x['package_name'],'namespace':x['namespace']} for x in current['environments']])
    require(bool(env['manuals']) and bool(env['demos']),'Manual ou demo ausente')
    # The native selection carries full contract files, not only an ID.
    bundle={'version':1,'environment':env,'shared':s.choose(Path(machine),topic,profile,registry)};v.assert_bundle(bundle)
    pinned={str(Path(x['path']).resolve()) for x in env['contract_files']};require(all(str(Path(p).resolve()) in pinned for p in env['manuals']+env['demos']),'Manual/demo não fixados por hash')
    plan=direction['plan'];require(plan['mode'] in ('workshop','interior','outdoor','studio') and ((plan['mode']=='outdoor' and plan['sky'] in ('day','night')) or (plan['mode']!='outdoor' and plan['sky']=='none')),'Fundo incompatível')
    return {'status':'PINNED_ART_PLAN_NOT_RENDERED','visual_selection':bundle,'composition_options':{'compositionMode':plan['mode'],'sky':plan['sky']},'provenance':v.provenance(bundle),'art_plan':plan,'contract_guidance':v.guidance(env)}


def library_candidates(machine, topic, channel, inventory, *, mode="production", registry=s.REGISTRY):
    """Compact expanded archive view, joined to the existing verified registry.

    Candidate suggestions never change the production eligibility used by bind().
    """
    from .library_archive import select
    return select(inventory, channel, topic, mode, verified=s.available(Path(machine), registry))

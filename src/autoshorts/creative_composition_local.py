"""Pin real library contracts and validate authoring without executing JavaScript."""
from pathlib import Path
import json,hashlib,subprocess,re,tempfile,shutil
from . import creative_art_catalog as ac,visual_catalog as vc,shared_visual_assets as sva

def prepare(machine,topic,profile,cat,art,*,registry=sva.REGISTRY):
    machine=Path(machine);b=ac.bind(machine,topic,profile,cat,art,registry);v=b['visual_selection'];vc.assert_bundle(v)
    # Complete package manual/demo and actor contracts take priority over generic reference material.
    from . import assembly_policy,scene_environment,actor_direction,spatial_layout
    text=b['contract_guidance']+sva.guidance(machine,topic,profile=profile,selected=v['shared'])+assembly_policy.GUIDANCE+scene_environment.GUIDANCE+actor_direction.GUIDANCE+spatial_layout.GUIDANCE
    for name in ('metodo/formula-roteiro.md','metodo/ritmo-e-visual.md','referencias/kit-indice.md'):
        p=machine/name
        if p.is_file() and not p.is_symlink():
            part=p.read_text();candidate=text+'\n'+part
            if len(candidate.encode())<=79000:text=candidate
    text=text.replace(str(Path.home()),'~')
    if len(text.encode())>79000:raise ValueError('Contratos completos excedem 79 KB; compactar explicitamente, sem truncar.')
    vc.assert_bundle(v)
    return {'environment_id':v['environment']['assignment_id'],'namespace':v['environment']['namespace'],'actors':[r['namespace'] for r in v['shared']['actors']],'catalog_sha256':cat['catalog_sha256'],'guidance':text},b

def check(candidate,contract,bound,*,node=None):
    from .creative_episode import validate
    if candidate.get('status')!='COMPOSITION_CANDIDATE_NOT_EXECUTED':raise ValueError('Candidato inválido')
    digest=hashlib.sha256(json.dumps(contract,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
    if candidate['contract_sha256']!=digest:raise ValueError('Contrato incorreto')
    vc.assert_bundle(bound['visual_selection']);episode=candidate['episode'];script=validate(episode)
    from .assembly_policy import validate as av
    av(script,required=True)
    if script.get('ambienteAutoShorts')!=bound['composition_options']:raise ValueError('Ambiente divergente')
    exe=node or shutil.which('node') or str(Path.home()/'.nvm/versions/node/v24.22.2/bin/node')
    with tempfile.TemporaryDirectory() as td:
        path=Path(td)/'cena.js';path.write_text(episode['scene_js']);p=subprocess.run([exe,'--check',str(path)],capture_output=True,text=True,timeout=30)
        if p.returncode:raise ValueError('Sintaxe JS inválida')
    return {'status':'STATIC_CANDIDATE_REQUIRES_MANUAL_REVIEW','script':script,'provenance':bound['provenance'],'executed':False,'publication':False}

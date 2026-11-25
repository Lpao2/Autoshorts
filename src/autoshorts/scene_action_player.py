"""C7C — Interpretador restrito do storyboard C7B para controle visual.

Somente receita de laboratório guincho-c5b-v1. Não gera arte arbitrária,
não certifica colisão nem produz narração. Compõe JS fixo a partir de dados
validados; constrói APENAS uma cena de ensaio isolada da original homologada.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path

from .scene_storyboard_contract import validate

SOURCE_SCENE_SHA = '41c9e8f9f0b360467b7e4fe9d1f122c871c117d6a956dc0e65bf0683222e6ec2'
SCHEMA = 'autoshorts.scene-actions.v1'
CAMERA = {
    'detalhe_roda': {'position': [3.10, 2.56, 5.52], 'look_at': [-0.48, 1.72, 0.49]},
    'mecanismo': {'position': [0.35, 2.75, 4.00], 'look_at': [-0.50, 1.62, 0.20]},
    'geral': {'position': [0.60, 2.90, 5.10], 'look_at': [-0.48, 1.31, 0.05]},
    'personagem': {'position': [3.00, 2.46, 5.40], 'look_at': [1.76, 1.39, 1.60]},
}
BASE_SCENE_END='window.CENA={montar,cena,capa,objetosNarrativos:C};\n})();'


def sha(data):
    if isinstance(data, Path): data=data.read_bytes()
    if isinstance(data,str): data=data.encode('utf-8')
    return hashlib.sha256(data).hexdigest()


def compile_plan(obj):
    res=validate(obj)
    beats=[]
    for beat, entry in zip(obj['beats'], res['timeline_estimativa']):
        beats.append({
            'id':beat['id'], 'action':beat['action'],
            'start':entry['inicio_estimado'], 'end':entry['fim_estimado'],
            'camera':beat['camera']
        })
    total=res['duracao_estimada_s']
    if len(beats)!=6 or [x['action'] for x in beats]!=[
        'foco_mecanismo','giro_permitido','retorno_sem_lingueta',
        'instalar_lingueta','tentar_retorno_bloqueado','explicar_resultado']:
        raise ValueError('C7C: storyboard nao pertence a receita homologada')
    return {
      'schema':SCHEMA,'storyboard_schema':res['schema'],
      'recipe_id':res['recipe_id'],'component_id':res['component_id'],
      'duration_estimated_seconds':total,'beats':beats,
      'approved_component_runtime':'K.MPCatracaLinguetaV1',
      'camera_presets':CAMERA,
      'requires_real_audio_timeline':True,'visual_review_pending':True,
      'scientific_scope':'cinematica_sem_simulacao_de_forcas_ou_contato',
      'only_reference_scene_supported':True,'not_authorized_for_publishing':True
    }


def _smooth(x):
    x=max(0.,min(1.,x))
    return x*x*(3-2*x)


def sample(plan,t):
    if isinstance(t,bool) or not isinstance(t,(float,int)) or not math.isfinite(t) or t<0:
        raise ValueError('C7C: tempo invalido')
    duration=plan['duration_estimated_seconds']
    t=min(float(t),duration)
    beat=next((b for b in plan['beats'] if t < b['end']),plan['beats'][-1])
    pct=_smooth((t-beat['start'])/(beat['end']-beat['start']))
    act=beat['action']
    ang=0.;show=False;locked=False;blocked=False
    if act=='giro_permitido':ang=-1.4*pct
    elif act=='retorno_sem_lingueta':ang=-1.4*(1-pct)
    elif act=='instalar_lingueta':show=pct>=0.5;locked=show
    elif act=='tentar_retorno_bloqueado':show=locked=blocked=True
    elif act=='explicar_resultado':
        show=locked=True
        ang=-0.55*pct
    return {'beat':beat['id'],'action':act,'time':round(t,6),
            'angle_radians':round(ang,8),'tongue_visible':show,
            'locked':locked,'blocked_reverse_probe':blocked,
            'camera':beat['camera']}


# Codigo JS fixo auditavel: so recebe constantes numericas e ids validados.
RUNTIME_TEMPLATE=r'''/* AUTOSHORTS_C7C_VISUAL_CONTROLLER_V1 — ENSAIO ISOLADO, NAO PUBLICAVEL */
(function(root){
'use strict';
const PLAN=__AUTOSHORTS_C7C_PLAN__;
const CAM=PLAN.camera_presets;
function smooth(n){n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);}
function sample(t){
 if(!Number.isFinite(t)||t<0)throw Error('C7C tempo invalido');
 t=Math.min(t,PLAN.duration_estimated_seconds);
 let beat=PLAN.beats[PLAN.beats.length-1];
 for(const b of PLAN.beats){if(t<b.end){beat=b;break;}}
 const p=smooth((t-beat.start)/(beat.end-beat.start));
 let angle=0,show=false,locked=false,probe=false;
 if(beat.action==='giro_permitido')angle=-1.4*p;
 else if(beat.action==='retorno_sem_lingueta')angle=-1.4*(1-p);
 else if(beat.action==='instalar_lingueta'){show=p>=0.5;locked=show;}
 else if(beat.action==='tentar_retorno_bloqueado'){show=true;locked=true;probe=true;}
 else if(beat.action==='explicar_resultado'){show=true;locked=true;angle=-.55*p;}
 return {beat:beat.id,action:beat.action,time:t,angle_radians:angle,
   tongue_visible:show,locked:locked,blocked_reverse_probe:probe,camera:beat.camera};
}
function apply(t,component,camera){
 if(!component||!component.g||!component.roda||!component.suporte||
     component.roda===component.suporte||
     component.roda.parent!==component.g||component.suporte.parent!==component.g||
     typeof component.reiniciar!=='function'||typeof component.girar!=='function'||
     typeof component.estado!=='function')throw Error('C7C API de catraca/lingueta incompatível');
 if(!camera||!camera.position||typeof camera.position.set!=='function'||
   typeof camera.lookAt!=='function'||typeof camera.updateProjectionMatrix!=='function')
   throw Error('C7C camera incompatível');
 const s=sample(t);
 component.reiniciar({angulo:s.angle_radians,travada:s.locked});
 component.suporte.visible=s.tongue_visible;
 if(s.blocked_reverse_probe){
   const before=component.estado().angulo;
   const result=component.girar(.04,{travada:true});
   if(!result||result.bloqueada!==true||
       Math.abs(component.estado().angulo-before)>1e-7)
     throw Error('C7C: tentativa inversa nao foi bloqueada');
 }
 const preset=CAM[s.camera];if(!preset)throw Error('C7C camera nao homologada');
 camera.position.set(...preset.position);
 camera.lookAt(...preset.look_at);
 camera.fov=39;camera.updateProjectionMatrix();
 return s;
}
root.AutoShortsC7C=Object.freeze({sample,apply});
})(window);
'''


def render_js(plan):
    if plan.get('schema')!=SCHEMA or plan.get('recipe_id')!='guincho-c5b-v1':
        raise ValueError('C7C: plano nao homologado')
    compact=json.dumps(plan,ensure_ascii=False,separators=(',',':'),allow_nan=False)
    # Escape delimitadores JS sensiveis de JSON, sem alterar o significado dos dados.
    compact=compact.replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    return RUNTIME_TEMPLATE.replace('__AUTOSHORTS_C7C_PLAN__',compact)


def inject_reference_scene(source,js):
    if sha(source)!=SOURCE_SCENE_SHA or source.count(BASE_SCENE_END)!=1:
        raise ValueError('C7C: somente a cena compilada C6C de hash homologado')
    if 'AUTOSHORTS_C7C_VISUAL_CONTROLLER_V1' in source:
        raise ValueError('C7C: o controlador ja foi injetado')
    bridge='''
// C7C: este gancho substitui a animação SOMENTE NA COPIA DE LABORATORIO.
// A timeline C7B é estimada; NAO corresponde aos WAVs da C5B.
const c7cOriginalCena = window.CENA.cena;
const c7cOriginalCapa = window.CENA.capa;
window.C7C_ORIGINAL_C5B={cena:c7cOriginalCena,capa:c7cOriginalCapa};
window.CENA.cena=function(tc){
  const current=window.AutoShortsC7C.apply(tc,catracaBiblioteca,K.camera);
  window.C7C_DEBUG={...current,scene:'laboratorio_c7c',apenas_catraca_e_camera:true};
  return current;
};
window.CENA.capa=function(){return window.CENA.cena(0);};
'''
    # O motor original (montar e extensões) continua montando os objetos,
    # mas a função cena é substituída apenas nesta COPIA. Outros objetos
    # permanecem estáticos: nao se afirma demonstracao mecanica completa.
    return source.replace(BASE_SCENE_END,
        'window.CENA={montar,cena,capa,objetosNarrativos:C};\n'+js+'\n'+bridge+'\n})();',1)


def cli(argv=None):
    ap=argparse.ArgumentParser(description='C7C: gerar plano e controle visual de teste')
    ap.add_argument('--storyboard',type=Path,required=True)
    ap.add_argument('--scene',type=Path,required=True)
    ap.add_argument('--output',type=Path,required=True)
    args=ap.parse_args(argv)
    for path in (args.storyboard,args.scene):
        if not path.is_file() or path.is_symlink():raise ValueError('C7C: arquivo de entrada invalido/symlink')
    if args.storyboard.stat().st_size>32768 or args.scene.stat().st_size>65536:
        raise ValueError('C7C: tamanho de entrada excedido')
    scene=args.scene.read_text(encoding='utf-8')
    storyboard=json.loads(args.storyboard.read_text(encoding='utf-8'))
    plan=compile_plan(storyboard)
    js=render_js(plan)
    output=inject_reference_scene(scene,js)
    if args.output.is_symlink() or (args.output.exists() and any(args.output.iterdir())):
        raise ValueError('C7C: diretorio de saida deve estar vazio e nao ser symlink')
    args.output.mkdir(parents=True,exist_ok=True)
    (args.output/'PLANO_ACOES.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (args.output/'CONTROLE_C7C.js').write_text(js,encoding='utf-8')
    (args.output/'CENA_C7C_PREVIA.js').write_text(output,encoding='utf-8')
    print(json.dumps({'status':'C7C_PREVIA_ISOLADA_GERADA','source_sha':sha(scene),
                      'preview_sha':sha(output),'visual_review_pending':True},ensure_ascii=False))
    return 0

if __name__=='__main__':raise SystemExit(cli())

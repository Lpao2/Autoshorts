"""AutoShorts C6C: gera pontos C6B a partir de intencao visual, sem IA.

Escopo v1 deliberadamente restrito a receita C5B do guincho (hash aprovado).
O roteiro/planejador declara uma demonstracao, nao escreve JavaScript nem
bindings. O modulo identifica papeis com C6A e compoe um slot para C6B.
Nao certifica contato fisico, layout nem resultado visual de video completo.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile

from .component_composer import resolve

SCHEMA='autoshorts.auto-mount.v1'
RECIPE='guincho-c5b-v1'
DEMONSTRATION='antirretorno_de_carga'
ANCHOR='/* AUTOSHORTS_C6C_MOUNT:guincho-c5b-v1 */'
TEMPLATE_SHA='b1499225d688a7791f22dad4ea42689e6a7e2aeee929774f0f6f67a6a8cc6123'
SLOT_SHA='11af8fe5f23c685d01faea16824d569caf873ac4c44da8c5d16028b477718b78'
COMPILED_SHA='41c9e8f9f0b360467b7e4fe9d1f122c871c117d6a956dc0e65bf0683222e6ec2'


def sha(content):
    if isinstance(content,Path):content=content.read_bytes()
    if isinstance(content,str):content=content.encode('utf-8')
    return hashlib.sha256(content).hexdigest()


def plan_request(obj):
    if not isinstance(obj,dict) or set(obj)-{'schema','recipe_id','demonstration','additional_parts'}:
        raise ValueError('C6C: campos desconhecidos no plano')
    if obj.get('schema')!=SCHEMA or obj.get('recipe_id')!=RECIPE or obj.get('demonstration')!=DEMONSTRATION:
        raise ValueError('C6C: schema, receita ou demonstracao nao suportados')
    extras=obj.get('additional_parts',[])
    if not isinstance(extras,list) or len(extras)>12 or any(not isinstance(v,str) or not 1<=len(v)<=80 for v in extras):
        raise ValueError('C6C: additional_parts invalido')
    if len(extras)!=len(set(extras)):
        raise ValueError('C6C: additional_parts duplicados')
    # A semantica antirretorno determina os papeis, nao ha slots no plano.
    return ['catraca','lingueta']+[s for s in extras if s not in ('catraca','lingueta')]


def validated_slot(scene, plan, registry, machine):
    roles=plan_request(plan)
    resolution=resolve(roles,registry,machine)
    unresolved=resolution.get('unresolved_parts') or []
    if unresolved:
        raise ValueError('C6C: SEM_ADAPTADOR_API_COMPROVADO: '+', '.join(p.get('part','?') for p in unresolved))
    matches=[x for x in resolution.get('reused_components',[]) if x.get('adapter_id')=='catraca-lingueta-v1']
    if len(matches)!=1 or not {'catraca','lingueta'}.issubset(set(matches[0].get('roles',[]))):
        raise ValueError('C6C: C6A nao comprovou catraca e lingueta')
    if len(resolution.get('reused_components',[]))!=1:
        raise ValueError('C6C: ha componentes adicionais sem receita de montagem aprovada')
    current_sha=sha(scene)
    # Reexecucao idempotente somente para hashes testados da propria receita.
    if current_sha==SLOT_SHA and scene.count('AUTOSHORTS_SLOT_C6B')==1:
        return scene,{'status':'C6C_SLOT_JA_EMITIDO','slots_emitidos':0,'papeis':roles,'plano_c6a':resolution}
    if current_sha==COMPILED_SHA and scene.count('C6B_COMPILADO:catraca-lingueta-v1')==1:
        return scene,{'status':'C6C_SLOT_JA_COMPILADO','slots_emitidos':0,'papeis':roles,'plano_c6a':resolution}
    if current_sha!=TEMPLATE_SHA:
        raise ValueError('C6C: cena diferente da receita C5B homologada; nao gerar slot arbitrario')
    if scene.count(ANCHOR)!=1:
        raise ValueError('C6C: ancora unica nao encontrada na receita')
    if 'AUTOSHORTS_SLOT_C6B' in scene or 'C6B_COMPILADO' in scene:
        raise ValueError('C6C: cena possui componente preexistente ambiguo')
    # Receita fixa previamente homologada. O plano nao fornece JS, binding nem codigo.
    spec={'adapter':'catraca-lingueta-v1','parent':'roda','variable':'catracaBiblioteca',
          'bindings':{'catraca':'C.roda','lingueta':'C.lingueta'},
          'options':{'raio':.367,'dentes':12,'espessura':.085,'sentidoPermitido':-1,'posicao':[0,0,0]},
          'start_hidden':True}
    replacement='/* AUTOSHORTS_SLOT_C6B '+json.dumps(spec,separators=(',',':'),ensure_ascii=False)+' */'
    result=scene.replace(ANCHOR,replacement,1)
    if sha(result)!=SLOT_SHA:
        raise ValueError('C6C: assinatura da cena com slot nao corresponde a C6B validada')
    return result,{'status':'C6C_SLOT_EMITIDO_REQUER_COMPILACAO','slots_emitidos':1,
                   'papeis':roles,'adaptador':'catraca-lingueta-v1',
                   'scene_sha_before':current_sha,'scene_sha_after':sha(result),
                   'revisao_visual_pendente':True,'plano_c6a':resolution}


def write_json(path,obj):
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')


def atomic_write(path,data):
    fd,tmp=tempfile.mkstemp(prefix=path.name+'.tmp-',dir=str(path.parent))
    try:
        with os.fdopen(fd,'wb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)


def main(argv=None):
    ap=argparse.ArgumentParser(description='AutoShorts C6C — plano semantico para slot C6B')
    ap.add_argument('--episodio',type=Path,required=True)
    ap.add_argument('--machine',type=Path,required=True)
    ap.add_argument('--registry',type=Path,default=Path.home()/'.config/autoshorts/visual-assets.json')
    ap.add_argument('--plan',type=Path,default=None)
    ap.add_argument('--report',type=Path,required=True)
    ap.add_argument('--aplicar',action='store_true')
    args=ap.parse_args(argv)
    plan_path=args.plan or (args.episodio/'plano-montagem.c6c.json')
    if args.report.is_symlink():raise RuntimeError('Relatorio C6C nao pode ser symlink')
    args.report.mkdir(parents=True,exist_ok=True)
    rec={'schema':SCHEMA,'aplicado':False,'sem_voz':True,'sem_render':True,'sem_publicacao':True}
    try:
        if not plan_path.exists():
            if args.plan is not None:raise ValueError('Plano C6C explicitamente solicitado nao existe')
            rec['status']='SEM_PLANO_C6C'
        else:
            if plan_path.is_symlink() or not plan_path.is_file():raise ValueError('Plano C6C invalido/symlink')
            if plan_path.stat().st_size>16384:raise ValueError('Plano C6C grande demais')
            scene_path=args.episodio/'cena.js'
            if scene_path.is_symlink() or not scene_path.is_file():raise ValueError('Cena C6C invalida/symlink')
            scene=scene_path.read_text(encoding='utf-8')
            plan=json.loads(plan_path.read_text(encoding='utf-8'))
            result,detail=validated_slot(scene,plan,args.registry,args.machine)
            rec.update(detail)
            rec['plan_sha256']=sha(plan_path)
            if result!=scene:
                if args.aplicar:
                    backup=args.episodio/'testes'/'c6c_pre_slot'
                    if backup.is_symlink():raise ValueError('Backup C6C e symlink')
                    backup.mkdir(parents=True,exist_ok=True)
                    original=backup/(sha(scene)+'.js')
                    if original.is_symlink():raise ValueError('Backup de cena e symlink')
                    if original.exists():
                        if original.read_text(encoding='utf-8')!=scene:raise ValueError('Backup de cena divergiu')
                    else:
                        with original.open('x',encoding='utf-8') as f:f.write(scene)
                    if sha(scene_path)!=sha(scene):raise ValueError('Cena mudou durante preflight C6C')
                    atomic_write(scene_path,result.encode('utf-8'))
                    rec['backup']=str(original)
                    rec['aplicado']=True
                else:
                    (args.report/'CENA_C6C_PREVIA.js').write_text(result,encoding='utf-8')
    except Exception as exc:
        rec['status']='C6C_BLOQUEADO'
        rec['erro']=str(exc)
        write_json(args.report/'PLANO_C6C.json',rec)
        print('C6C: BLOQUEADO:',exc,file=sys.stderr)
        return 2
    write_json(args.report/'PLANO_C6C.json',rec)
    print('C6C:',rec['status'],'aplicado=',rec['aplicado'])
    return 0

if __name__=='__main__':raise SystemExit(main())

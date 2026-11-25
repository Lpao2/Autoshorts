"""AutoShorts C6B: ponte de composicao verificada para produtores locais.

Somente slots declarados explicitamente. O adaptador e validado pelo C6A
contra registro+hash antes de inserir JS. Sem geracao procedural implicita.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
import tempfile

from .component_composer import resolve

MARKER=re.compile(r'/\*\s*AUTOSHORTS_SLOT_C6B\s+(\{.*?\})\s*\*/',re.S)
IDENT=re.compile(r'^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$')
ALLOWED={'catraca-lingueta-v1'}


def sha(data):
    if isinstance(data,Path):data=data.read_bytes()
    if isinstance(data,str):data=data.encode('utf-8')
    return hashlib.sha256(data).hexdigest()


def _ident(text,label):
    if not isinstance(text,str) or not IDENT.fullmatch(text):
        raise ValueError('Identificador JS invalido para '+label)
    return text


def _options(raw):
    allowed={'raio','dentes','espessura','sentidoPermitido','posicao'}
    if not isinstance(raw,dict) or set(raw)-allowed:
        raise ValueError('Opcoes do componente invalidas')
    opts={'raio':.367,'dentes':12,'espessura':.085,'sentidoPermitido':-1,'posicao':[0,0,0]}
    opts.update(raw)
    for key in ('raio','espessura'):
        x=opts[key]
        if isinstance(x,bool) or not isinstance(x,(int,float)) or not math.isfinite(x) or not ({'raio':(.1,2.5),'espessura':(.02,.30)}[key][0] <= float(x) <= {'raio':(.1,2.5),'espessura':(.02,.30)}[key][1]):
            raise ValueError('Parametro invalido '+key)
    dents=opts['dentes']
    if isinstance(dents,bool) or not isinstance(dents,int) or not 8<=dents<=36:
        raise ValueError('Numero de dentes invalido')
    if opts['sentidoPermitido'] not in (-1,1) or isinstance(opts['sentidoPermitido'],bool):
        raise ValueError('Sentido permitido deve ser +1 ou -1')
    p=opts['posicao']
    if not isinstance(p,list) or len(p)!=3 or any(isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or abs(v)>100 for v in p):
        raise ValueError('Posicao deve conter 3 coordenadas finitas')
    return opts


def render_slot(raw,index):
    if not isinstance(raw,dict) or raw.get('adapter')!='catraca-lingueta-v1':
        raise ValueError('Slot nao reconhecido ou adaptador nao permitido')
    if set(raw)-{'adapter','parent','variable','bindings','options','start_hidden'}:
        raise ValueError('Campos desconhecidos em slot')
    parent=_ident(raw.get('parent'),'parent')
    variable=_ident(raw.get('variable','__as_c6b_'+str(index)),'variable')
    if '.' in variable:
        raise ValueError('variable deve ser identificador simples')
    bindings=raw.get('bindings')
    if not isinstance(bindings,dict) or set(bindings)!={'catraca','lingueta'}:
        raise ValueError('Slot deve mapear catraca e lingueta separadamente')
    left=_ident(bindings['catraca'],'binding catraca')
    right=_ident(bindings['lingueta'],'binding lingueta')
    if left==right or left==parent or right==parent:
        raise ValueError('Bindings sobrepostos ou parent usado como componente')
    opts=_options(raw.get('options',{}))
    hide=raw.get('start_hidden',True)
    if not isinstance(hide,bool):raise ValueError('start_hidden deve ser booleano')
    b=json.dumps(opts,ensure_ascii=False,separators=(',',':'),allow_nan=False)
    # Fabrica JS unica, com guarda explicita contra aninhamento.
    return (f'/* C6B_COMPILADO:catraca-lingueta-v1 slot={index} */\n'
            f'if(!K.MPCatracaLinguetaV1 || typeof K.MPCatracaLinguetaV1.criar!=="function") throw Error("C6B: API ausente");\n'
            f'{variable}=K.MPCatracaLinguetaV1.criar(Object.assign({{parent:{parent}}},{b}));\n'
            f'if(!{variable}.g || !{variable}.roda || !{variable}.suporte || {variable}.roda==={variable}.suporte || '
            f'{variable}.roda.parent!=={variable}.g || {variable}.suporte.parent!=={variable}.g) '
            f'throw Error("C6B: catraca e lingueta devem ser grupos irmaos");\n'
            f'{left}={variable}.roda;\n{right}={variable}.suporte;\n'
            +(f'{variable}.suporte.visible=false;\n' if hide else ''))


def compile_scene(scene,allowed=None):
    """Retorna (texto_compilado, manifest). Sem slots, nao altera a cena."""
    if allowed is None:allowed=ALLOWED
    matches=list(MARKER.finditer(scene))
    if not matches:
        return scene,{'status':'SEM_SLOTS','slots':0,'adaptadores':[]}
    if len(matches)>12:raise ValueError('Maximo de 12 slots por cena')
    parsed=[]
    for i,m in enumerate(matches,1):
        data=json.loads(m.group(1))
        if data.get('adapter') not in allowed:
            raise ValueError('Adaptador do slot nao comprovado pelo compositor C6A')
        parsed.append((m,render_slot(data,i)))
    out=scene
    for m,js in reversed(parsed):out=out[:m.start()]+js+out[m.end():]
    if 'AUTOSHORTS_SLOT_C6B' in out:
        raise ValueError('Marcador C6B nao consumido; cena ambigua')
    return out,{'status':'C6B_SLOT_COMPILADO_REQUER_REVISAO_VISUAL',
                'slots':len(parsed),'adaptadores':['catraca-lingueta-v1'],
                'scene_sha_before':sha(scene),'scene_sha_after':sha(out),
                'revisao_visual_pendente':True}


def build_plan(machine,registry):
    return resolve(['catraca','lingueta','estrutura de icamento','tambor','corda','manivela'],registry,machine)


def atomic_write(p,data):
    p=Path(p)
    fd,name=tempfile.mkstemp(prefix=p.name+'.tmp-',dir=str(p.parent))
    try:
        with os.fdopen(fd,'wb') as f:
            f.write(data);f.flush();os.fsync(f.fileno())
        os.replace(name,p)
    finally:
        if os.path.exists(name):os.unlink(name)


def main(argv=None):
    ap=argparse.ArgumentParser(description='Ponte C6B de composicao local')
    ap.add_argument('--episodio',type=Path,required=True)
    ap.add_argument('--machine',type=Path,required=True)
    ap.add_argument('--registry',type=Path,default=Path.home()/'.config/autoshorts/visual-assets.json')
    ap.add_argument('--report',type=Path,required=True)
    ap.add_argument('--aplicar',action='store_true',help='Aplica apenas aos slots com API/registro verificados')
    args=ap.parse_args(argv)
    scene=args.episodio/'cena.js'
    if not scene.is_file() or scene.is_symlink():raise RuntimeError('Cena invalida ou symlink')
    args.report.mkdir(parents=True,exist_ok=True)
    plan=build_plan(args.machine,args.registry)
    adapted={p['adapter_id'] for p in plan['reused_components']}
    src=scene.read_text(encoding='utf-8')
    content,rec=compile_scene(src,adapted)
    rec['plano_c6a']=plan
    rec['aplicado']=False
    # Nunca tocar em cena sem marcadores; nao criar metadados no episodio nesse caso.
    if args.aplicar and rec['slots']:
        backup=args.episodio/'testes'/'c6b_pre_compilacao'
        backup.mkdir(parents=True,exist_ok=True)
        old=backup/(sha(src)+'.js')
        if not old.exists():old.write_text(src,encoding='utf-8')
        elif old.read_text(encoding='utf-8')!=src:raise RuntimeError('Backup C6B divergente')
        # Checagem otimista contra alteracao concorrente da cena.
        if sha(scene)!=sha(src):raise RuntimeError('Cena mudou durante compilacao C6B')
        atomic_write(scene,content.encode('utf-8'))
        rec['aplicado']=True
        rec['backup']=str(old)
    else:
        if rec['slots']:
            (args.report/'CENA_C6B_PREVIA.js').write_text(content,encoding='utf-8')
    (args.report/'PLANO_C6B.json').write_text(json.dumps(rec,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('C6B:',rec['status'],'slots=',rec['slots'],'aplicado=',rec['aplicado'])
    return 0

if __name__=='__main__':raise SystemExit(main())

"""Compositor AutoShorts C6A — APIs de componentes verificadas.

Nao gera geometrias proceduralmente; nao escreve em cenas; nao autoriza
componentes por coincidencia de palavras; nao concede revisao visual.
Um adaptador so e elegivel quando registro, runtime e SHA batem.
"""
from __future__ import annotations
import hashlib
import json
import re
from pathlib import Path

SCHEMA='autoshorts.component-composition.v1'
ADAPTERS={
  'catraca-lingueta-v1': {
    'assignment_id':'COMP-MEC-CATRACA-LINGUETA-V1',
    'namespace':'K.MPCatracaLinguetaV1',
    'sha256':'98125f3aa07745cea5a03408faf9ff71969a6345afdd7c61450b977f6d4ddc94',
    'roles':('catraca','lingueta'),
    'quality_state':'BETA_C4C_CINEMATICO',
    'factory':'K.MPCatracaLinguetaV1.criar',
    'assembly_parts':{'catraca':'roda','lingueta':'suporte'},
    'evidence':'C4C Node/Chromium + C5B 25s Chromium real; contato fisico nao certificado',
  },
}

def hash_file(path):
    h=hashlib.sha256()
    with Path(path).open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
    return h.hexdigest()

def verify_adapter(spec, registry, machine):
    reg=Path(registry)
    if not reg.is_file() or reg.is_symlink():
        raise RuntimeError('Registro de assets ausente ou link simbolico')
    data=json.loads(reg.read_text(encoding='utf-8'))
    if data.get('schema_version')!=1 or not isinstance(data.get('records'),list):
        raise RuntimeError('Schema de registro inesperado')
    rows=[row for row in data['records'] if row.get('assignment_id')==spec['assignment_id']]
    if len(rows)!=1 or rows[0].get('namespace')!=spec['namespace']:
        raise RuntimeError('Componente nao tem registro unico e compativel')
    row=rows[0]
    if row.get('status')!='RUNTIME_PASS' or row.get('runtime_installed') is not True:
        raise RuntimeError('Componente nao aprovado pelo runtime')
    base=(Path(machine)/'canal/pecas').resolve(strict=True)
    candidates=[]
    for rf in row.get('runtime_files',[]):
        if rf.get('sha256')!=spec['sha256']:continue
        p=Path(rf.get('path') or '')
        if p.is_symlink() or not p.is_file():continue
        if p.resolve().parent!=base:continue
        if hash_file(p)==spec['sha256']:candidates.append(str(p))
    if len(candidates)!=1:
        raise RuntimeError('Arquivo real da API difere do registro/hash esperado')
    return {'assignment_id':spec['assignment_id'],'namespace':spec['namespace'],
            'runtime_path':candidates[0],'runtime_sha256':spec['sha256'],
            'quality_state':row.get('quality_state'),'record_status':row['status']}

def resolve(parts, registry, machine):
    if not isinstance(parts,(list,tuple)) or not parts:
        raise ValueError('Informe as partes do episodio')
    if len(parts)>50 or any(not isinstance(x,str) or not x.strip() for x in parts):
        raise ValueError('Lista de partes invalida')
    requested=[re.sub(r'\s+',' ',x.strip().casefold()) for x in parts]
    # C6A somente confirma API para nomes exatos, nao para termos analogos.
    groups=[]; mapped=set()
    for aid,spec in ADAPTERS.items():
        matches=[p for p in requested if p in spec['roles']]
        if not matches:continue
        verified=verify_adapter(spec,registry,machine)
        mapped.update(matches)
        groups.append({'adapter_id':aid,'roles':matches,'contract':verified,
                       'factory':spec['factory'],'assembly_parts':{p:spec['assembly_parts'][p] for p in matches},
                       'requires_scene_layout_review':True,
                       'not_a_physics_solver':True,
                       'visual_evidence':spec['evidence']})
    unresolved=[{'part':original,'reason':'SEM_ADAPTADOR_API_COMPROVADO',
                 'fallback_automatico':False} for original,normal in zip(parts,requested)
                if normal not in mapped]
    return {'schema':SCHEMA,'status':'COMPONENTES_CONFIRMADOS_COM_PENDENCIAS' if unresolved else 'COMPONENTES_CONFIRMADOS_LAYOUT_PENDENTE',
            'requested_parts':list(parts),'reused_components':groups,'unresolved_parts':unresolved,
            'registry_path':str(registry),'registry_sha256':hash_file(registry),
            'policies':['nao instanciar sem API testada','nao forcar geometria procedural',
                        'nao sobrepor grupos de montagem','exigir validacao visual da cena']}

def snippet_catraca():
    """Factory browser JS: roda e suporte sao irmaos, nunca raiz + descendente."""
    return r"""/* AutoShorts C6A: factory de catraca/lingueta, requer namespace instalado.
 * INSERIR NA CENA SOMENTE depois de aprovar layout/pontos de montagem.
 * Sintaxe validada em Node; nao e instalacao automatica em episodio.
 */
function AutoShortsComporCatracaLingueta(K, parent, options={}) {
  if (!K || !K.MPCatracaLinguetaV1 || typeof K.MPCatracaLinguetaV1.criar !== 'function')
    throw new Error('C6A: componente K.MPCatracaLinguetaV1 nao carregado');
  if (!parent || typeof parent.add !== 'function')
    throw new Error('C6A: parent deve ser THREE.Object3D');
  const params={
    parent,
    raio:options.raio===undefined?.367:options.raio,
    dentes:options.dentes===undefined?12:options.dentes,
    espessura:options.espessura===undefined?.085:options.espessura,
    sentidoPermitido:options.sentidoPermitido===undefined?-1:options.sentidoPermitido,
    posicao:options.posicao===undefined?[0,0,0]:options.posicao
  };
  const c=K.MPCatracaLinguetaV1.criar(params);
  if(!c.g || !c.roda || !c.suporte || !c.lingueta ||
     c.roda===c.suporte || c.roda.parent!==c.g || c.suporte.parent!==c.g)
    throw new Error('C6A: hierarquia do componente incompativel com montagem');
  return {
    raiz:c.g,
    componentesMontagem:{roda:c.roda,lingueta:c.suporte},
    atuadorLingueta:c.lingueta,
    controlar:c.atualizar.bind(c),
    reiniciar:c.reiniciar.bind(c),
    estado:c.estado.bind(c),
    descartar:c.dispose.bind(c),
    namespace:'K.MPCatracaLinguetaV1',
  };
}
"""

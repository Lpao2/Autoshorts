"""Contrato declarativo C7B: storyboard CAUSAL validado, nao executavel.

Nao gera cenas ou JavaScript. Nao certifica movimento, cinematografia,
coerencia cientifica, montagem fisica, narração, renderizacao ou publicacao.
A receita guincho-c5b-v1 e o unico mecanismo permitido nesta versao.
"""
from __future__ import annotations

import argparse
import copy
import json
import math
from pathlib import Path
import sys

SCHEMA = 'autoshorts.storyboard.v1'
RECIPE = 'guincho-c5b-v1'
COMPONENT = 'catraca-lingueta-v1'
SCIENTIFIC_SCOPE = 'cinematica_sem_simulacao_de_forcas_ou_contato'
BEATS = (
    ('gancho', 'foco_mecanismo'),
    ('avanco', 'giro_permitido'),
    ('sem_trava', 'retorno_sem_lingueta'),
    ('engate', 'instalar_lingueta'),
    ('contraste', 'tentar_retorno_bloqueado'),
    ('desfecho', 'explicar_resultado'),
)
CAMERAS = {'geral', 'mecanismo', 'detalhe_roda', 'personagem'}


def _text(value, field, min_len=4, max_len=320):
    if not isinstance(value, str) or not min_len <= len(value.strip()) <= max_len:
        raise ValueError(f'C7B: {field} deve ter de {min_len} a {max_len} caracteres')
    if '\x00' in value:
        raise ValueError(f'C7B: caractere NUL proibido em {field}')
    return value.strip()


def example():
    return {
      'schema': SCHEMA,
      'recipe_id': RECIPE,
      'component_id': COMPONENT,
      'scientific_scope': SCIENTIFIC_SCOPE,
      'central_question': 'Por que uma catraca permite girar num sentido, mas trava no outro?',
      'visual_promise': 'Mostrar a mesma roda antes e depois de engatar a lingueta.',
      'limitations': ['A demonstração é cinemática: não calcula atrito, resistência dos dentes ou forças na carga.'],
      'beats': [
        {'id':'gancho','action':'foco_mecanismo','duration_estimate_sec':7,
         'narration':'Como uma roda consegue avançar, mas não voltar sozinha?',
         'visible_evidence':'Roda e lingueta identificadas, sem afirmar que já travaram.', 'camera':'detalhe_roda'},
        {'id':'avanco','action':'giro_permitido','duration_estimate_sec':8,
         'narration':'Ao girar no sentido permitido, a roda consegue avançar.',
         'visible_evidence':'Roda gira no sentido permitido; mostrar sua orientação.', 'camera':'detalhe_roda'},
        {'id':'sem_trava','action':'retorno_sem_lingueta','duration_estimate_sec':9,
         'narration':'Sem a lingueta engatada, nada nesta catraca impede o retorno.',
         'visible_evidence':'Roda tenta voltar sem o apoio da lingueta.', 'camera':'mecanismo'},
        {'id':'engate','action':'instalar_lingueta','duration_estimate_sec':9,
         'narration':'Agora instalamos uma lingueta que encosta nos dentes da roda.',
         'visible_evidence':'Lingueta aparece separada da roda e assume posição de engate.', 'camera':'detalhe_roda'},
        {'id':'contraste','action':'tentar_retorno_bloqueado','duration_estimate_sec':10,
         'narration':'Na tentativa de voltar, a lingueta bloqueia o movimento na representação.',
         'visible_evidence':'Roda permanece na posição durante tentativa de reversão com trava.', 'camera':'detalhe_roda'},
        {'id':'desfecho','action':'explicar_resultado','duration_estimate_sec':8,
         'narration':'A diferença é a lingueta: ela permite o avanço, mas impede o retorno da roda.',
         'visible_evidence':'Comparação clara da roda sem lingueta e com lingueta, sem atribuir valores de força.', 'camera':'geral'},
      ],
    }


def validate(obj):
    if not isinstance(obj, dict):
        raise ValueError('C7B: storyboard deve ser objeto JSON')
    expected={'schema','recipe_id','component_id','scientific_scope','central_question','visual_promise','limitations','beats'}
    if set(obj)!=expected:
        raise ValueError('C7B: campos obrigatorios ausentes ou nao reconhecidos')
    for k,v in (('schema',SCHEMA),('recipe_id',RECIPE),('component_id',COMPONENT),('scientific_scope',SCIENTIFIC_SCOPE)):
        if obj[k]!=v: raise ValueError('C7B: '+k+' nao homologado')
    _text(obj['central_question'],'central_question',12,160)
    _text(obj['visual_promise'],'visual_promise',12,250)
    limits=obj['limitations']
    if not isinstance(limits, list) or not 1<=len(limits)<=6:
        raise ValueError('C7B: declarar limitacoes cientificas')
    for i,v in enumerate(limits):_text(v,f'limitations[{i}]',16,400)
    beats=obj['beats']
    if not isinstance(beats,list) or len(beats)!=len(BEATS):
        raise ValueError('C7B: receita requer seis beats em ordem causal')
    elapsed=0.0;times=[]
    for i, (beat, (bid,action)) in enumerate(zip(beats,BEATS)):
        if not isinstance(beat,dict) or set(beat)!={'id','action','duration_estimate_sec','narration','visible_evidence','camera'}:
            raise ValueError('C7B: campos invalidos no beat '+str(i))
        if beat['id']!=bid or beat['action']!=action:
            raise ValueError('C7B: beat fora da receita causal '+str(i))
        if beat['camera'] not in CAMERAS:raise ValueError('C7B: camera nao homologada')
        _text(beat['narration'],f'beats[{i}].narration',12,330)
        _text(beat['visible_evidence'],f'beats[{i}].visible_evidence',12,330)
        d=beat['duration_estimate_sec']
        if isinstance(d,bool) or not isinstance(d,(int,float)) or not math.isfinite(d) or not 3<=d<=25:
            raise ValueError('C7B: duracao estimada invalida')
        times.append({'beat':bid,'action':action,'inicio_estimado':round(elapsed,3),
                      'fim_estimado':round(elapsed+float(d),3),'camera':beat['camera']})
        elapsed+=float(d)
    if not 35<=elapsed<=115:
        raise ValueError('C7B: duracao total fora do intervalo do laboratorio')
    return {'schema':SCHEMA,'status':'STORYBOARD_VALIDADO_SEM_EXECUCAO_VISUAL',
            'recipe_id':RECIPE,'component_id':COMPONENT,'beats':len(beats),
            'duracao_estimada_s':round(elapsed,3),'timeline_estimativa':times,
            'revisao_editorial_pendente':True,'revisao_cientifica_pendente':True,
            'revisao_visual_pendente':True,'nenhum_javascript_gerado':True,
            'nao_autoriza_tts_render_publicacao':True}


def self_test():
    valid=example()
    assert validate(valid)['beats']==6
    checks=0
    for key,mut in [
      ('missing_beat',lambda x:x['beats'].pop()),
      ('unknown_action',lambda x:x['beats'][2].update(action='auto_exec_js')),
      ('unapproved_component',lambda x:x.update(component_id='tambor-nao-homologado')),
      ('invalid_order',lambda x:x['beats'].reverse()),
      ('unproven_camera',lambda x:x['beats'][0].update(camera='codigo_externo')),
      ('scientific_scope',lambda x:x.update(scientific_scope='simulacao_fisica_certificada')),
      ('negative_duration',lambda x:x['beats'][0].update(duration_estimate_sec=-1)),
      ('empty_evidence',lambda x:x['beats'][0].update(visible_evidence='')),
      ('extra_field',lambda x:x.update(scene_js='alert(1)')),
      ('unknown_recipe',lambda x:x.update(recipe_id='novo_mecanismo')),
    ]:
        obj=copy.deepcopy(valid);mut(obj)
        try:validate(obj)
        except (ValueError, TypeError): checks+=1
        else:raise AssertionError('Teste negativo aceitou: '+key)
    return {'positivos':1,'negativos':checks,'status':'TESTES_C7B_OK'}


def main(argv=None):
    p=argparse.ArgumentParser(description='Validador declarativo AutoShorts C7B')
    p.add_argument('--input',type=Path)
    p.add_argument('--output',type=Path)
    p.add_argument('--self-test',action='store_true')
    args=p.parse_args(argv)
    if args.self_test:
        print(json.dumps(self_test(),ensure_ascii=False));return 0
    if not args.input: p.error('--input e obrigatorio sem --self-test')
    if not args.input.is_file() or args.input.is_symlink() or args.input.stat().st_size>32_768:
        raise ValueError('C7B: JSON de entrada invalido')
    result=validate(json.loads(args.input.read_text(encoding='utf-8')))
    data=json.dumps(result,ensure_ascii=False,indent=2)+'\n'
    if args.output:
        if args.output.is_symlink():raise ValueError('C7B: saida e symlink')
        args.output.write_text(data,encoding='utf-8')
    else:print(data)
    return 0

if __name__=='__main__':sys.exit(main())

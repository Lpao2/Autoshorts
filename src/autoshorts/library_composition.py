"""Small executable composition contract; one decision is frozen for every shot."""
import json
from pathlib import Path
from autoshorts.library_archive import write_json

CONTRACT = {
    'profile':['interior','industrial','natural','coastal','residential'],
    'vegetation':['none','arvore_frondosa','pinheiro','acacia'],
    'buildings':['none','library_neighborhood'], 'sky':['none','day'],
    'reason':'Explain why this place suits the channel and the object in use.',
    'rules':'Interior requires vegetation=none, buildings=none, sky=none. A water surface alone is not a room. Add scenery for meaning, never merely to fill space.',
    'profile_meaning':{'interior':'Any enclosed room, including a residential kitchen',
                       'residential':'Outdoor neighborhood only'},
    'tree_art_direction':'For general educational landscapes prefer arvore_frondosa, with rounded foliage matching the Cozy characters. Use acacia only when savanna context requires it; never add flattened decorative trees automatically.',
    'available_sources':{'vegetation':'MPVegetacaoV1 / MPSavanaV1',
                         'buildings':'MPCidadeV1', 'sky':'MPAtmosferaV1 / MPCoberturaVisualV1'},
}


def resolve(scene, choice=None):
    from autoshorts.library_cast_v1 import setting
    kind=setting(scene['name'])
    if choice is None:
        profile='interior' if kind=='interior' else 'natural' if any(w in scene['name'] for w in ['floresta','savana','montanhas']) else 'industrial'
        choice={'profile':profile,'vegetation':'none','buildings':'none',
                'sky':'none' if profile=='interior' else 'day',
                'reason':'Compatibility policy for a previously frozen decision.'}
    elif isinstance(choice,dict) and choice.get('version')==1:
        choice={k:choice[k] for k in ['profile','vegetation','buildings','sky','reason']}
    if isinstance(choice,dict) and kind=='interior' and choice.get('profile') in CONTRACT['profile'] and all(choice.get(k)=='none' for k in ['vegetation','buildings','sky']):
        # "Residential kitchen" describes an interior. Preserve the agent's
        # resource choices; normalize this harmless category ambiguity.
        choice=dict(choice,profile='interior')
    if not isinstance(choice,dict) or set(choice)!={'profile','vegetation','buildings','sky','reason'}:
        raise ValueError('Invalid composition contract')
    for k in ['profile','vegetation','buildings','sky']:
        if choice[k] not in CONTRACT[k]:raise ValueError('Unlisted composition resource: '+k)
    if not isinstance(choice['reason'],str) or not choice['reason'].strip():raise ValueError('Missing composition rationale')
    if kind=='interior' and choice['profile']!='interior':raise ValueError('Interior scenery requires interior composition')
    if choice['profile']=='interior' and any(choice[k]!='none' for k in ['vegetation','buildings','sky']):
        raise ValueError('Outdoor filler forbidden inside selected room')
    return dict(choice)


def save(out, scene, decision):
    row=resolve(scene,decision.get('composition'))
    row.update(version=1,scene_id=scene['id'],actor_id=decision['actor_id'],
               continuity='same scene, actor, resource placement, camera language and lighting across shots')
    p=Path(out)/'composition-plan-v1.json'
    if p.exists() and json.loads(p.read_text())!=row:raise ValueError('Frozen composition changed')
    write_json(p,row)
    return row


def upgrade_existing(out, descriptor):
    """One free composition decision for a legacy cast that already has a script."""
    from autoshorts.library_cast_v1 import selected, environments, context, setting
    from autoshorts.library_production import agent_checkpoint, normalize
    from autoshorts.library_operations import FREE_MODEL
    out=Path(out);row=selected(out,descriptor)
    scene=dict(environments()[row['scene']['id']],setting=setting(row['scene']['name']))
    response=agent_checkpoint(out,'composition-director',[
        {'role':'system','content':'Você é o responsável pela composição visual. Preserve o cenário e o personagem selecionados. Escolha somente os campos de composition_contract: profile, vegetation, buildings, sky, reason. Um interior deve continuar interior, sem encher o fundo com árvores ou casas. O mesmo plano será usado em todas as cenas. Retorne somente esse JSON, sem código.'},
        {'role':'user','content':json.dumps({'channel':descriptor['slug'],'scene':scene,'actor':row['actor']['name'],
            'contract':CONTRACT,'history':context(out,descriptor['slug'])['recent_cast']},ensure_ascii=False)},
    ],FREE_MODEL)
    choice,_=normalize(response['content'])
    composition=save(out,scene,{'composition':choice,'actor_id':row['actor']['id']})
    backup=out/'asset-cast-before-composition-v1.json'
    if not backup.exists():write_json(backup,row)
    row.update(scene=scene,composition=composition)
    write_json(out/'asset-cast-v1.json',row)
    return row

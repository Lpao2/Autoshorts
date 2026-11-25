"""Director-selected, source-pinned cast and contextual scenery for preview production."""
import hashlib
import json
import re
from pathlib import Path

from autoshorts.library_archive import write_json
from autoshorts import library_scenes_v1 as scenes

REPO = Path(__file__).resolve().parents[2]
MACHINE = Path.home() / 'Desktop/maquina-preguica-3d'
ARCHIVE = Path.home() / 'Desktop/assets/AutoShorts-Biblioteca-Expandida-v1'
MARKER = 'asset-cast-v1.json'
ENVIRONMENTS = (
    'mp-oficina-automotiva-v1.js', 'mp-oficina-mecanica-v2.js',
    'mp-oficina-eletronica-v1.js', 'mp-laboratorio-pesquisa-v1.js',
    'mp-laboratorio-fisica-optica-v1.js', 'mp-laboratorio-quimica-v1.js',
    'mp-laboratorio-robotica-v1.js', 'mp-cozinha-v1.js',
    'mp-sala-aula-v1.js', 'mp-quarto-sala-v1.js', 'mp-ambiente-observatorio-v1.js',
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def file_ref(path):
    path = Path(path)
    return {'path': str(path.resolve()), 'sha256': sha(path.read_bytes())}


def actors():
    inventory = json.loads((REPO / 'docs/visual-library/personagens-cozy-v1/inventario-personagens.json').read_text())
    files = {ns: p for p in (MACHINE / 'canal/pecas').glob('mp-cozy-*.js')
             for ns in re.findall(r'K\.(MPCozy\w+)\s*=', p.read_text())}
    return {ns: {'id': ns, 'name': item['package_name'], 'source': file_ref(files[ns])}
            for item in inventory['items'] if item['type'] == 'humano'
            for ns in [item['namespace'].replace('K.MP', 'MPCozy')] if ns in files}


def environments():
    result = {}
    # Existing isolated scene catalog, including entries awaiting human visual QA.
    for row in scenes.available(include_review=True):
        if row['kind'] != 'ambiente':
            continue
        sources = scenes.checked_sources(row['id'])
        refs = [file_ref(scenes.ROOT / ('sources' if i == len(sources)-1 else 'dependencies') / (h+'.js'))
                for i, (_, _, h) in enumerate(sources)]
        result[row['id']] = {'id': row['id'], 'name': row['name'], 'factory': row['factory'],
                             'sources': refs, 'dependencies': [ns for ns, _, _ in sources[:-1]],
                             'visual_status': row['editorial_status']}
    # Bring workshop/laboratory/classroom modules from the actual archive into the
    # same execution path, rather than leaving them in a read-only inventory.
    entries = json.loads((ARCHIVE / 'catalog.json').read_text())['entries']
    modules = {}
    by_name = {}
    for entry in entries:
        p = ARCHIVE / entry['path']
        data = p.read_bytes()
        if sha(data) != entry['sha256']:
            raise ValueError('Archive module changed: '+entry['name'])
        text = data.decode('utf8')
        names = re.findall(r'K\.(MP\w+)\s*=\s*(?:Object\.freeze|\{)', text)
        if not names:
            continue
        ns = names[-1]
        modules.setdefault(ns, (p, text))
        by_name[entry['name']] = ns
    # Some base modules (notably walls) were unpacked only as dependencies by
    # the laboratory, and are absent from its 408 top-level module records.
    for row in scenes.catalog()['scenes'].values():
        sources = scenes.checked_sources(row['id'])
        for i, (ns, data, h) in enumerate(sources):
            folder = 'sources' if i == len(sources)-1 else 'dependencies'
            modules.setdefault(ns, (scenes.ROOT/folder/(h+'.js'), data.decode('utf8')))
    def dependencies(ns, visiting=None):
        visiting = set() if visiting is None else visiting
        if ns in visiting:
            raise ValueError('Scene dependency cycle: '+ns)
        visiting = visiting | {ns}
        p, text = modules[ns]
        chain = []
        required=re.findall(r'K\.(MP\w+)',text)+re.findall(r'(?:dep|dependency|dependencia)\([\'\"](MP\w+)[\'\"]',text)
        for dep in dict.fromkeys(required):
            if dep != ns and dep in modules:
                chain.extend(dependencies(dep, visiting))
        return list(dict.fromkeys(chain+[ns]))
    for name in ENVIRONMENTS:
        if name not in by_name:
            continue
        ns = by_name[name]
        chain = dependencies(ns)
        refs = [file_ref(modules[dep][0]) for dep in chain]
        key = name+'@'+refs[-1]['sha256']
        result[key] = {'id': key, 'name': name, 'factory': ns, 'sources': refs,
                       'dependencies': chain[:-1], 'visual_status': 'PREVIEW_CANDIDATE'}
    return result


def setting(name):
    if any(w in name for w in ['oficina','laboratorio','cozinha','quarto','sala','armazem','hangar','observatorio']):
        return 'interior'
    if 'agua-modular' in name:return 'water_surface_only'
    if 'espacial' in name:return 'space'
    if 'subaquatico' in name:return 'underwater'
    return 'outdoor'


def scene_choices(slug=None, topic=''):
    rows=list(environments().values())
    hydraulic_home=slug=='casa-em-corte' or any(w in topic.lower() for w in ['torneira','pia','chuveiro'])
    if hydraulic_home:
        rows=[r for r in rows if any(w in r['name'] for w in ['cozinha','quarto-sala','oficina-mecanica'])]
    else:
        rows=[r for r in rows if setting(r['name'])!='water_surface_only']
    return rows


def describe_scene(row):
    name=row['name']
    features=[]
    if 'cozinha' in name:features=['pia','bancada','fogão','geladeira','armários','cômodo interior']
    elif 'oficina' in name:features=['bancadas e mobiliário técnico','arquitetura de oficina']
    elif 'laboratorio' in name:features=['bancadas e equipamento cenográfico','arquitetura de laboratório']
    elif 'quarto-sala' in name:features=['cômodo residencial','mobiliário']
    elif 'agua-modular' in name:features=['superfície de água; não fornece cozinha, banheiro ou entorno habitado']
    else:features=[name.removeprefix('mp-').removesuffix('-v1.js').replace('-',' ')]
    return {'scene_id':row['id'],'description':name,'factory':row['factory'],
            'setting':setting(name),'features':features,'status':row['visual_status']}


def context(out, slug=None, topic=''):
    from autoshorts.library_composition import CONTRACT
    history = []
    for p in Path(out).parent.parent.glob('*/*-library-ai/'+MARKER):
        if p.parent == Path(out):
            continue
        row = json.loads(p.read_text())
        history.append({'channel': row['channel'], 'scene_id': row['scene']['id'], 'composition':row.get('composition'),
                        'actor_id': row['actor']['id'], 'mtime': p.stat().st_mtime})
    return {'actors': [{'actor_id': k, 'description': v['name']} for k, v in actors().items()],
            'channel_visual_identity':{'channel':slug,'style':'cozy educational',
                'camera':'preserve shared cinematic cameras','lighting':'preserve native lighting',
                'selection_rule':'Keep the channel recognizable; vary only when the topic calls for it.'},
            'composition_contract':CONTRACT,
            'scenes': [describe_scene(v) for v in scene_choices(slug,topic)],
            'recent_cast': sorted(history, key=lambda x:x['mtime'], reverse=True)[:20],
            'recent_channel_compositions':sorted([r for r in history if r['channel']==slug],key=lambda x:x['mtime'],reverse=True)[:5],
            'composition': 'Static contextual background. No hand contact, walking or interaction with scenery.'}


def freeze(out, descriptor, decision):
    catalog = actors()
    actor = catalog.get(decision['actor_id'])
    # A known namespace-prefix typo is safe only if its exact canonical ID exists.
    if actor is None and decision['actor_id'].startswith('MPClCozy'):
        canonical = 'MPCozy' + decision['actor_id'][len('MPClCozy'):]
        if canonical in catalog:
            write_json(Path(out)/'actor-id-repair.json', {
                'requested': decision['actor_id'], 'resolved': canonical,
                'reason': 'Canonical Cozy namespace prefix; exact admitted actor',
            })
            decision['actor_id'] = canonical
            actor = catalog[canonical]
    if actor is None:
        # Repair one missing/extra character only when the catalog is unambiguous.
        # A response typo must not trigger another model request or invent a rig.
        requested = decision['actor_id']
        matches = [key for key in catalog if abs(len(key)-len(requested)) == 1
                   and any((key[:i]+key[i+1:] == requested) if len(key)>len(requested)
                           else (requested[:i]+requested[i+1:] == key)
                           for i in range(max(len(key),len(requested))))]
        if len(matches) == 1:
            decision['actor_id'] = matches[0]
            actor = catalog[matches[0]]
            write_json(Path(out)/'actor-id-repair.json', {
                'requested': requested, 'resolved': matches[0],
                'reason': 'Unique catalog identifier at one insertion/deletion distance',
            })
    scene = environments().get(decision['scene_id'])
    if actor is None or scene is None:
        raise ValueError('Director selected unlisted scene or actor')
    if scene['id'] not in {s['id'] for s in scene_choices(descriptor['slug'],decision.get('topic',''))}:
        raise ValueError('Scene does not fit the use context')
    from autoshorts.library_composition import save
    composition=save(out,scene,decision)
    scene=dict(scene,setting=setting(scene['name']))
    row = {'version': 1, 'channel': descriptor['slug'],
           'model_id': descriptor.get('expanded_model_id', 'native'),
           'base_actor': descriptor['actor_namespace'].removeprefix('K.'),
           'actor': actor, 'scene': scene, 'reason': decision['reason']}
    row['composition']=composition
    path = Path(out) / MARKER
    if path.exists() and json.loads(path.read_text()) != row:
        raise ValueError('Frozen cast decision changed')
    write_json(path, row)


def selected(ai, descriptor):
    if not ai or not (Path(ai)/MARKER).exists():
        return None
    row = json.loads((Path(ai)/MARKER).read_text())
    if row['channel'] != descriptor['slug'] or row['model_id'] != descriptor.get('expanded_model_id', 'native'):
        raise ValueError('Cast/model identity mismatch')
    for ref in [row['actor']['source']]+row['scene']['sources']:
        if sha(Path(ref['path']).read_bytes()) != ref['sha256']:
            raise ValueError('Selected cast source changed')
    return row


def attach(row, baseline, *, mount_scene=True):
    code = Path(__file__).with_name('assets').joinpath('library-cast-v1.js').read_text()
    if not mount_scene:
        anchor = ' const actor=CENA.atoresNarrativos?.protagonista,objects='
        if code.count(anchor) != 1:
            raise ValueError('Native site cast anchor changed')
        actor_only = code.split(anchor, 1)[0] + (
            " CENA.selectedCast={actor:cfg.actor.id,scene:null,model:cfg.model_id};\n"
            " window.AUTOSHORTS_CAST_SETUP={...CENA.selectedCast,mode:'native-site'};\n"
            " return result;\n};\n})();\n"
        )
        return baseline+'\n;\n'+actor_only.replace('__CAST_CONFIG__',json.dumps(row,ensure_ascii=True))
    sources = '\n;\n'.join(Path(r['path']).read_text() for r in row['scene']['sources'])
    return baseline+'\n;\n'+sources+'\n;\n'+code.replace('__CAST_CONFIG__', json.dumps(row, ensure_ascii=True))


def select_for_existing(plan, descriptor, out):
    """Remount a completed script through the same catalog, without rewriting/TTS."""
    from autoshorts.library_production import agent_checkpoint, normalize
    from autoshorts.library_operations import FREE_MODEL
    payload = {'topic': plan['title'], 'targets': [s['target'] for s in plan['shots']],
               'previous_actor': descriptor['actor_namespace'], 'catalog': context(out,descriptor['slug'],plan['title'])}
    response = agent_checkpoint(out, 'asset-cast-director', [
        {'role': 'system', 'content':
         'Escolha cenário e apresentador para remontar este vídeo educativo, usando somente IDs '
         'do catálogo. Escolha o lugar em que esse objeto é usado: torneira pede cozinha ou '
         'ambiente de instalação, não lago só porque envolve água. Prefira outro apresentador '
         'compatível para testar variedade. O ambiente será fundo estático; não invente '
         'interação. Preserve a identidade visual do canal e escolha recursos com função. '
         'Retorne somente JSON {"scene_id":"ID", "actor_id":"ID", "reason":"justificativa", '
         '"composition":{"profile":"interior", "vegetation":"none", "buildings":"none", '
         '"sky":"none", "reason":"justificativa"}}. Use as opções de composition_contract.'},
        {'role': 'user', 'content': json.dumps(payload, ensure_ascii=False)},
    ], FREE_MODEL)
    choice, _ = normalize(response['content'])
    if not isinstance(choice, dict) or set(choice) not in ({'scene_id', 'actor_id', 'reason'},{'scene_id','actor_id','reason','composition'}):
        raise ValueError('Invalid cast director response')
    decision = dict(choice, topic=plan['title'], model_id=descriptor.get('expanded_model_id', 'native'))
    freeze(out, descriptor, decision)
    write_json(Path(out)/'asset-direction.json', decision)
    return decision

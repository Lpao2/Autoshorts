"""Opt-in world continuity and native mechanism controls, preserving old episodes."""
import json
from pathlib import Path
from autoshorts.library_archive import write_json
from autoshorts.library_models_v1 import load_checked

MARKER = 'didactic-v2.json'
ASSETS = Path(__file__).with_name('assets')
PROFILES = {'MPM02099EscritaV1': {'outer': ['corpo'], 'label': 'escrita'},
            'MPM02100TorneirasV1': {'outer': ['corpo','bica'], 'label': 'torneiras'}}


def prepare(out):
    out=Path(out)
    if (out/MARKER).exists():return True
    if any(out.glob('writer-*.json')) or (out/'plan-reviewed.json').exists():return False
    write_json(out/MARKER, {'version':2,'world':True,'mechanism_controls':True,
                           'world_version':3,'part_motion_version':1})
    return True


def enabled(ai):
    return bool(ai and (Path(ai)/MARKER).is_file())


def world_version(ai):
    if not enabled(ai):
        return 0
    return json.loads((Path(ai)/MARKER).read_text()).get('world_version',1)


def instrument(prefix, value):
    if not value.get('didacticV2') or value['native']['namespace'] not in PROFILES:return prefix
    anchor='atualizar:t=>a.atualizar(t)'
    if prefix.count(anchor)!=1:raise ValueError('Mechanism bridge anchor changed')
    return prefix.replace(anchor, 'atualizar:t=>{const s=window.AutoShortsMechanismV2.sample(t,ns);return a.atualizar(s.time,s.controls)}')


def attach_mechanism(value, baseline):
    ns=value['native']['namespace']
    if not value.get('visualFocusV1'):
        baseline += '\n;\n' + (ASSETS/'library-inspection-v1.js').read_text().replace('__INSPECTION_CONFIG__',json.dumps({'shots':value['shots']},ensure_ascii=True))
    if ns.removeprefix('K.') == 'MPCaixaEletronicoV1':
        baseline += '\n;\n' + (ASSETS/'library-atm-v1.js').read_text().replace('__ATM_CONFIG__',json.dumps({'shots':value['shots']},ensure_ascii=True))
    if ns not in PROFILES:return baseline
    config={'namespace':ns,'shots':value['shots'],'outer':PROFILES[ns]['outer']}
    js=(ASSETS/'library-mechanism-v2.js').read_text()
    return baseline+'\n;\n'+js.replace('__MECHANISM_CONFIG__',json.dumps(config,ensure_ascii=True))


def attach_world(value, cast, baseline, *, background=None):
    name=cast['scene']['name'] if cast else value['native'].get('environment_mode','interior')
    from autoshorts.library_cast_v1 import setting
    from autoshorts.library_composition import resolve
    composition=background if background is not None else resolve({'name':name},cast.get('composition') if cast else None)
    if background and background["place"] == "unchanged":
        return baseline
    if composition['profile']=='interior':
        if background is not None:
            baseline += '\n;\n' + (ASSETS/'library-interior-v1.js').read_text()
            if background.get("exterior"):
                from autoshorts.library_scene_kits_v1 import exterior_assets

                for name, data in exterior_assets():
                    text = data.decode("utf-8")
                    if name == "library-exterior-v2.js":
                        text = text.replace("__EXTERIOR_PROFILE__", json.dumps(background["exterior"]))
                    baseline += "\n;\n" + text
            return baseline
        root=ASSETS/'world-context-v1'
        manifest=json.loads((root/'sources.json').read_text())
        sources=[]
        for r in manifest['sources']:
            p=Path(r['path']) if 'path' in r else root/r['file']
            data=load_checked(p,r['sha256'])
            if 'file' in r:sources.append(data.decode('utf8'))
        return baseline+'\n;\n'+'\n;\n'.join(sources)+'\n;\n'+(ASSETS/'library-interior-v1.js').read_text()+'\n;\n'+(ASSETS/'library-interior-backdrop-v1.js').read_text()
    if background is None and any(w in name for w in ['espacial','subaquatico']):return baseline
    config={k:composition[k] for k in ['profile','vegetation','buildings','sky']}
    config['scene_name']=name
    root=ASSETS/'world-context-v1';manifest=json.loads((root/'sources.json').read_text())
    sources=[]
    for r in manifest['sources']:
        p=Path(r['path']) if 'path' in r else root/r['file']
        data=load_checked(p,r['sha256'])
        if 'file' in r:sources.append(data.decode('utf8'))
    js=(ASSETS/'library-world-v1.js').read_text()
    if background is not None:
        from autoshorts import library_background_v2
        additions, _ = library_background_v2.resources(background["place"])
        sources.extend(additions)
        config["place"] = background["place"]
        version = background.get("version", 2)
        js = library_background_v2.instrument_world(js, version=version)
        population = (ASSETS/'library-background-v2.js').read_text()
        if version >= 3:
            population = library_background_v2.instrument_population(population)
            population += '\n;\n' + (ASSETS/'library-background-v3.js').read_text()
        js += '\n;\n' + population
    return baseline+'\n;\n'+'\n;\n'.join(sources)+'\n;\n'+js.replace('__WORLD_CONFIG__',json.dumps(config,ensure_ascii=True))

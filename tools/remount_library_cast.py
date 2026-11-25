"""Remount an existing library episode using the free director and real scenery."""
import argparse
import json
import shutil
from pathlib import Path
from autoshorts.library_archive import write_json
from autoshorts.library_cast_v1 import select_for_existing
from autoshorts.library_demonstration import MARKER as DEMONSTRATION_MARKER
from autoshorts.library_visual_focus import MARKER as VISUAL_FOCUS_MARKER
from autoshorts.library_cover import MARKER as COVER_MARKER
from autoshorts.library_creative_v1 import MARKER as CREATIVE_MARKER
from autoshorts.library_operations import build_native_episode


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path)
    p.add_argument('source_ai',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('output_ai',type=Path)
    p.add_argument('--didactic-v2',action='store_true')
    p.add_argument('--keep-cast',action='store_true',help='Preserve the selected scene and actor while rebuilding shared visual layers')
    a=p.parse_args()
    build=json.loads((a.source/'testes/library-build.json').read_text())
    # Optional actor/scene add-ons are tied to the old rig and composition.
    # Preserve speech and shots, replacing those add-ons with the shared layers.
    plan={k:v for k,v in build['plan'].items() if k not in {'cozyMotion','cozyMouth','expandedScene'}}
    a.output_ai.mkdir(parents=True,exist_ok=True)
    for name in ['expanded-model-selection-v1.json','native-descriptor.json',DEMONSTRATION_MARKER,VISUAL_FOCUS_MARKER,COVER_MARKER,CREATIVE_MARKER]:
        if (a.source_ai/name).exists():shutil.copy2(a.source_ai/name,a.output_ai/name)
    if a.keep_cast:
        cast=build.get('selected_cast')
        if not cast:raise ValueError('Source episode has no frozen cast')
        write_json(a.output_ai/'asset-cast-v1.json',cast)
        if cast.get('composition'):
            write_json(a.output_ai/'composition-plan-v1.json',cast['composition'])
        else:
            from autoshorts.library_composition import upgrade_existing
            upgrade_existing(a.output_ai,build['native'])
    else:
        select_for_existing(plan,build['native'],a.output_ai)
    write_json(a.output_ai/'plan-reviewed.json',plan)
    write_json(a.output_ai/'presentation-v1.json',{'version':1})
    if a.didactic_v2:write_json(a.output_ai/'didactic-v2.json',{'version':2,'world':True,'mechanism_controls':True})
    build_native_episode(plan,build['native']['slug'],a.output,ai=a.output_ai)
    for name in ['narracao.wav','narracao-relatorio.json','timeline.json','testes/qa-alinhamento.json','testes/qa-narracao.json']:
        if (a.source/name).exists():
            (a.output/name).parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(a.source/name,a.output/name)
    shutil.copytree(a.source/'narracao',a.output/'narracao',dirs_exist_ok=True)
    script=json.loads((a.output/'roteiro.json').read_text())
    script['voz']=json.loads((a.source/'roteiro.json').read_text())['voz']
    write_json(a.output/'roteiro.json',script)
    print(json.dumps({'episode':str(a.output),'selection':json.loads((a.output_ai/'asset-cast-v1.json').read_text())['scene']['name']},ensure_ascii=False))


if __name__=='__main__':
    main()

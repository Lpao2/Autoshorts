import json
import subprocess
from pathlib import Path

from autoshorts.library_didactic_v2 import instrument


def test_old_compilation_and_unsupported_models_keep_original_updates():
    prefix='atualizar:t=>a.atualizar(t)'
    assert instrument(prefix,{'native':{'namespace':'MPM02099EscritaV1'}})==prefix
    assert instrument(prefix,{'didacticV2':True,'native':{'namespace':'Other'}})==prefix
    assert 'AutoShortsMechanismV2.sample' in instrument(prefix,{'didacticV2':True,'native':{'namespace':'MPM02099EscritaV1'}})


def test_inspection_pauses_motion_and_is_independent_of_frame_order():
    source=Path('src/autoshorts/assets/library-mechanism-v2.js').read_text()
    config={'namespace':'test','outer':['corpo'],'shots':[
        {'id':'whole','camera':'conjunto','target':'corpo'},
        {'id':'detail','camera':'detalhe','target':'mola'}]}
    source=source.replace('__MECHANISM_CONFIG__',json.dumps(config))
    script="global.window=global;global.CENA={montar(){}};"+source+'''
    CENA.montar({total:20,frases:[{inicio:0},{inicio:10}]});
    const a=AutoShortsMechanismV2.sample(15,'test');
    AutoShortsMechanismV2.sample(1,'test');
    const b=AutoShortsMechanismV2.sample(19,'test');
    const c=AutoShortsMechanismV2.sample(15,'test');
    if(a.time!==b.time||JSON.stringify(a)!==JSON.stringify(c))throw Error('Timing drift');
    if(a.controls.destaque!=='mola'||a.controls.transparencia<=0)throw Error('Native controls absent');
    '''
    subprocess.run(['node','-e',script],check=True,capture_output=True,text=True)

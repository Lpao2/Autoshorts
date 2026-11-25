"""C12D candidate: recipe worker using existing heartbeat, locks and QA gates."""
import argparse, json, math, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
from autoshorts import recipe_compiler as c
from autoshorts.recipe_handoff import validate_recipe_job, metadata, digest as recipe_digest
from autoshorts.production_contract import digest, validate_job


def music(template, machine):
    # Use only an explicitly registered existing template; never accept a path from a job.
    r=json.loads((template/'roteiro.json').read_text())
    t=r.get('trilha')
    if not isinstance(t,dict) or set(t)-{'arquivo','ganho'}:raise ValueError('Trilha do template não configurada')
    name=t.get('arquivo');gain=t.get('ganho',.25)
    if not isinstance(name,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,100}',name) or isinstance(gain,bool) or not isinstance(gain,(int,float)) or not math.isfinite(gain) or not 0<gain<=.35:raise ValueError('Trilha ou ganho inválido')
    root=machine/'motor/sons'
    files=sorted(p for p in root.iterdir() if p.is_file() and not p.is_symlink() and re.sub(r'-\d+$','',p.stem)==name and p.suffix.lower() in {'.wav','.mp3','.ogg','.flac','.m4a'})
    if not files:raise ValueError('Não há arquivo local correspondente à trilha')
    # No external download; review rights separately before publication.
    return {'arquivo':name,'ganho':gain}, files


def prepare(spec,work,template,machine,voice=None):
    x=validate_recipe_job(spec)
    if machine.resolve()!=c.MACHINE.resolve():raise ValueError('Motor fora do PC principal esperado')
    c.require(c.MOTOR,c.RENDER_SHA);c.require(c.PRE,c.PRELOAD_SHA)
    if work.exists():
        if work.is_symlink() or (work/'worker-spec.sha256').read_text()!=digest(spec):raise ValueError('Diretório de outro job')
        return
    recipe,script,story=c.prepare(x['receita']);trilha,files=music(template,machine)
    with tempfile.TemporaryDirectory(prefix='.recipe-',dir=work.parent) as td:
        d=Path(td)/'stage';d.mkdir();(d/'testes').mkdir()
        script['voz']=voice if voice is not None else c.native_voice(c.REPO/'.venv/bin/python',d)
        script['trilha']=trilha
        c.save(d/'metadata.json',metadata(x));c.save(d/'recipe-input.json',x);c.save(d/'storyboard.json',story);c.save(d/'roteiro.json',script)
        c.save(d/'music-assets.json',{'trilha':trilha,'files':[{'name':p.name,'sha256':c.sha(p)} for p in files]})
        (d/'pulley_kit.js').write_bytes(c.kit_bytes());(d/'synth.cjs').write_text(c.SYNTH_GUARD);(d/'cache.cjs').write_text(c.CACHE_GUARD)
        c.geometry(d,recipe,d/'GEOMETRIA.log')
        # Syntax-check compiled scene before any TTS; retime after actual narration.
        source,_,_=c.compile_scene(c.kit_bytes().decode(),recipe,story,script)
        (d/'cena.js').write_text(source)
        for path in (d/'cena.js',d/'synth.cjs',d/'cache.cjs'):subprocess.run(['node','--check',str(path)],check=True,timeout=30)
        (d/'worker-spec.sha256').write_text(digest(spec));d.rename(work)


def check_input(spec,work):
    if (work/'worker-spec.sha256').read_text()!=digest(spec) or c.load(work/'recipe-input.json')!=validate_recipe_job(spec):raise ValueError('Entrada imutável divergente')
    c.require(c.MOTOR,c.RENDER_SHA);c.require(c.PRE,c.PRELOAD_SHA)
    script=c.load(work/'roteiro.json');e=c.load(work/'music-assets.json')
    if script.get('trilha')!=e['trilha']:raise ValueError('Trilha mudou')
    actual=sorted(p for p in (c.MACHINE/'motor/sons').iterdir() if p.is_file() and not p.is_symlink() and re.sub(r'-\d+$','',p.stem)==e['trilha']['arquivo'] and p.suffix.lower() in {'.wav','.mp3','.ogg','.flac','.m4a'})
    if [{'name':p.name,'sha256':c.sha(p)} for p in actual]!=e['files']:raise ValueError('Arquivos de música mudaram')


def node_stage(mode,spec,work):
    check_input(spec,work)
    if mode=='render' and (os.path.lexists(work/'visual-live-start.json') or os.environ.get('AUTOSHORTS_VISUAL_REVIEW_MODE')=='live'):
        from autoshorts import visual_live_worker as live
        live.need(os.environ.get('AUTOSHORTS_VISUAL_REVIEW_MODE')=='live','Cannot bypass live review')
        live.finish_marker(work,spec['job_id'])
    env=os.environ.copy();env['AUTOSHORTS_PYTHON']=str(c.REPO/'.venv/bin/python');env['PYTHONPATH']=str(c.REPO/'src')+os.pathsep+env.get('PYTHONPATH','')
    if mode=='narration':
        c.start_service(work);guard=['--require',str(work/'synth.cjs'),'--require',str(c.PRE)];args=['--so-narracao','--sem-painel']
    else:
        guard=['--require',str(c.PRE),'--require',str(work/'cache.cjs')];args=['--sem-painel','--guardar-audio']
        if mode=='review':args.insert(0,'--revisar')
    story=c.load(work/'storyboard.json')
    before=c.voice_state(work,story['beats']) if mode!='narration' else None
    log=work/(mode+'.log');c.run(['node',*guard,c.MOTOR,work,*args],log,c.MACHINE,env,timeout=7200)
    if before:
        c.check_cache(log);c.verify_voice(work,story['beats'],before)
        q=c.check_qa((work/'testes/revisao.txt').read_text())
        if q['bloqueios'] or q['resultado']!='APROVADO':raise ValueError('QA visual bloqueou')


def retime(spec,work):
    check_input(spec,work);x=validate_recipe_job(spec);recipe,_,story=c.prepare(x['receita']);script=c.load(work/'roteiro.json');tl,timing,_=c.voice_state(work,story['beats']);rr,_,_=c.make_scene(work,recipe,story,script,timing,tl);c.geometry(work,rr,work/'GEOMETRIA_RETIMADA.log');subprocess.run(['node','--check',str(work/'cena.js')],check=True,timeout=30)


def configure_recipe_node():
    # C12H: SSH/systemd do not load NVM's interactive shell scripts.
    node = Path.home()/'.nvm/versions/node/v24.22.2/bin/node'
    if not node.is_file() or not os.access(node, os.X_OK):
        raise FileNotFoundError('AutoShorts: configured NVM Node executable unavailable')
    os.environ['PATH'] = str(node.parent) + os.pathsep + os.environ.get('PATH', os.defpath)
    if not shutil.which('node') or Path(shutil.which('node')).resolve() != node.resolve():
        raise RuntimeError('AutoShorts: Node PATH mismatch')
    return str(node)


def visual_contract_offline(spec,work):
    # C15B: offline-only commissioning. No provider, no paid call, no scene edits.
    from autoshorts import visual_review_3d as visual
    check_input(spec,work)
    x=validate_recipe_job(spec)
    q=c.check_qa((work/'testes/revisao.txt').read_text())
    if q['bloqueios'] or q['resultado']!='APROVADO':raise ValueError('QA visual bloqueou')
    scene=work/'cena.js';frame=work/'testes/folha.jpg'
    if scene.is_symlink() or frame.is_symlink() or not frame.is_file() or not 0<frame.stat().st_size<=1024*1024:
        raise ValueError('Previa visual ausente ou fora do limite Venice')
    raw=frame.read_bytes()
    if not raw.startswith(b'\xff\xd8\xff'):raise ValueError('Previa JPEG invalida')
    source=scene.read_text(encoding='utf-8')
    report=visual.offline_contract(source,raw,x['receita']['adapter'])
    c.save(work/'visual-review-offline.json',report)


def visual_contract_remote(spec,work):
    # C15C: SSH commissioning only. A mock is never a live approval.
    from autoshorts import visual_review_3d as visual, visual_venice_bridge as bridge
    check_input(spec,work)
    x=validate_recipe_job(spec)
    q=c.check_qa((work/'testes/revisao.txt').read_text())
    if q['bloqueios'] or q['resultado']!='APROVADO':raise ValueError('QA visual bloqueou')
    scene=work/'cena.js';frame=work/'testes/folha.jpg'
    if scene.is_symlink() or frame.is_symlink() or not frame.is_file() or not 0<frame.stat().st_size<=1024*1024:
        raise ValueError('Previa visual ausente ou fora do limite Venice')
    source=scene.read_text(encoding='utf-8');raw=frame.read_bytes()
    req=bridge.request(visual,source,raw,x['receita']['adapter'],spec['job_id'])
    report=bridge.ssh_mock(visual,req)
    if scene.read_text(encoding='utf-8')!=source or frame.read_bytes()!=raw:raise ValueError('Fonte visual mudou durante teste')
    c.save(work/'visual-review-remote-mock.json',report)



def visual_contract_live(spec,work):
    from autoshorts import visual_review_3d as visual, visual_live_worker as live
    live.need(os.environ.get('AUTOSHORTS_VISUAL_REVIEW_MODE')=='live','Live worker mode not explicitly selected')
    check_input(spec,work)
    x=validate_recipe_job(spec)
    q=c.check_qa((work/'testes/revisao.txt').read_text())
    if q['bloqueios'] or q['resultado']!='APROVADO':raise ValueError('QA visual bloqueou')
    scene=work/'cena.js';frame=work/'testes/folha.jpg';start=work/'visual-live-start.json'
    live.need(scene.is_file() and not scene.is_symlink(),'Invalid scene')
    source=scene.read_text(encoding='utf-8');raw=live.image_file(frame)
    story=c.load(work/'storyboard.json');before=c.voice_state(work,story['beats'])
    # Marker written once. No repeated paid attempt even after process loss.
    live.write_json(start,{'job':spec['job_id'],'scene_sha256':live.sha(source.encode())},exclusive=True)
    def render(candidate,n):
        c.verify_voice(work,story['beats'],before)
        # Only mutate this job scene. Keep a forensic copy of each prior revision.
        (work/f'visual-round-{n-1}.js').write_text(scene.read_text(encoding='utf-8'),encoding='utf-8')
        scene.write_text(candidate,encoding='utf-8')
        subprocess.run(['node','--check',str(scene)],check=True,timeout=30)
        if frame.exists():frame.unlink()
        node_stage('review',spec,work)
        c.verify_voice(work,story['beats'],before)
        live.need(scene.read_text(encoding='utf-8')==candidate,'Scene changed during preview')
        return live.image_file(frame)
    def evaluate(req):
        a=live.ssh_live(visual,req)
        live.write_json(work/f"visual-live-round-{req['round']}.json",a,exclusive=True)
        return a
    result,rounds,last=live.guarded_loop(visual,source,raw,x['receita']['adapter'],spec['job_id'],evaluate,render)
    c.verify_voice(work,story['beats'],before)
    live.need(scene.read_text(encoding='utf-8')==result['source'],'Final scene mismatch')
    live.write_json(work/'visual-live-result.json',{'job':spec['job_id'],'status':result['status'],'human_review_required':True,'scene_sha256':live.sha(scene.read_bytes()),'image_sha256':live.sha(last),'rounds':rounds,'revisions':result['revisions'],'cost_micro_usd':sum(r['cost_micro_usd'] for r in rounds)},exclusive=True)
    # A limit is not approval. Prevent final render until a human inspects.
    live.finish_marker(work,spec['job_id'])


def render_recipe(worker,spec):
    configure_recipe_node()
    x=validate_recipe_job(spec);cfg=worker.config;machine=Path(cfg['machine_root']).resolve();source=Path(cfg['templates'][spec['parameters']['source']]).resolve(strict=True);work=machine/'videos'/('worker-'+spec['job_id']);worker.s['work_dir']=str(work);worker.heartbeat()
    helpers=Path(cfg['helpers']);py=cfg['asr_python'];done=set(worker.s.get('completed_stages',[]))
    def step(name,args,permanent=True):
        if name not in done:
            worker.command(name,list(map(str,args)),cwd=machine,permanent=permanent);done.add(name);worker.s['completed_stages']=sorted(done);worker.heartbeat()
    base=[sys.executable,'-m','autoshorts.recipe_worker'];job=worker.d/'job.json'
    step('recipe_prepare',base+['prepare',job,work,source,machine]);check_input(spec,work)
    mode=os.environ.get('AUTOSHORTS_VISUAL_REVIEW_MODE','off')
    if os.path.lexists(work/'visual-live-start.json') and (mode!='live' or 'visual_contract_live' not in done):
        worker.retryable=False
        raise ValueError('Revisao real anterior iniciada; inspecionar sem retry ou troca de modo')
    step('narration',base+['narration',job,work],False)
    step('speech_qa',[sys.executable,'-m','autoshorts.recipe_speech_policy',work,py,helpers/'validar_narracao.py']);step('retime',base+['retime',job,work]);step('visual_qa',base+['review',job,work])
    if mode not in ('off','offline','remote-mock','live'):raise ValueError('Modo visual invalido')
    from autoshorts import visual_live_worker as live
    live_marker=work/'visual-live-start.json'
    if os.path.lexists(live_marker) and mode!='live':
        worker.retryable=False
        raise ValueError('Revisao real iniciada; proibido ignorar mudando modo')
    if mode=='live':
        if 'render' in done and 'visual_contract_live' not in done:
            worker.retryable=False
            raise ValueError('Nao aplicar revisao real retroativamente a render concluido')
        if 'visual_contract_live' not in done:
            if os.path.lexists(live_marker):
                worker.retryable=False
                raise ValueError('Revisao real anterior incompleta; inspecionar sem retry')
            step('visual_contract_live',base+['visual-contract-live',job,work])
        worker.retryable=False
        live.finish_marker(work,spec['job_id'])
    if mode=='offline' and 'render' not in done:
        step('visual_contract_offline',base+['visual-contract-offline',job,work])
    if mode=='remote-mock' and 'render' not in done:
        step('visual_contract_remote',base+['visual-contract-remote',job,work])
    if 'render' not in done:
        worker.s['render_executions']=worker.s.get('render_executions',0)+1;worker.heartbeat()
    step('render',base+['render',job,work]);step('mixed_speech_qa',[py,helpers/'validar_fala_mix.py',work]);step('video_qa',[sys.executable,'-m','autoshorts.recipe_video_qa',work,'--expected-phrases',str(len(x['receita']['falas']))])
    step('package',[sys.executable,'-m','autoshorts.recipe_export',work,'--job-id',spec['job_id'],'--channel-id',spec['channel_id'],'--youtube-channel-id',spec['youtube_channel_id'],'--topic-id',spec['job_id'],'--worker-id',spec['worker_id']]);bundle=work/'entrega';m=c.load(bundle/'manifest.json');worker.verify(bundle,m)
    from autoshorts.recipe_handoff import verify_manifest
    verify_manifest(spec,m);return bundle


def main():
    p=argparse.ArgumentParser();p.add_argument('stage',choices=['prepare','narration','retime','review','visual-contract-offline','visual-contract-remote','visual-contract-live','render']);p.add_argument('job',type=Path);p.add_argument('work',type=Path);p.add_argument('template',type=Path,nargs='?');p.add_argument('machine',type=Path,nargs='?');a=p.parse_args();s=validate_job(c.load(a.job))
    if a.stage=='prepare':
        if a.template is None or a.machine is None:raise ValueError('Template e motor necessários')
        prepare(s,a.work,a.template,a.machine)
    elif a.stage=='retime':retime(s,a.work)
    elif a.stage=='visual-contract-offline':visual_contract_offline(s,a.work)
    elif a.stage=='visual-contract-remote':visual_contract_remote(s,a.work)
    elif a.stage=='visual-contract-live':visual_contract_live(s,a.work)
    else:node_stage(a.stage,s,a.work)
if __name__=='__main__':main()

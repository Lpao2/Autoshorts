// Dense check against the real renderer: no synthesis and no upload.
const fs = require('fs'), path = require('path');
const [machine, episode, referenceVideo] = process.argv.slice(2);
const cp=require('node:child_process'), {once}=require('node:events');
const start=Date.now();
const look=process.env.AS_LOOK;
const startTime=Number(process.env.AS_START||0);
if(!Number.isFinite(startTime)||startTime<0)throw Error('Invalid preview start');
if(look&&!['original','depth','soft'].includes(look))throw Error('Invalid preview look');
const output=look?path.join(episode,'testes/looks',look):path.join(episode,'testes');
fs.mkdirSync(output,{recursive:true});
(async () => {
  const { browser } = await require(path.join(machine, 'motor/navegador.js')).abrir();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const source = fs.readFileSync(path.join(machine, 'motor/render.js'), 'utf8');
    const html = source.match(/const PAGINA = `([\s\S]*?)`;/);
    if (!html) throw new Error('Renderer page contract changed');
    await page.setContent(html[1], { waitUntil: 'networkidle' });
    const logo = path.join(machine, 'canal/logo.png');
    if (fs.existsSync(logo)) await page.evaluate(value => { window.LOGO = value; }, 'data:image/png;base64,' + fs.readFileSync(logo).toString('base64'));
    const scripts = [path.join(machine, 'node_modules/three/build/three.min.js'), path.join(machine, 'motor/kit.js')];
    const models = path.join(machine, 'motor/modelos');
    if (fs.existsSync(models)) scripts.push(...fs.readdirSync(models).filter(f => f.endsWith('.js')).sort().map(f => path.join(models, f)));
    scripts.push(...['bichos.js', 'cenarios.js'].map(f => path.join(machine, 'motor', f)));
    const pieces = path.join(machine, 'canal/pecas');
    scripts.push(...fs.readdirSync(pieces).filter(f => f.endsWith('.js')).sort().map(f => path.join(pieces, f)));
    scripts.push(path.join(episode, 'cena.js'));
    for (const script of scripts) if (fs.existsSync(script)) await page.addScriptTag({ path: script });
    await page.evaluate(() => Promise.all([document.fonts.load('900 80px Montserrat'), document.fonts.load('800 80px Montserrat')]));
    const tl = JSON.parse(fs.readFileSync(path.join(episode, 'timeline.json')));
    await page.evaluate(timeline => { K.init(); K.preparar(timeline); CENA.montar(timeline); }, tl);
    if(startTime+10>tl.total)throw Error('Preview exceeds timeline');
    if(look)await page.evaluate(v=>window.AS_LOOK=v,look);
    const samples=[];
    const previewTimes=process.env.AS_TIMES?process.env.AS_TIMES.split(',').map(Number):[1,5,9,23,60];
    if(previewTimes.some(t=>!Number.isFinite(t)||t<0))throw Error('Invalid preview times');
    for(const t of previewTimes){
      const data=await page.evaluate(t=>{K.quadro(t);const e=CENA.environmentLayout;return {placement:CENA.placement,issues:CENA.espaco?K.espacoSeguro.audit(CENA.espaco):[],environment:e?{floor_coverage:e.stats.floorCoverage,supports:e.supports.map(s=>({id:s.id,...K.espacoSeguro.supportInfo(s.object,s.surface)}))}:null,calls:K.renderer.info.render.calls,triangles:K.renderer.info.render.triangles};},t);
      await page.screenshot({path:path.join(output,`spatial-${t}.png`)});samples.push({time:t,...data});
    }
    if(process.argv.includes('--render')){
      const dest=path.join(output,'posicionamento.partial.mp4');
      const ff=require(path.join(machine,'node_modules/ffmpeg-static'));
      const silent=process.env.AS_SILENT==='1';
      const sound=silent?['-map','0:v:0','-an']:['-ss',String(startTime),'-i',referenceVideo,'-map','0:v:0','-map','1:a:0','-c:a','aac'];
      const child=cp.spawn(ff,['-y','-loglevel','error','-f','image2pipe','-framerate','30','-i','pipe:0',...sound,'-t','10','-c:v','libx264','-crf','21','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',dest],{stdio:['pipe','inherit','inherit']});
      const finished=once(child,'close');
      for(let frame=0;frame<300;frame++){
        await page.evaluate(t=>K.quadro(t),startTime+frame/30);
        const jpg=await page.screenshot({type:'jpeg',quality:90});
        if(!child.stdin.write(jpg))await once(child.stdin,'drain');
      }
      child.stdin.end();const [code]=await finished;if(code!==0)throw Error('ffmpeg '+code);
      fs.renameSync(dest,path.join(output,look?`camera-luz-${startTime}s.mp4`:'posicionamento.mp4'));
    }
    const actingTracks=await page.evaluate(()=>Object.fromEntries(Object.entries(CENA.actingTracks||{}).map(([id,track])=>[id,track.beats])));
    const report={start_seconds:startTime,look,elapsed_seconds:(Date.now()-start)/1000,errors,samples,acting_tracks:actingTracks};
    fs.writeFileSync(path.join(output,'spatial-preview.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify({elapsed:report.elapsed_seconds,errors,samples:samples.length}));
    if(errors.length||samples.some(s=>s.issues.length))process.exitCode=2;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

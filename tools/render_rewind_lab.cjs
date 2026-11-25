// Explicit local rehearsal renderer. Never creates production jobs or deliveries.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {once}=require('node:events');
const root=path.resolve(process.argv[2]||'');
if(!fs.existsSync(path.join(root,'LAB_ONLY.json')))throw Error('Explicit LAB_ONLY marker required');
const machine='/home/lpao/Desktop/maquina-preguica-3d';
(async()=>{const started=Date.now(),{browser}=await require(path.join(machine,'motor/navegador.js')).abrir();let child;
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.abort());
 const source=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');
 await page.setContent(source.match(/const PAGINA = `([\s\S]*?)`;/)[1],{waitUntil:'networkidle'});
 const files=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).sort().map(f=>'motor/modelos/'+f),'motor/bichos.js','motor/cenarios.js',...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
 for(const f of files)await page.addScriptTag({path:path.join(machine,f)});
 await page.addScriptTag({path:path.join(root,'cena.js')});
 await page.evaluate(()=>Promise.all([document.fonts.load('900 80px Montserrat'),document.fonts.load('800 80px Montserrat')]));
 const tl=JSON.parse(fs.readFileSync(path.join(root,'timeline.json')));
 const contract=JSON.parse(fs.readFileSync(path.join(root,'testes/rewind-resolved.json')));
 await page.evaluate(tl=>{K.init();K.preparar(tl);CENA.montar(tl);},tl);
 const times=[1,contract.events[0].start-.2,contract.events[0].start+.7,contract.events[0].end+2,contract.events[1].start-.2,contract.events[1].start+.7,contract.events[1].end+3,tl.total-2];
 const samples=[];
 for(const [i,t] of times.entries()){
  const data=await page.evaluate(t=>{K.quadro(t);let objects=0;K.scene.traverse(()=>objects++);return {...CENA.rewindEvidence,objects,triangles:K.renderer.info.render.triangles,overlay:document.querySelector('[data-autoshorts-rewind]')?.style.display,filter:K.canvas.style.filter};},t);
  samples.push(data);await page.screenshot({path:path.join(root,'testes',String(i+1).padStart(2,'0')+'.png')});
 }
 const determinism=await page.evaluate(times=>{
  const snapshot=t=>{K.quadro(t);K.scene.updateMatrixWorld(true);const transforms=[];K.scene.traverse(o=>transforms.push([o.name,o.visible,...o.matrixWorld.elements.map(n=>Math.round(n*1e6)/1e6)]));return JSON.stringify({evidence:CENA.rewindEvidence,transforms});};
  return times.map(t=>{const a=snapshot(t);snapshot(0);snapshot(K.tl.total-1);return {time:t,passed:a===snapshot(t)};});
 },times);
 const persist=samples.filter(s=>s.branch>=1&&s.editorialTime>=contract.events[1].start-.2).every(s=>s.column>=.999);
 const dense=await page.evaluate(spec=>{
  const samples=[],failures=[];
  for(let i=0;i<=150;i++){
   const t=(K.tl.total-.001)*i/150;K.quadro(t);const s=CENA.rewindEvidence;
   const issues=[];if(Math.abs(s.floorGap)>.01||Math.abs(s.supportGap)>.001)issues.push('unsupported actor/stage');if(s.branch>=1&&t>=spec.events[1].start-.2&&s.column<.999)issues.push('column lost');
   if(s.branch<2&&s.brace>.001)issues.push('brace introduced before decision');
   const visible=document.querySelector('[data-autoshorts-rewind]').style.display!=='none';
   if(visible!==s.active||K.canvas.style.filter.includes('grayscale')!==s.active)issues.push('overlay outside declared return');
   for(const id of ['plataforma','coluna','diagonal','caixa']){
    const o=CENA.objetosNarrativos[id];if(!o||!o.position.toArray().every(Number.isFinite))issues.push('missing/invalid '+id);
   }
   if(issues.length)failures.push({time:t,issues});
   samples.push({...s});
  }
  const boundaries=[];
  const snapshot=t=>{K.quadro(t);K.scene.updateMatrixWorld(true);return Object.fromEntries(Object.entries(CENA.objetosNarrativos).filter(([k])=>k!=='personagem').map(([k,o])=>[k,{visible:o.visible,matrix:o.matrixWorld.elements.slice()}]));};
  for(const e of spec.events){
   const a=snapshot(e.end-1e-5),b=snapshot(e.end+1e-5);let delta=0;
   for(const id of Object.keys(a))for(let i=0;i<16;i++)delta=Math.max(delta,Math.abs(a[id].matrix[i]-b[id].matrix[i]));
   boundaries.push({id:e.id,max_transform_jump:delta});if(delta>.001)failures.push({id:e.id,issues:['checkpoint transform discontinuity']});
  }
  return {frames:samples.length,failures,boundaries,samples};
 },contract);
 fs.writeFileSync(path.join(root,'testes/rewind-dense.json'),JSON.stringify(dense,null,2));
 const checks={dense_states:dense.failures.length===0,deterministic:determinism.every(s=>s.passed),column_persists_second_checkpoint:persist,overlay_only_rewinds:samples.every(s=>(s.overlay!=='none')===s.active),desaturation_only_rewinds:samples.every(s=>s.filter.includes('grayscale')===s.active),substantive_seconds:contract.content_end>=30,errors};
 fs.writeFileSync(path.join(root,'testes/lab-qa.json'),JSON.stringify({checks,samples,determinism},null,2));
 if(errors.length||Object.values(checks).some(v=>v===false))throw Error('Rehearsal checks failed');
 if(process.argv.includes('--render')){
  const fps=30,frames=Math.ceil(tl.total*fps),output=path.join(root,'preview.partial.mp4'),log=fs.openSync(path.join(root,'testes/render-ffmpeg.log'),'w');
  child=cp.spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-i',path.join(root,'narracao-rewind.wav'),'-map','0:v','-map','1:a','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-t',String(tl.total),'-movflags','+faststart',output],{stdio:['pipe','ignore',log]});
  const finished=once(child,'close');
  for(let i=0;i<frames;i++){
   await page.evaluate(t=>K.quadro(t),i/fps);const jpg=await page.screenshot({type:'jpeg',quality:90});
   if(!child.stdin.write(jpg))await once(child.stdin,'drain');
  }
  child.stdin.end();const[code]=await finished;if(code!==0)throw Error('ffmpeg '+code);
  fs.renameSync(output,path.join(root,'preview.mp4'));
 }
 const result={elapsed_seconds:(Date.now()-started)/1000,frames:process.argv.includes('--render')?Math.ceil(tl.total*30):0,duration:tl.total,checks};
 fs.writeFileSync(path.join(root,'testes/render-result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{if(child?.exitCode===null)child.kill('SIGTERM');await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

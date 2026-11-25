// Read-only browser audit of the lab's explicit component/timeline contract.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const machine='/home/lpao/Desktop/maquina-preguica-3d',ep=path.resolve(process.argv[2]);
(async()=>{const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920}});let errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.abort());
 const native=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');
 await page.setContent(native.match(/const PAGINA = `([\s\S]*?)`;/)[1],{waitUntil:'networkidle'});
 const files=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).sort().map(f=>'motor/modelos/'+f),'motor/bichos.js','motor/cenarios.js',...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
 for(const f of files)await page.addScriptTag({path:path.join(machine,f)});
 await page.addScriptTag({path:path.join(ep,'cena.js')});
 const tl=JSON.parse(fs.readFileSync(path.join(ep,'timeline.json')));
 await page.evaluate(tl=>{K.init();K.preparar(tl);CENA.montar(tl)},tl);
 const result=await page.evaluate(()=>{
  const plan=CENA.montagemGuidada;if(!plan||plan.version!==1)throw Error('Explicit assembly evidence required');
  const failures=[],checks=[];
  const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
  function state(t){K.quadro(t);K.scene.updateMatrixWorld(true);return JSON.stringify(Object.entries(CENA.objetosNarrativos).map(([id,o])=>[id,visible(o),...o.matrixWorld.elements.map(x=>Math.round(x*1e6)/1e6)]));}
  for(const p of plan.parts){
   for(const phase of [-.15,0,.25,.5,.75,1,1.2]){
    const t=p.start+p.duration*phase;K.quadro(t);K.scene.updateMatrixWorld(true);
    const q=Math.max(0,Math.min(1,(t-p.start)/p.duration)),e=q*q*(3-2*q);
    const expected=p.original.clone().addScaledVector(p.delta,1-e);
    const delta=p.object.position.distanceTo(expected),shown=visible(p.object),want=t>=p.start;
    const box=new THREE.Box3().setFromObject(p.object),points=[];
    for(let i=0;i<8;i++){const v=new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).project(K.camera);points.push([(v.x+1)*540,(1-v.y)*960]);}
    const rect=[Math.min(...points.map(v=>v[0])),Math.min(...points.map(v=>v[1])),Math.max(...points.map(v=>v[0])),Math.max(...points.map(v=>v[1]))];
    const onScreen=rect[2]>0&&rect[0]<1080&&rect[3]>0&&rect[1]<1920;
    if(delta>1e-6||shown!==want)failures.push({part:p.id,t,kind:'assembly_pose_or_visibility',delta,shown,want});
    if(shown&&!onScreen)failures.push({part:p.id,t,kind:'installation_offscreen',rect});
    checks.push({part:p.id,t,phase,shown,position_error:delta,rect});
   }
   if(!p.temporary){
    for(const f of K.tl.frases.filter(f=>f.inicio>p.start+p.duration&&f.inicio<K.tl.total)){
     K.quadro(f.inicio+.05);
     if(!visible(p.object)||p.object.position.distanceTo(p.original)>1e-6)failures.push({part:p.id,t:f.inicio,kind:'installed_piece_lost'});
    }
   }
  }
  const times=Array.from({length:301},(_,i)=>(K.tl.total-.001)*i/300);
  const seek=[];
  for(const t of times){const a=state(t);state(K.tl.total-.01);state(0);const ok=a===state(t);if(!ok)failures.push({t,kind:'nondeterministic_seek'});seek.push({t,passed:ok});}
  const e=plan.events;K.quadro(e.motor-.01);
  const stopped=Math.abs(CENA.objetosNarrativos.rosca.rotation.x)<1e-8;
  if(!stopped)failures.push({kind:'screw_runs_before_motor'});
  const cues=plan.parts.map(p=>({id:p.id,plan:p.cue[0],word:p.cue[1],start:p.start,duration:p.duration}));
  return {passed:!failures.length,failures,checks,cues,seek_frames:seek.length,seek_passed:seek.every(s=>s.passed),screw_stopped_before_motor:stopped};
 });
 const parts=await page.evaluate(()=>CENA.montagemGuidada.parts.filter(p=>p.id!=='suportes').map(p=>({id:p.id,start:p.start,duration:p.duration})));
 const shots=[];
 for(const p of parts){for(const [phase,m]of [['antes',-.2],['instalando',.5],['instalada',1.2]]){
  const t=p.start+m*p.duration;await page.evaluate(t=>K.quadro(t),t);
  const file=`montagem-${p.id}-${phase}.png`;await page.screenshot({path:path.join(ep,'testes',file)});shots.push({file,t,part:p.id,phase});
 }}
 const sceneHash=crypto.createHash('sha256').update(fs.readFileSync(path.join(ep,'cena.js'))).digest('hex');
 const report={...result,errors,shots,scene_sha256:sceneHash};report.passed=report.passed&&!errors.length;
 fs.writeFileSync(path.join(ep,'testes/montagem-validacao-v20h1.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({passed:report.passed,failures:report.failures,seek_frames:report.seek_frames,shots:shots.length}));
 if(!report.passed)process.exitCode=2;
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

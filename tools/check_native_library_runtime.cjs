const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const machine='/home/lpao/Desktop/maquina-preguica-3d';const [input,out,profilesArgument]=process.argv.slice(2);
(async()=>{const rows=JSON.parse(fs.readFileSync(input));fs.mkdirSync(out,{recursive:true});const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');const profiles=path.resolve(profilesArgument||'reports/c17f28-native-ready.json'),executor=path.resolve('src/autoshorts/assets/library-cinematic.js');const snapshot={profiles_sha256:digest(profiles),executor_sha256:digest(executor),input_sha256:digest(input)};const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();const results=[];
 try{for(const r of rows){const page=await browser.newPage({viewport:{width:1080,height:1920}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await page.route('**/*',q=>q.abort());const source=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');await page.setContent(source.match(/const PAGINA = `([\s\S]*?)`;/)[1]);
 const files=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).map(f=>'motor/modelos/'+f),'motor/bichos.js','motor/cenarios.js',...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
 await page.addScriptTag({content:files.map(p=>fs.readFileSync(path.join(machine,p),'utf8')+'\n;').join('\n')});await page.addScriptTag({path:r.scene});
 await page.evaluate(plan=>{const step=110/plan.shots.length;const tl={total:110,roteiro:{idioma:'pt',estilo:'redondo',direcaoVisual:{cameraMotion:'steady',background:'contextual-v2'}},frases:plan.shots.map((s,i)=>({plano:s.id,texto:s.text,marcado:s.text,inicio:i*step,fim:(i+1)*step,palavras:s.text.split(/\s+/).map((word,j,all)=>({texto:word,inicio:i*step+j/all.length*step,fim:i*step+(j+1)/all.length*step}))}))};K.init();K.preparar(tl);CENA.montar(tl);for(const t of [0,1,7,15,25,35,45,55,65,75,85,95,100,109])K.quadro(t);},r.plan);
 const stats=await page.evaluate(()=>({renderer:K.renderer.getContext().getParameter(K.renderer.getContext().RENDERER),coverage:CENA.environmentLayout.stats.floorCoverage}));
 await page.evaluate(()=>K.quadro(100));await page.screenshot({path:path.join(out,r.slug+'.png')});
 if(r.capture){for(const t of [0,55,109]){await page.evaluate(t=>K.quadro(t),t);await page.screenshot({path:path.join(out,r.slug+'-'+t+'s.png')});}}
 results.push({slug:r.slug,status:errors.length?'FAILED':'PASS',errors,...stats});
 }catch(e){results.push({slug:r.slug,status:'FAILED',errors:[...errors,e.message]});}finally{await page.close();}
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));console.log(r.slug+' '+results.at(-1).status+' '+results.at(-1).errors.join(';'));}
 }finally{await browser.close();}
 if(snapshot.profiles_sha256!==digest(profiles)||snapshot.executor_sha256!==digest(executor))throw Error('Runtime inputs changed during batch');
 fs.writeFileSync(path.join(out,'admission.json'),JSON.stringify({...snapshot,results_sha256:digest(path.join(out,'results.json'))},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});

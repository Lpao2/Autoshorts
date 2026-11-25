const fs=require('node:fs'),path=require('node:path');
const machine='/home/lpao/Desktop/maquina-preguica-3d';
const report=__dirname;
(async()=>{const{browser}=await require(path.join(machine,'motor/navegador.js')).abrir();try{
const page=await browser.newPage();await page.route('**/*',r=>r.abort());
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const source=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');await page.setContent(source.match(/const PAGINA = `([\s\S]*?)`;/)[1]);
const files=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).map(f=>'motor/modelos/'+f),'motor/bichos.js','motor/cenarios.js',...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
await page.addScriptTag({content:files.map(f=>fs.readFileSync(path.join(machine,f),'utf8')+'\n;').join('\n')});
const rows=JSON.parse(fs.readFileSync(path.join(report,'runtime-results.json')));
const results=await page.evaluate(rows=>{K.init();return rows.map(r=>{const result={id:r.assignment_id,namespace:r.namespace,actions:[],errors:[]};let actor;try{actor=K[r.namespace.split('.')[1]].criar();for(const action of actor.capacidades){try{if(r.item_index===50){actor.descartar?.();const water=['nadar_lento','curva_suave_esquerda','curva_suave_direita','remar_patas'].includes(action);actor=K[r.namespace.split('.')[1]].criar({meio:water?'agua':'terra'});}const capture=()=>{actor.g.updateMatrixWorld(true);const a=[];actor.g.traverse(n=>a.push(...n.matrixWorld.elements));return a;};actor.restaurarPose();actor.atuar(action,.6,{duracao:2,intensidade:.6});const a=capture();actor.atuar(action,1.5,{duracao:2,intensidade:.6});actor.atuar(action,.6,{duracao:2,intensidade:.6});const b=capture();if(a.some((v,i)=>!Number.isFinite(v)||Math.abs(v-b[i])>1e-6))throw Error('nonfinite/nondeterministic');result.actions.push(action);}catch(e){result.errors.push(action+': '+e.message);}}}catch(e){result.errors.push(e.message);}finally{actor?.descartar?.();}return result;});},rows);
fs.writeFileSync(path.join(report,'actions-results.json'),JSON.stringify({global_errors:errors,results},null,2));console.log(JSON.stringify({animals:results.length,actions:results.reduce((n,r)=>n+r.actions.length,0),failures:results.filter(r=>r.errors.length).map(r=>({id:r.id,errors:r.errors})),global_errors:errors}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

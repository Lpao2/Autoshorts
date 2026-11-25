// Real WebGL smoke tests and silent previews, isolated from production services.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const machine='/home/lpao/Desktop/maquina-preguica-3d';
const report=process.env.VISUAL_LOTS_REPORT||'/home/lpao/Desktop/Biblioteca-Visual-3D/Relatorios/lotes-atuacao-2026-11-07';
const rows=JSON.parse(fs.readFileSync(path.join(report,'catalogo.json')));
const extra=JSON.parse(fs.readFileSync(path.join(report,'extensions.json')));
(async()=>{
 const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();const results=[];
 try{
  for(const row of rows){
   const page=await browser.newPage({viewport:{width:1080,height:1920}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const out=path.join(report,row.lot_id+'-'+String(row.item_index).padStart(2,'0'));fs.mkdirSync(out,{recursive:true});
   try{
    const source=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');
    await page.setContent(source.match(/const PAGINA = `([\s\S]*?)`;/)[1],{waitUntil:'networkidle'});
    const scripts=['node_modules/three/build/three.min.js','motor/kit.js',
      ...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).map(f=>'motor/modelos/'+f),
      'motor/bichos.js','motor/cenarios.js',
      ...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
    for(const s of scripts)await page.addScriptTag({path:path.join(machine,s)});
    for(const s of Object.values(extra))if(!fs.existsSync(path.join(machine,'canal/pecas',path.basename(s.path))))await page.addScriptTag({path:s.path});
    await page.addScriptTag({path:row.demos[0]});
    const script=JSON.parse(fs.readFileSync(path.join(path.dirname(row.demos[0]),'roteiro.json')));
    const phrases=script.frases?.length?script.frases:[{plano:'conjunto',texto:''},{plano:'acao',texto:''},{plano:'detalhe',texto:''}];
    const tl={total:10.5,roteiro:script,frases:phrases.map((f,i)=>({...f,inicio:i*10.5/phrases.length,fim:(i+1)*10.5/phrases.length,palavras:[],texto:f.texto||'',marcado:''}))};
    await page.evaluate(tl=>{K.init();K.preparar(tl);CENA.montar(tl)},tl);
    const stats=await page.evaluate(()=>({namespaceCount:Object.keys(K).filter(k=>k.startsWith('MP')).length}));
    for(const t of [0,.5,1,2,3,4,5,6,7,8,9,10])await page.evaluate(t=>K.quadro(t),t);
    const deterministic=await page.evaluate(()=>{
     const snap=()=>{
      const objects={...CENA.objetosNarrativos,...CENA.atoresNarrativos};
      return JSON.stringify(Object.fromEntries(Object.entries(objects).map(([k,o])=>{
       const g=o?.g||o,parts=[];if(g?.isObject3D)g.traverse(n=>parts.push([n.visible,...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray()].map(v=>typeof v==='number'?Math.round(v*1e6)/1e6:v)));return[k,parts];
      })));
     };K.quadro(3);const a=snap();K.quadro(9);K.quadro(3);return a===snap();
    });
    const samples=[];
    for(const [name,t]of [['inicio',1],['acao',5],['final',9]]){
     const data=await page.evaluate(t=>{K.quadro(t);return{image:K.canvas.toDataURL('image/png'),calls:K.renderer.info.render.calls,triangles:K.renderer.info.render.triangles}},t);
     fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.image.split(',')[1],'base64'));delete data.image;samples.push({t,...data});
    }
    results.push({...row,status:!errors.length&&deterministic?'RUNTIME_PASS':'RUNTIME_FAILED',errors,deterministic,samples,...stats,preview_folder:out});
   }catch(e){results.push({...row,status:'RUNTIME_FAILED',errors:[...errors,e.message],preview_folder:out});}
   finally{await page.close()}
   fs.writeFileSync(path.join(report,'runtime-results.json'),JSON.stringify(results,null,2));
   console.log(row.assignment_id+' '+results.at(-1).status+' '+results.at(-1).errors.join(';'));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

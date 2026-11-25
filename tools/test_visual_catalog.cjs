// Real WebGL smoke tests and silent previews, isolated from production services.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const machine='/home/lpao/Desktop/maquina-preguica-3d';
const report=process.argv[2];if(!report)throw Error('Pass a catalog report directory');
const rows=JSON.parse(fs.readFileSync(path.join(report,'catalogo.json')));
const extra=JSON.parse(fs.readFileSync(path.join(report,'extensions.json')));
(async()=>{
 const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();const results=[];
 try{
  for(const row of rows){
   if(row.status!=='STATIC_PASS'){results.push({...row,status:row.status,errors:row.static_issues});continue;}
   const page=await browser.newPage({viewport:{width:1080,height:1920}}),errors=[];
   page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>route.abort());
   const out=path.join(report,row.assignment_id);fs.mkdirSync(out,{recursive:true});
   try{
    const source=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');
    await page.setContent(source.match(/const PAGINA = `([\s\S]*?)`;/)[1],{waitUntil:'networkidle'});
    const scripts=['node_modules/three/build/three.min.js','motor/kit.js',
      ...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).map(f=>'motor/modelos/'+f),
      'motor/bichos.js','motor/cenarios.js',
      ...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
    const sources=new Map(scripts.map(s=>[path.basename(s),path.join(machine,s)]));
    for(const [name,item]of Object.entries(extra))if(!sources.has(name))sources.set(name,item.path);
    await page.addScriptTag({content:[...sources.values()].map(s=>fs.readFileSync(s,'utf8')+'\n;').join('\n')});
    await page.addScriptTag({path:row.demos[0]});
    if(row.camera_adapter_required)await page.evaluate(()=>{
      const mount=CENA.montar,frame=CENA.cena;let main,track;
      CENA.montar=function(...args){
        main=K.camera;
        track=K.cameraIsoladaV1.create(proxy=>{
          K.camera=proxy;try{mount.apply(this,args);}finally{K.camera=main;}
          return {aplicar(t){K.camera=proxy;try{return frame.call(CENA,t);}finally{K.camera=main;}}};
        });
      };
      CENA.cena=function(t){return track.apply(t);};
    });
    const script=JSON.parse(fs.readFileSync(path.join(path.dirname(row.demos[0]),'roteiro.json')));
    const phrases=script.frases?.length?script.frases:[{plano:'conjunto',texto:''},{plano:'acao',texto:''},{plano:'detalhe',texto:''}];
    const tl={total:10.5,roteiro:script,frases:phrases.map((f,i)=>({...f,inicio:i*10.5/phrases.length,fim:(i+1)*10.5/phrases.length,palavras:[],texto:f.texto||'',marcado:''}))};
    await page.evaluate(tl=>{K.init();K.preparar(tl);CENA.montar(tl)},tl);
    const stats=await page.evaluate(()=>({namespaceCount:Object.keys(K).filter(k=>k.startsWith('MP')).length}));
    for(const t of [0,.5,1,2,3,4,5,6,7,8,9,10])await page.evaluate(t=>K.quadro(t),t);
    const deterministic=await page.evaluate(()=>{
     const snap=()=>{K.scene.updateMatrixWorld(true);
      const objects={world:K.scene,camera:K.camera};
      return JSON.stringify(Object.fromEntries(Object.entries(objects).map(([k,o])=>{
       const g=o?.g||o,parts=[];if(g?.isObject3D)g.traverse(n=>parts.push([n.visible,...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray(),...(n.isInstancedMesh?Array.from(n.instanceMatrix.array):[])].map(v=>typeof v==='number'?Math.round(v*1e6)/1e6:v)));return[k,parts];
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

const fs=require('fs'),path=require('path');
const machine='/home/lpao/Desktop/maquina-preguica-3d';
const episode=path.resolve(process.argv[2]),label=process.argv[3]||'baseline';
(async()=>{const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920}});
 await page.route('**/*',r=>r.abort());
 const native=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');
 await page.setContent(native.match(/const PAGINA = `([\s\S]*?)`;/)[1],{waitUntil:'networkidle'});
 const files=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).sort().map(f=>'motor/modelos/'+f),'motor/bichos.js','motor/cenarios.js',...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
 for(const f of files)await page.addScriptTag({path:path.join(machine,f)});
 await page.addScriptTag({path:path.join(episode,'cena.js')});
 const timeline=JSON.parse(fs.readFileSync(path.join(episode,'timeline.json')));
 await page.evaluate(tl=>{K.init();K.preparar(tl);CENA.montar(tl)},timeline);
 const records=await page.evaluate(()=>{
  const result=[];
  for(const f of K.tl.frases.filter(f=>f.plano!=='fim')){
   const next=K.tl.frases.find(x=>x.inicio>f.inicio),end=next?.inicio||K.tl.total;
   const fractions=f.plano==='entrada'?[.01,.1,.25,.37,.5,.63,.75,.9,.99]:[.1,.37,.63,.9];
   for(const u of fractions){
    const t=f.inicio+u*(end-f.inicio);K.quadro(t);
    const a=CENA.atoresNarrativos.protagonista;
    const m=K.medir([]),objects={};
    for(const [id,o]of Object.entries(CENA.objetosNarrativos)){
     let visible=true;for(let p=o;p;p=p.parent)if(!p.visible)visible=false;
     const b=new THREE.Box3().setFromObject(o);
     objects[id]={visible,position:o.position.toArray(),scale:o.scale.toArray(),world:b.isEmpty()?null:[b.min.toArray(),b.max.toArray()]};
    }
    result.push({id:f.plano,t,u,bonecos:m.bonecos,actor:a.estado(),joints:Object.fromEntries(Object.entries(a.juntas).filter(([k])=>/ombro|cotovelo|cabeca/.test(k)).map(([k,o])=>[k,o.rotation.toArray().slice(0,3)])),objects});
   }
  }
  return result;
 });
 fs.writeFileSync(path.join(episode,'testes',`assembly-${label}.json`),JSON.stringify(records,null,2));
 const f=timeline.frases.find(f=>f.plano==='entrada');
 for(const [id,t]of [['entrada',f.inicio+(f.fim-f.inicio)*.5],['transporte',timeline.frases.find(f=>f.plano==='transporte').inicio+3]]){
  await page.evaluate(t=>K.quadro(t),t);await page.screenshot({path:path.join(episode,'testes',`${label}-${id}.png`)});
 }
 console.log(JSON.stringify(records.filter(r=>r.id==='entrada').map(r=>({t:r.t,u:r.u,actor:r.actor,bonecos:r.bonecos.map(b=>({visible:b.visivel,pose:b.pose,screen:b.tela}))})),null,2));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

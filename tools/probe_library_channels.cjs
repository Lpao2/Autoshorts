/* Probe actual native factory contracts before admitting a recurring channel. */
const fs=require('node:fs'),path=require('node:path');
const machine='/home/lpao/Desktop/maquina-preguica-3d';
const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('input output required');
(async()=>{
 const rows=JSON.parse(fs.readFileSync(input));fs.mkdirSync(out,{recursive:true});
 const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();const result=[];
 try{
  for(const row of rows){
   const page=await browser.newPage({viewport:{width:1080,height:1920}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.route('**/*',r=>r.abort());
    const source=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');await page.setContent(source.match(/const PAGINA = `([\s\S]*?)`;/)[1]);
    const paths=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(path.join(machine,'motor/modelos')).filter(f=>f.endsWith('.js')).map(f=>'motor/modelos/'+f),'motor/bichos.js','motor/cenarios.js',...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
    await page.addScriptTag({content:paths.map(p=>fs.readFileSync(path.join(machine,p),'utf8')+'\n;').join('\n')});
    const data=await page.evaluate(row=>{
     K.init();K.preparar({total:110,roteiro:{idioma:'pt',estilo:'redondo',direcaoVisual:{cameraMotion:'steady',background:'contextual-v2'}},frases:[{plano:'probe',inicio:0,fim:110,texto:'',palavras:[]}]});
     const namespace=row.namespace.replace(/^K\./,''),actorNS=row.actor_namespace.replace(/^K\./,'');
     if(typeof K[namespace]?.criar!=='function')throw Error('No verified criar factory');
     const model=K[namespace].criar(),root=model.g||model.grupo||model.root;
     if(!root?.isObject3D||typeof model.atualizar!=='function')throw Error('No standard root/absolute-time atualizar adapter');
     if(!root.parent)K.scene.add(root);
     const nodes=[],seen=new Set(),skip=/ambiente|bancada|luzes|painel|chao|piso|cenario|legenda|rotulo/i;
     function offer(id,obj,keys){obj=obj?.g||obj;if(!obj?.isObject3D||seen.has(obj.uuid)||skip.test(id))return;seen.add(obj.uuid);obj.updateWorldMatrix(true,true);const box=new THREE.Box3().setFromObject(obj);if(box.isEmpty())return;nodes.push({id,keys,bounds:{min:box.min.toArray(),max:box.max.toArray()},name:obj.name});}
     for(const [name,value] of Object.entries(model)){
      if(['g','grupo','root'].includes(name))continue;
      offer(name,value,[name]);
      if(name==='pecas'&&value&&typeof value==='object')for(const [key,v] of Object.entries(value))offer(key,v,[name,key]);
     }
     if(!nodes.length)offer('sistema',root,[]);
     if(nodes.length>20)nodes.length=20;
     const box=new THREE.Box3();for(const n of nodes)box.union(new THREE.Box3(new THREE.Vector3(...n.bounds.min),new THREE.Vector3(...n.bounds.max)));
     const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
     const actorPosition=[box.max.x+Math.max(.8,size.x*.1),0,center.z+Math.max(.7,size.z*.5)];
     const actor=K[actorNS].criar({posicao:actorPosition});K.scene.add(actor.g);
     const gestures=[];for(const gesture of ['explicar','apontar','curiosidade','descoberta']){try{actor.atuar(gesture,.7,{duracao:2.8,intensidade:.8});gestures.push(gesture);}catch(e){if(!/atua[cç][aã]o desconhecida/.test(e.message))throw e;}finally{actor.restaurarPose();}}
     if(!gestures.includes('explicar'))throw Error('Actor has no supported explicar gesture');
     const room=K.ambienteSeguroV1.create({scene:K.scene,source:root,floor:row.floor_keys?.reduce((o,k)=>o?.[k],model),actors:{protagonista:actor},subjects:[root],mode:row.environment_mode,padding:3,grid:false,sky:row.environment_mode==='outdoor'?'day':'none'});
     if(typeof model.aplicarIluminacao==='function')model.aplicarIluminacao();
     window.CENA={atoresNarrativos:{protagonista:actor},espaco:{version:1,pairs:[],supports:[]},objetosNarrativos:{sistema:root},environmentLayout:room,cena(t){model.atualizar(t);actor.atuar('explicar',t%3,{duracao:3,intensidade:.85});K.direcaoVisualV1.fitCamera(K.camera,[box],{direction:[.25,.3,1],rect:[.06,.22,.94,.66],maxDistance:250});room.frame(K.camera);}};
     room.bind(CENA);for(const t of [0,1,3,9,30,70,109])K.quadro(t);
     const snap=()=>{root.updateWorldMatrix(true,true);const a=[];root.traverse(o=>a.push([...o.matrixWorld.elements,o.visible]));return JSON.stringify(a);};K.quadro(3);const a=snap();K.quadro(80);K.quadro(3);if(a!==snap())throw Error('Non-deterministic default animation');
     return {status:'READY',targets:nodes,model_keys:Object.keys(model).filter(k=>!k.startsWith('_')),actor_position:actorPosition,gestures,width:size.x,height:size.y,depth:size.z,floor_coverage:room.stats.floorCoverage,image:K.canvas.toDataURL('image/png')};
    },row);
    fs.writeFileSync(path.join(out,row.slug+'.png'),Buffer.from(data.image.split(',')[1],'base64'));delete data.image;
    result.push({...row,...data,errors});
   }catch(e){result.push({...row,status:'BLOCKED',error:e.message,errors});}
   finally{await page.close();}
   fs.writeFileSync(path.join(out,'profiles.json'),JSON.stringify(result,null,2));console.log(row.slug+' '+result.at(-1).status+' '+(result.at(-1).error||''));
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

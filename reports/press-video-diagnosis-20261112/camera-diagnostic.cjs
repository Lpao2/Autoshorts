const fs=require('fs'),path=require('path');const machine='/home/lpao/Desktop/maquina-preguica-3d',ep=machine+'/videos/original-837116e887362b9f83189ded',out=__dirname;
(async()=>{const {browser}=await require(machine+'/motor/navegador.js').abrir();try{
 const page=await browser.newPage({viewport:{width:1080,height:1920}});await page.route('**/*',r=>r.abort());
 const html=fs.readFileSync(machine+'/motor/render.js','utf8').match(/const PAGINA = `([\s\S]*?)`;/)[1];await page.setContent(html);
 const files=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(machine+'/motor/modelos').filter(f=>f.endsWith('.js')).sort().map(f=>'motor/modelos/'+f),'motor/bichos.js','motor/cenarios.js',...fs.readdirSync(machine+'/canal/pecas').filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
 for(const f of files)await page.addScriptTag({path:machine+'/'+f});await page.addScriptTag({path:ep+'/cena.js'});
 const tl=JSON.parse(fs.readFileSync(ep+'/timeline.json'));await page.evaluate(tl=>{K.init();K.preparar(tl);CENA.montar(tl);},tl);
 const data=await page.evaluate(()=>{K.quadro(8);const target=CENA.objetosNarrativos.cabecote,center=new THREE.Box3().setFromObject(target).getCenter(new THREE.Vector3()),direction=center.clone().sub(K.camera.position);const ray=new THREE.Raycaster(K.camera.position,direction.clone().normalize(),0,direction.length());
 const hits=ray.intersectObjects(K.scene.children,true).filter(h=>{for(let p=h.object;p;p=p.parent)if(!p.visible)return false;return !h.object.material?.transparent||h.object.material.opacity>.5;}).slice(0,4).map(h=>({name:h.object.name,ancestor:h.object.parent?.name,distance:h.distance}));
 const lights=[];K.scene.traverse(o=>{if(o.isLight)lights.push({type:o.type,name:o.name,intensity:o.intensity});});return {camera:K.camera.position.toArray(),target:center.toArray(),hits,lights};});
 fs.writeFileSync(out+'/camera-cause.json',JSON.stringify(data,null,2));console.log(JSON.stringify(data));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const machine='/home/lpao/Desktop/maquina-preguica-3d',out=path.resolve(process.argv[2]);
(async()=>{const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920}});await page.route('**/*',r=>r.abort());
 const source=fs.readFileSync(path.join(machine,'motor/render.js'),'utf8');await page.setContent(source.match(/const PAGINA = `([\s\S]*?)`;/)[1]);
 const files=['node_modules/three/build/three.min.js','motor/kit.js',...fs.readdirSync(path.join(machine,'canal/pecas')).filter(f=>f.endsWith('.js')).sort().map(f=>'canal/pecas/'+f)];
 for(const f of files)await page.addScriptTag({path:path.join(machine,f)});
 await page.addScriptTag({path:path.resolve(__dirname,'../../src/autoshorts/assets/subject-visibility.js')});
 const result=await page.evaluate(()=>{
  const tl={total:10,roteiro:{frases:[{plano:'base'},{plano:'motor'},{plano:'final'}],montagemGuiada:{version:1,components:[{id:'base',object_id:'base_real',cue:{plan:'base',word:'base'},duration:.8,offset:[0,.5,0],dependencies:[]},{id:'motor',object_id:'motor_real',cue:{plan:'motor',word:'motor'},duration:.8,offset:[.4,0,0],dependencies:['base']}],narrativeBeat:{kind:'humor'}}},frases:[{plano:'base',texto:'Uma base',inicio:0,fim:4,palavras:[{texto:'base',inicio:1,fim:1.4}]},{plano:'motor',texto:'O motor gira',inicio:4,fim:8,palavras:[{texto:'motor',inicio:5,fim:5.4}]},{plano:'final',texto:'Pronto',inicio:8,fim:10,palavras:[{texto:'Pronto',inicio:8,fim:8.5}]}]};
  K.init();K.preparar(tl);
  window.CENA={objetosNarrativos:{},montar(){
   const base=new THREE.Mesh(new THREE.BoxGeometry(1.8,.15,1),new THREE.MeshStandardMaterial({color:0x476876}));base.position.y=.075;
   const motor=new THREE.Group();motor.position.y=.45;
   const body=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.6,24),new THREE.MeshStandardMaterial({color:0xedac46}));body.rotation.z=Math.PI/2;motor.add(body);
   const rotor=new THREE.Mesh(new THREE.BoxGeometry(.1,.45,.1),new THREE.MeshStandardMaterial({color:0xf3f4ed}));rotor.position.x=.35;motor.add(rotor);
   K.scene.add(base,motor,new THREE.HemisphereLight(0xffffff,0x647082,2));this.objetosNarrativos={base_real:base,motor_real:motor};this.rotor=rotor;
  },cena(t){K.camera.position.set(3,2.8,5);K.camera.lookAt(0,.5,0);K.camera.updateMatrixWorld(true);const a=K.montagemGuiadaV1.mount();this.rotor.rotation.x=a.elapsed('motor',t)*3;}};
  CENA.montar();K.quadro(0);
  const initial=Object.values(CENA.objetosNarrativos).every(o=>!o.visible);
  K.quadro(1.4);const during=CENA.objetosNarrativos.base_real.position.y;
  K.quadro(7);const final=Object.values(CENA.objetosNarrativos).every(o=>o.visible);
  const a=K.montagemGuiadaV1.audit(K,K.montagemGuiadaV1.mount());
  return {initial,during,final,audit:a};
 });
 assert.equal(result.initial,true);assert.equal(result.final,true);assert.ok(result.during>.075);assert.equal(result.audit.passed,true);
 for(const t of [0,1.4,7]){await page.evaluate(t=>K.quadro(t),t);await page.screenshot({path:path.join(out,`runtime-${t}.png`)});}
 const visibility=await page.evaluate(()=>{
  K.quadro(7);const target=CENA.objetosNarrativos.motor_real;
  const measure=()=>AutoShortsSubjectVisibilityV1.measure(THREE,K.renderer,K.scene,K.camera,target);
  const lit=measure();const center=new THREE.Box3().setFromObject(target).getCenter(new THREE.Vector3());
  const wall=new THREE.Mesh(new THREE.BoxGeometry(6,6,.2),new THREE.MeshStandardMaterial({color:0x151b1d}));wall.position.copy(center).lerp(K.camera.position,.5);wall.lookAt(K.camera.position);K.scene.add(wall);wall.updateMatrixWorld(true);
  const blocked=measure();K.scene.remove(wall);
  const lights=[];K.scene.traverse(o=>{if(o.isLight){lights.push([o,o.intensity]);o.intensity=0;}});
  const unlit=measure();for(const [light,power]of lights)light.intensity=power;
  wall.geometry.dispose();wall.material.dispose();return {lit,blocked,unlit};
 });
 assert.equal(visibility.lit.passed,true);assert.equal(visibility.blocked.passed,false);assert.equal(visibility.unlit.passed,false);
 result.pixel_visibility=visibility;
 fs.writeFileSync(path.join(out,'browser-check.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({passed:true,records:result.audit.records.length}));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

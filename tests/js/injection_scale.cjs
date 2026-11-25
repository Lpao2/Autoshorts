// Real package, real Three.js geometry: unit size survives every animation state.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const K={scene:new T.Scene(),camera:new T.PerspectiveCamera(38,9/16,.1,100),
 mat:(color,opts)=>new T.MeshStandardMaterial({color,...opts}),malha:(g,m)=>new T.Mesh(g,m)};
vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),{window:{K,THREE:T},THREE:T});
const rig=K.MPInjecaoExtrusaoV1.criar();
const localSize=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.getSize(new T.Vector3()).multiply(o.scale);};
let maxFlow=0,maxDrop=0,maxHeater=0,maxIndicator=0;
const times=[...Array.from({length:121},(_,i)=>i/10),37.2,2.1,37.2];
function state(){return JSON.stringify(rig.injecao.barril.marcadores.map(o=>[o.visible,...o.position.toArray(),...o.scale.toArray()]));}
let repeat;
for(const t of times){
 rig.atualizar(t);
 for(const machine of [rig.injecao,rig.extrusao]){
  for(const o of machine.barril.marcadores){const size=localSize(o);const d=Math.max(...size.toArray());maxFlow=Math.max(maxFlow,d);assert.ok(d<=.111,'flow particle diameter exceeded 11.1 cm: '+d);}
  for(const o of machine.barril.heaters){const h=localSize(o).y;maxHeater=Math.max(maxHeater,h);assert.ok(h<=.151,'heater thickness lost its base dimension');}
 }
 for(const o of rig.injecao.gotas){const d=Math.max(...localSize(o).toArray());maxDrop=Math.max(maxDrop,d);assert.ok(d<=.081,'ejection drop lost its physical size');}
 for(const o of rig.ambiente.indicadores){const d=Math.max(...localSize(o).toArray());maxIndicator=Math.max(maxIndicator,d);assert.ok(d<=.112,'indicator became oversized');}
 rig.g.traverse(o=>{if(o.isMesh)o.onBeforeRender();});
 if(t===37.2){if(repeat)assert.equal(state(),repeat,'random seek must restore exact particle state');else repeat=state();}
}
const particle=rig.injecao.barril.marcadores[0];particle.scale.setScalar(20);
assert.throws(()=>particle.onBeforeRender(),/Physical dimension contract/,'render must reject oversized animation');
rig.atualizar(2);particle.onBeforeRender();
console.log(JSON.stringify({samples:times.length,max_flow_diameter_m:maxFlow,max_drop_diameter_m:maxDrop,max_heater_thickness_m:maxHeater,max_indicator_diameter_m:maxIndicator,oversized_rejected:true,random_seek:true}));
rig.dispose();

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const S=require('../../src/autoshorts/assets/spatial-layout.js').createAPI(T);
const E=require('../../src/autoshorts/assets/scene-environment.js').createAPI(T,()=>S);
function box(size,pos,parent){const m=new T.Mesh(new T.BoxGeometry(...size),new T.MeshStandardMaterial({color:0x80918f}));m.position.set(...pos);parent.add(m);return m;}
function fixture(mode='workshop'){
 const scene=new T.Scene(),source=new T.Group();scene.add(source);
 const floor=box([16,.26,8],[0,-.13,0],source);
 const machine=box([2,3,2],[-5,1.5,0],source);
 const actor=box([.6,1.8,.5],[-9,.9,2],scene);
 const room=E.create({scene,source,floor:source,subjects:[source],actors:{narrator:actor},mode});
 const spec={version:1,pairs:[{id:'machine',a:actor,b:machine}],supports:[]},cena={espaco:spec,cameraObstacles:[machine]};
 room.bind(cena);return {scene,source,floor,machine,actor,room,spec,cena};
}
const f=fixture();
assert.ok(f.actor.position.x<-8,'fixture recreates actor outside old 16m floor');
assert.deepEqual(E.groundIssues(f.spec,{actor:f.actor}),[],'extended real floor supports actor outside the original slab');
assert.ok(f.room.solids.length>=2,'workshop has depth and secondary storage');
const count=f.spec.supports.length;f.room.bind(f.cena);assert.equal(f.spec.supports.length,count,'binding is idempotent');
const camera=new T.PerspectiveCamera(36,9/16,.1,200);camera.position.set(-3,8,15);camera.lookAt(-5,1.5,0);camera.updateProjectionMatrix();
f.room.frame(camera);const pose=JSON.stringify([f.room.surface.object.position.toArray(),f.room.surface.object.scale.toArray(),f.room.stats.floorCoverage]);
assert.equal(f.room.stats.floorCoverage.length,4);assert.ok(f.room.stats.floorCoverage.every(x=>x.inside),'floor covers lower frame and caption region');
camera.position.set(8,5,10);camera.lookAt(0,1,0);f.room.frame(camera);
camera.position.set(-3,8,15);camera.lookAt(-5,1.5,0);f.room.frame(camera);
assert.equal(JSON.stringify([f.room.surface.object.position.toArray(),f.room.surface.object.scale.toArray(),f.room.stats.floorCoverage]),pose,'random seek does not accumulate floor growth');
f.actor.position.y+=.08;assert.equal(E.groundIssues(f.spec,{actor:f.actor})[0].kind,'actor_ground_unsupported','floating feet are rejected');
f.actor.position.y-=.08;f.actor.position.x=-200;assert.equal(E.groundIssues(f.spec,{actor:f.actor})[0].kind,'actor_ground_unsupported','outside finite floor is rejected');
assert.equal(E.groundIssues({supports:[]},{actor:f.actor})[0].kind,'actor_ground_missing');
f.spec.airborne=[{object:f.actor,start:2,end:3,reason:'Salto previsto na narrativa durante este intervalo.'}];
assert.deepEqual(E.groundIssues(f.spec,{actor:f.actor},{time:2.5,total:10}),[]);
assert.ok(E.groundIssues(f.spec,{actor:f.actor},{time:3.2,total:10}).length,'airborne exemption is bounded');
const outdoor=fixture('outdoor');assert.equal(outdoor.room.solids.length,0,'outdoor must not get industrial racks or walls');
assert.equal(outdoor.room.group.getObjectByName('floor-joints').visible,false);
let draws=0;const K={scene:outdoor.scene,espacoSeguro:S,camera,tc:1,tl:{total:10,roteiro:{espacoSeguro:{groundRequired:true,environmentRequired:true},ambienteAutoShorts:{compositionMode:'outdoor'}}},render(){draws++;}};
const CENA={atoresNarrativos:{narrator:outdoor.actor},objetosNarrativos:{},espaco:{version:1,pairs:[],supports:[]}};
vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/scene-environment.js'),'utf8'),{K,THREE:T,CENA});
assert.throws(()=>K.render(),/real narrative participants/,'missing real participants cannot be guessed');
CENA.objetosNarrativos={machine:outdoor.machine};K.render();assert.equal(draws,1,'runtime composes context automatically without editing the scene');
assert.equal(CENA.environmentLayout.solids.length,0);
assert.deepEqual(E.groundIssues(CENA.espaco,CENA.atoresNarrativos),[]);
outdoor.actor.position.y+=.1;assert.throws(()=>K.render(),/ground contact failed/,'floating actor blocks the actual render hook');assert.equal(draws,1);
const autoRoom=CENA.environmentLayout;
K.tl.roteiro.espacoSeguro={required:true};delete CENA.environmentLayout;K.render();assert.equal(draws,2,'legacy episodes are unchanged until opted in');
outdoor.actor.position.y-=.1;
K.tl.roteiro.ambienteAutoShorts={scenario:'custom',package:'K.MPPlantioV1'};
K.tl.roteiro.direcaoVisual={transitions:'continuous-v1'};
outdoor.actor.userData.casa={};outdoor.actor.position.y+=.2;
const registeredY=outdoor.actor.position.y;
K.render();assert.equal(draws,3,'modern resumed scenes use the same common adapter');
assert.match(outdoor.actor.parent.name,/ground-placement/,'registered actor pose is preserved by moving its new parent');
assert.equal(outdoor.actor.position.y,registeredY,'registered local pose is not overwritten');
assert.deepEqual(E.groundIssues(CENA.espaco,CENA.atoresNarrativos),[]);
assert.equal(E.modeFor('K.MPInjecaoExtrusaoV1'),'workshop');assert.equal(E.modeFor('K.MPIrrigacaoV1'),'outdoor');assert.equal(E.modeFor('K.MPUnknownV1'),'studio');
const bad=new T.Scene();box([2,.1,2],[0,3,0],bad);
assert.throws(()=>E.create({scene:bad,source:bad,actors:{actor:f.actor}}),/No measured/,'missing physical ground is blocked');
const lifted=new T.Scene(),ground=box([8,.2,8],[0,-.1,0],lifted),platform=box([2,.2,2],[0,2.9,0],lifted);
const liftedActor=box([.6,1.8,.5],[0,3.9,0],lifted);
const realSupport={object:liftedActor,surface:{object:platform,area:[-1,-1,1,1],y:.1}};
const liftedRoom=E.create({scene:lifted,source:lifted,floor:ground,actors:{actor:liftedActor},existingSupports:[realSupport],mode:'studio'});
assert.equal(liftedActor.position.y,3.9,'valid raised-platform contact must not be snapped to ground');
assert.equal(liftedRoom.supports.length,0,'preserve valid scene support instead of adding a contradictory floor support');
assert.deepEqual(E.groundIssues({supports:[realSupport]},{actor:liftedActor}),[]);
liftedRoom.dispose();
function runtimeStart(first){
 const scene=new T.Scene(),floor=box([16,.2,8],[0,-.1,0],scene),machine=box([2,3,2],[-5,1.5,0],scene),actor=box([.6,1.8,.5],[-9,.9,2],scene);
 const K={scene,espacoSeguro:S,camera,tc:0,tl:{total:60,roteiro:{espacoSeguro:{required:true},ambienteAutoShorts:{scenario:'custom',package:'K.MPPlantioV1'},direcaoVisual:{transitions:'continuous-v1'}}},render(){},quadro(t){this.tc=t;actor.position.x=-9+t*.05;this.render();}};
 const CENA={atoresNarrativos:{actor},objetosNarrativos:{machine},espaco:{version:1,pairs:[],supports:[]}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/scene-environment.js'),'utf8'),{K,THREE:T,CENA});
 K.quadro(first);K.quadro(40);
 const result=JSON.stringify([CENA.environmentLayout.surface.object.scale.toArray(),CENA.environmentLayout.surface.object.position.toArray()]);
 CENA.environmentLayout.dispose();return result;
}
assert.equal(runtimeStart(0),runtimeStart(40),'first requested timestamp must not change layout geometry');
CENA.environmentLayout.dispose();autoRoom.dispose();outdoor.room.dispose();f.room.dispose();
console.log('Measured floor extension, contact, off-floor/airborne cases, lower-frame coverage, random seek and mode-specific backgrounds passed');
// Future contextual sky is deterministic, reusable, and does not change supports.
{
 const api=require('../../src/autoshorts/assets/scene-environment.js').createAPI(T,()=>S,()=>({background:'contextual-v2'}));
 const sc=new T.Scene(),base=new T.Box3(new T.Vector3(-3,0,-3),new T.Vector3(3,3,3));
 const day=api.skyBackdrop(sc,base,'day');
 assert.equal(day.group.children.filter(x=>x.name.startsWith('distant-cloud')).length,8);
 const night=api.skyBackdrop(sc,base,'night');
 assert.equal(night.group.getObjectByName('distant-stars').geometry.attributes.position.count,96);
 assert.equal(night.group.getObjectByName('distant-cloud-0'),undefined,'no day clouds in night mode');
 const before=JSON.stringify(day.group.children.map(o=>o.position.toArray()));
 day.group.updateMatrixWorld(true);assert.equal(JSON.stringify(day.group.children.map(o=>o.position.toArray())),before);
 day.dispose();night.dispose();assert.equal(sc.children.length,0,'sky resources removable without touching scene');
 assert.throws(()=>api.skyBackdrop(sc,base,'random'),/Unknown/);
}

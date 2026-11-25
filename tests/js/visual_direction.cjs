const assert=require('node:assert/strict');
const T=require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const V=require('../../src/autoshorts/assets/visual-direction.js').createAPI(T);
const camera=new T.PerspectiveCamera(40,1080/1920,.1,100);
const actor=new T.Mesh(new T.BoxGeometry(.7,1.8,.4));actor.position.set(-2.3,.9,.38);
const machine=new T.Mesh(new T.BoxGeometry(1.4,.7,.5));machine.position.set(0,1.5,0);
const rect=[.06,.27,.94,.83];
function check(result){for(const [x,y]of result.screen_bounds){assert.ok(x>=rect[0]-1e-7&&x<=rect[2]+1e-7);assert.ok(y>=rect[1]-1e-7&&y<=rect[3]+1e-7);}}
for(const direction of [[0,.2,1],[.8,.2,1],[-.5,.2,1]])check(V.fitCamera(camera,[actor,machine],{direction,rect}));
const before=V.fitCamera(camera,[actor,machine],{rect});V.fitCamera(camera,[machine]);const again=V.fitCamera(camera,[actor,machine],{rect});assert.deepEqual(before,again);
assert.throws(()=>V.fitCamera(camera,[actor],{direction:[0,1,0]}),/parallel/);
assert.throws(()=>V.fitCamera(camera,[actor],{rect:[.8,0,.2,1]}),/rectangle/);
assert.throws(()=>V.fitCamera(camera,[actor],{maxDistance:1}),/maximum/);
assert.throws(()=>V.fitCamera(camera,[]),/subjects/);
const scene=new T.Scene();const rig={key:new T.DirectionalLight(),fill:new T.DirectionalLight(),rim:new T.DirectionalLight(),ambient:new T.HemisphereLight(),renderer:{}};
rig.key.castShadow=true;scene.add(rig.key,rig.fill,rig.rim,rig.ambient);const count=scene.children.length;
for(let i=0;i<20;i++){const r=V.applyLights(rig,i%2?'depth':'soft');assert.equal(r.shadow_lights,1);assert.equal(scene.children.length,count);}
assert.equal(V.applyLights(rig,'depth').preset,'depth');assert.equal(rig.fill.intensity,.8);assert.equal(rig.renderer.toneMappingExposure,1);
assert.throws(()=>V.applyLights(rig,'unknown'),/Unknown/);
console.log('Camera fit and lighting regression scenarios passed');
// A fixed envelope decouples camera pose from actor movement and supports random access.
const envelope=V.frameBounds([actor,machine],{padding:[.2,.1,.1]});
V.fitCamera(camera,[envelope]);const fixed=camera.position.clone();actor.rotation.z=.5;actor.position.y+=.05;
V.fitCamera(camera,[envelope]);assert.ok(camera.position.distanceTo(fixed)<1e-10);
// Test the real render hook at the draw call (the kit restores its quaternion afterwards).
const vm=require('node:vm'),fs=require('node:fs');
let drawn;
const fixture={camera:new T.PerspectiveCamera(),redondo:true,tl:{roteiro:{direcaoVisual:{cameraMotion:'steady'}}},
  renderer:{render(s,c){drawn=c.quaternion.clone();}},
  render(){const q=this.camera.quaternion.clone();this.camera.rotateX(.01);this.renderer.render(null,this.camera);this.camera.quaternion.copy(q);}};
const draw=fixture.renderer.render;
vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/visual-direction.js'),'utf8'),{K:fixture,THREE:T});
fixture.render();assert.ok(drawn.angleTo(new T.Quaternion())<1e-10);assert.equal(fixture.redondo,true);assert.equal(fixture.renderer.render,draw);
fixture.tl.roteiro={};fixture.render();assert.ok(drawn.angleTo(new T.Quaternion())>.009,'legacy keeps old motion');
fixture.tl.roteiro={direcaoVisual:{cameraMotion:'steady'}};
const boom=()=>{throw Error('draw failure')};fixture.renderer.render=boom;assert.throws(()=>fixture.render(),/draw failure/);assert.equal(fixture.renderer.render,boom,'hook restored after error');
// Continuous approaches share exact endpoints, do not overshoot and are seek deterministic.
const poseA=V.planPose(camera,[envelope],{rect});const poseB=V.planPose(camera,[machine],{rect});
V.transition(camera,poseA,poseB,0);assert.deepEqual(camera.position.toArray(),poseA.position);
V.transition(camera,poseA,poseB,1);assert.ok(camera.position.distanceTo(new T.Vector3(...poseB.position))<1e-10);
const coordinates=[];for(let i=0;i<=100;i++){V.transition(camera,poseA,poseB,i/100);coordinates.push(camera.position.toArray());}
for(let axis=0;axis<3;axis++){
 const low=Math.min(poseA.position[axis],poseB.position[axis]),high=Math.max(poseA.position[axis],poseB.position[axis]);
 assert.ok(coordinates.every(p=>p[axis]>=low-1e-9&&p[axis]<=high+1e-9));
}
V.transition(camera,poseA,poseB,.4);const sought=camera.matrixWorld.clone();V.transition(camera,poseA,poseB,.9);V.transition(camera,poseA,poseB,.4);assert.deepEqual(camera.matrixWorld.elements,sought.elements);
V.transition(camera,poseA,poseB,-1);assert.deepEqual(camera.position.toArray(),poseA.position);
assert.throws(()=>V.transition(camera,poseA,poseB,NaN),/Invalid/);
// Persistent actors are not teleported away at a continuous close; explicit cuts are supported.
const protagonist=new T.Group();protagonist.visible=false;
assert.equal(V.keepActors({hero:protagonist},undefined,10).length,0);assert.equal(protagonist.visible,true);
const lifecycle={version:1,actors:{hero:{mode:'cuts',initialVisible:true,changes:[{at:10,visible:false}]}}};
const cuts=[{time:10,reason:'A montagem troca de local e deixa o ator na oficina anterior.'}];
V.keepActors({hero:protagonist},lifecycle,11,cuts);assert.equal(protagonist.visible,false);
V.keepActors({hero:protagonist},lifecycle,9,cuts);assert.equal(protagonist.visible,true,'lifecycle seek is deterministic');
assert.equal(V.keepActors({hero:protagonist},lifecycle,11,[])[0].kind,'actor_continuity_contract');
const hiddenStage=new T.Group();hiddenStage.visible=false;hiddenStage.add(protagonist);assert.equal(V.keepActors({hero:protagonist},undefined,10)[0].kind,'actor_continuity_hidden_parent');
const physicalActor=new T.Group();new T.Scene().add(physicalActor);physicalActor.visible=false;
const physicalFixture={tc:2,tl:{roteiro:{direcaoVisual:{actorContinuity:'physical'}}},render(){},camera:new T.PerspectiveCamera()};
vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/visual-direction.js'),'utf8'),{K:physicalFixture,THREE:T,CENA:{atoresNarrativos:{hero:physicalActor}}});
physicalFixture.render();assert.equal(physicalActor.visible,true,'production hook repairs legacy hiding even without steady camera');
const nativeActor=new T.Group();new T.Scene().add(nativeActor);nativeActor.visible=false;physicalFixture.bonecos=[{g:nativeActor}];physicalFixture.render();assert.equal(nativeActor.visible,true,'native kit actors also persist');
// A modest shared zoom must never accumulate or cut the measured actors/props.
const zoomCamera=new T.PerspectiveCamera(40,9/16,.1,100);
zoomCamera.position.set(0,2,10);zoomCamera.lookAt(0,1,0);
const zoomSubject=new T.Mesh(new T.BoxGeometry(1,1.8,.5));zoomSubject.position.y=.9;
assert.equal(V.tighten(zoomCamera,[zoomSubject],1.10),1.10);
assert.equal(V.tighten(zoomCamera,[zoomSubject],1.10),1.10,'zoom does not accumulate');
zoomSubject.scale.x=7;
const safeZoom=V.tighten(zoomCamera,[zoomSubject],1.10);
assert.ok(safeZoom>=1&&safeZoom<=1.10);
assert.throws(()=>V.tighten(zoomCamera,[zoomSubject],2),/framing zoom/);
// Portrait correction lowers high content in the frame, bounded by the existing safe area.
const portraitCamera=new T.PerspectiveCamera(40,9/16,.1,100);
portraitCamera.position.set(0,1,8);portraitCamera.lookAt(0,1,0);portraitCamera.updateMatrixWorld(true);
const portraitSubject=new T.Mesh(new T.BoxGeometry(.8,1.6,.4));portraitSubject.position.y=1.2;
const authoredPosition=portraitCamera.position.clone(),authoredQuaternion=portraitCamera.quaternion.clone();
const beforePortrait=portraitSubject.position.clone().project(portraitCamera).y;
const bias=V.portraitBias(portraitCamera,[portraitSubject]);
assert.ok(bias.strength>0&&bias.strength<=1);
assert.ok(portraitCamera.position.y>authoredPosition.y,'small upward pedestal');
assert.ok(portraitSubject.position.clone().project(portraitCamera).y<beforePortrait,'subject moves toward lower vertical center');
const biased=portraitCamera.matrixWorld.clone();
portraitCamera.position.copy(authoredPosition);portraitCamera.quaternion.copy(authoredQuaternion);
V.portraitBias(portraitCamera,[portraitSubject]);assert.deepEqual(portraitCamera.matrixWorld.elements,biased.elements,'same absolute pose gives same framing');
assert.throws(()=>V.portraitBias(portraitCamera,[portraitSubject],{pitchDegrees:20}),/portrait bias/);
// Verify the actual runtime draw is corrected but authored paths never accumulate offsets.
const runtimeCamera=new T.PerspectiveCamera(40,9/16,.1,100);runtimeCamera.position.copy(authoredPosition);runtimeCamera.quaternion.copy(authoredQuaternion);
const positions=[];const runtimeFixture={camera:runtimeCamera,quadro(){},
 tl:{roteiro:{direcaoVisual:{cameraMotion:'steady',transitions:'continuous-v1'},ambienteAutoShorts:{scenario:'custom'}}},
 renderer:{render(s,c){positions.push(c.position.toArray());}},render(){this.renderer.render(null,this.camera);}};
vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/visual-direction.js'),'utf8'),{K:runtimeFixture,THREE:T,CENA:{objetosNarrativos:{part:portraitSubject}}});
runtimeFixture.render();runtimeFixture.render();assert.deepEqual(positions[0],positions[1]);
assert.deepEqual(runtimeCamera.position.toArray(),authoredPosition.toArray(),'draw restores authored path');
assert.deepEqual(runtimeCamera.quaternion.toArray(),authoredQuaternion.toArray(),'draw restores authored orientation');
runtimeFixture.renderer.render=()=>{throw Error('portrait draw failure')};
assert.throws(()=>runtimeFixture.render(),/portrait draw failure/);
assert.deepEqual(runtimeCamera.position.toArray(),authoredPosition.toArray(),'exception also restores path');
// Production composition happens before pose interpolation, against a fixed shot envelope.
const productionV=require('../../src/autoshorts/assets/visual-direction.js').createAPI(T,()=>({framingZoom:1.10}));
const shotEnvelope=new T.Box3(new T.Vector3(-1,0,-.3),new T.Vector3(1,2,.3));
const composedCamera=new T.PerspectiveCamera(38,9/16,.1,100);
const options={direction:[.05,.13,1],rect:[.065,.25,.935,.585],fov:38};
productionV.fitCamera(composedCamera,[shotEnvelope],options);const composedPose=productionV.planPose(composedCamera,[shotEnvelope],options);
assert.equal(composedCamera.zoom,1,'zoom is represented in the planned FOV');
assert.equal(productionV.stats.composition,'fixed-envelope-v2');
const originalBox=shotEnvelope.clone();
zoomSubject.position.y=20;zoomSubject.scale.set(10,10,10);
productionV.fitCamera(composedCamera,[shotEnvelope],options);
assert.deepEqual(composedCamera.position.toArray(),composedPose.position,'animated props do not move an immutable shot envelope');
assert.deepEqual(shotEnvelope.min.toArray(),originalBox.min.toArray());
productionV.transition(composedCamera,composedPose,composedPose,.5);
assert.equal(composedCamera.fov,composedPose.fov,'continuity interpolates the actual composed FOV');
// Explanation presets offer a measured elevated view instead of a mandatory front.
{
 const c=new T.PerspectiveCamera(40,9/16,.1,200);
 const b=new T.Box3(new T.Vector3(-1,0,-1),new T.Vector3(1,2,1));
 const upper=V.explainPose(c,[b],{view:'overhead'});
 const front=V.explainPose(c,[b],{view:'front'});
 assert.ok(upper.position[1]>front.position[1],'elevated pose reveals plan geometry');
 assert.throws(()=>V.explainPose(c,[b],{view:'random'}),/Unknown/);
}

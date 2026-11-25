const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const machine='/home/lpao/Desktop/maquina-preguica-3d';
const T=require(machine+'/node_modules/three/build/three.cjs');
const A=require('../../src/autoshorts/assets/actor-direction.js').createAPI(T);
const window={K:{},THREE:T};
for(const name of ['mp-atores-nucleo-v1.js','mp-mecanica-manutencao-v1.js'])vm.runInNewContext(fs.readFileSync(machine+'/canal/pecas/'+name,'utf8'),{window,console});
const actor=window.K.MPMecanicaManutencaoV1.criar({posicao:[-2.4,0,.38],rotacaoY:.63});
const scene=new T.Scene();scene.add(actor.g);
const target=new T.Mesh(new T.BoxGeometry(.2,.2,.2));target.position.set(0,1.5,0);scene.add(target);
const definition={id:'show',start:1,duration:2,action:'apontar',intensity:.7,target,targetMode:'direction'};
const track=A.create({actor,beats:[definition,{id:'react',start:4,duration:2,action:'explicar',intensity:.7}]});
assert.equal(track.apply(.5).action,'repouso');assert.equal(track.apply(2).action,'apontar');
const pose=()=>JSON.stringify(Object.values(actor.juntas).map(j=>j.quaternion.toArray()));
const first=pose();track.apply(5);track.apply(2);assert.equal(pose(),first,'absolute seek does not inherit prior torso pose');
assert.deepEqual(actor.g.position.toArray(),[-2.4,0,.38]);
assert.throws(()=>A.create({actor,beats:[definition,{...definition,id:'other'}]}),/overlap/);
assert.throws(()=>A.create({actor,beats:[definition,definition]}),/Unique/);
assert.throws(()=>A.create({actor,beats:[{...definition,action:'walk'}]}),/Unsupported/);
assert.throws(()=>A.create({actor,beats:[{...definition,action:'testar_controle'}]}),/never contact/);
assert.throws(()=>A.create({actor,beats:[{...definition,intensity:.99}]}),/intensity/);
assert.throws(()=>A.create({actor,beats:[{...definition,duration:13}]}),/time/);
assert.throws(()=>track.apply(NaN),/time/);
const call=actor.atuar;let aim;
actor.atuar=function(a,t,o){aim=o.alvo.clone();return call(a,t,o)};
track.apply(2);actor.restaurarPose();actor.g.updateWorldMatrix(true,true);
const shoulder=actor.ancoras.ombroD.getWorldPosition(new T.Vector3());
assert.ok(Math.abs(aim.distanceTo(shoulder)-1.1)<1e-9);
assert.ok(aim.clone().sub(shoulder).normalize().angleTo(target.position.clone().sub(shoulder).normalize())<1e-7);
actor.atuar=call;
const cam=new T.PerspectiveCamera(40,1080/1920,.1,100);cam.position.set(0,2,10);cam.lookAt(-1,1,0);
const samples=[];for(const t of [1.01,1.4,2,2.9]){track.apply(t);samples.push(A.sample({hero:actor},cam));}
assert.ok(A.evidence(samples).passed,'real shoulder and elbow movement measured');
assert.ok(!A.evidence([samples[1],samples[1]]).passed,'held pose is not acting variation');
actor.g.visible=false;assert.deepEqual(A.sample({hero:actor},cam),{});
actor.g.visible=true;actor.g.position.x=100;assert.deepEqual(A.sample({hero:actor},cam),{},'offscreen rig cannot satisfy acting');
actor.g.position.x=-2.4;scene.remove(actor.g);assert.deepEqual(A.sample({hero:actor},cam),{},'detached rig cannot satisfy acting');
assert.throws(()=>A.evidence([{fake:[NaN,0,0,1]}]),/Invalid/);
console.log('Acting capabilities, limits, direction, seek, physical transforms and real articulation passed');
// A target used only for gaze must not trigger another model call; contacts stay strict.
scene.add(actor.g);
for(const action of ['curiosidade','observar','descoberta','explicar','localizar_defeito']){
 const normalized=A.create({actor,beats:[{...definition,action}]});
 assert.equal(normalized.beats[0].targetMode,'actual');
 assert.deepEqual(normalized.adjustments,[{beat:'show',kind:'gaze_target_mode',from:'direction',to:'actual'}]);
 assert.equal(normalized.apply(2).action,action);
}
assert.throws(()=>A.create({actor,beats:[{...definition,action:'remover_cobertura'}]}),/never contact/);
// Nonhuman joint names and nested limbs are measured without borrowing mechanism nodes.
const animalRoot=new T.Group(),neck=new T.Group(),knee=new T.Group(),foreign=new T.Group();
animalRoot.add(neck,knee,new T.Mesh(new T.BoxGeometry(.6,.8,1)));scene.add(animalRoot,foreign);
const animal={g:animalRoot,juntas:{pescoco:neck,pernas:{FE:{joelho:knee}},foreign}};
const animalSamples=[];for(const angle of [0,.1,.3]){neck.rotation.y=angle;knee.rotation.x=angle/2;animalRoot.updateMatrixWorld(true);animalSamples.push(A.sample({animal},cam));}
assert.ok(A.evidence(animalSamples).passed);
assert.ok(Object.keys(animalSamples[0]).some(k=>k.includes('joelho')));
assert.ok(!Object.keys(animalSamples[0]).some(k=>k.includes('foreign')));
// The real farmer and operator reject targets behind their +Z-facing shoulder.
for(const [file,namespace]of [['mp-agricultor-v1.js','MPAgricultorV1'],['mp-operadora-industrial-v1.js','MPOperadoraIndustrialV1']]){
 vm.runInNewContext(fs.readFileSync(machine+'/canal/pecas/'+file,'utf8'),{window,console});
 const rig=window.K[namespace].criar({posicao:[0,0,0],rotacaoY:0});scene.add(rig.g);
 const behind=new T.Vector3(2,2,-5),bodyTrack=A.create({actor:rig,beats:[{id:'behind',start:1,duration:2,action:'apontar',intensity:.7,target:behind}]});
 assert.ok(bodyTrack.adjustments.some(a=>a.kind==='directional_body_orientation'));
 bodyTrack.apply(2);const q=rig.g.quaternion.clone(),pos=rig.g.position.clone();
 bodyTrack.apply(5);bodyTrack.apply(2);assert.ok(q.angleTo(rig.g.quaternion)<1e-9);assert.ok(pos.distanceTo(rig.g.position)<1e-10);
 const raw=A.create({actor:rig,facing:'preserve',beats:[{id:'contact',start:1,duration:2,action:'apontar',targetMode:'actual',target:[100,0,0]}]});
 assert.throws(()=>raw.apply(2),/alcance gestual/,'literal reach constraints remain strict');
}
// Future presentation: a pointing cue must not leave the guide turned away forever.
{
 const api=require('../../src/autoshorts/assets/actor-direction.js').createAPI(T,()=>({actorFacing:'presentation-v1'}));
 const rig=window.K.MPMecanicaManutencaoV1.criar({posicao:[0,0,0],rotacaoY:0});scene.add(rig.g);
 const plan=api.create({actor:rig,beats:[{id:'indicate',start:2,duration:2,action:'apontar',intensity:.7,target:[0,1.5,-3],targetMode:'direction'}]});
 plan.apply(0);assert.equal(rig.g.rotation.y,0,'opening retains authored presentation');
 plan.apply(3);assert.ok(Math.abs(rig.g.rotation.y)>2,'real pointing faces the target');
 plan.apply(6);assert.ok(Math.abs(rig.g.rotation.y)<1e-9,'guide returns to audience after gesture');
 plan.apply(1.6);const yaw=rig.g.rotation.y;plan.apply(10);plan.apply(1.6);assert.equal(rig.g.rotation.y,yaw,'turn deterministic on seek');
 plan.apply(1.999);const before=rig.g.rotation.y;plan.apply(2.001);assert.ok(Math.abs(rig.g.rotation.y-before)<1e-5,'no snap at gesture start');
 plan.apply(4.399);const returning=rig.g.rotation.y;plan.apply(4.401);assert.ok(Math.abs(rig.g.rotation.y-returning)<.03,'smooth return');
 assert.deepEqual(rig.g.position.toArray(),[0,0,0]);
}
// v2 derives the initial facing from a fixed audience anchor, not an arbitrary yaw.
{
 const api=require('../../src/autoshorts/assets/actor-direction.js').createAPI(T,()=>({actorFacing:'presentation-v2'}));
 const rig=window.K.MPMecanicaManutencaoV1.criar({posicao:[0,0,0],rotacaoY:Math.PI});scene.add(rig.g);
 assert.throws(()=>api.create({actor:rig,beats:[]}),/fixed audience/);
 const plan=api.create({actor:rig,presentationTarget:[0,2,10],beats:[]});
 plan.apply(0);assert.equal(rig.g.rotation.y,0,'wrong original yaw is corrected before gestures/envelopes');
 rig.g.rotation.y=Math.PI;plan.apply(5);assert.equal(rig.g.rotation.y,0,'presentation independent of previous frame');
}
{
 const cam=new T.PerspectiveCamera(45,9/16,.1,100);cam.position.set(0,2,10);cam.lookAt(0,1,0);cam.updateProjectionMatrix();
 const rig=window.K.MPMecanicaManutencaoV1.criar({posicao:[0,0,0],rotacaoY:0});scene.add(rig.g);
 assert.equal(A.audienceFacing({guide:rig},cam)[0].front_or_three_quarter,true);
 rig.g.rotation.y=Math.PI;assert.equal(A.audienceFacing({guide:rig},cam)[0].front_or_three_quarter,false);
 rig.g.visible=false;assert.equal(A.audienceFacing({guide:rig},cam).length,0);
}

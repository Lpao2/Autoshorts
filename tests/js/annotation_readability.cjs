const assert=require('node:assert/strict');
const T=require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const api=require('../../src/autoshorts/assets/annotation-readability.js').createAPI(T);
const camera=new T.PerspectiveCamera(38,9/16,.1,100);camera.position.set(0,2,8);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
const arrow=new T.ArrowHelper(new T.Vector3(0,-1,0),new T.Vector3(0,2,0),.7,0xff5533,.035,.014);
const origin=arrow.position.clone(),rotation=arrow.quaternion.clone();
const first=api.enhance(arrow,camera);assert.ok(first.headWidth>.014*1.8);assert.ok(first.shaftDiameter>.01);
assert.equal(arrow.cone.position.y,.7);assert.ok(origin.equals(arrow.position));assert.ok(rotation.equals(arrow.quaternion));
for(let i=0;i<30;i++)assert.deepEqual(api.enhance(arrow,camera),first);
arrow.setLength(.4,.02,.01);assert.equal(api.enhance(arrow,camera).length,.4);
assert.equal(arrow.children.length,4);arrow.userData.mpArrowReadability=false;assert.equal(api.enhance(arrow,camera),null);
console.log('Readable arrows preserve endpoints/direction and never accumulate scale');

// Tiny optical vectors must retain their physical height without losing the
// minimum glyph width to a proportional cap.
const tiny=new T.ArrowHelper(new T.Vector3(0,1,0),new T.Vector3(),.025,0xffbb33,.006,.004);
const readable=api.enhance(tiny,camera);
assert.equal(readable.length,.025);
assert.ok(readable.headWidth>.025*.45);
assert.ok(readable.shaftDiameter>.025*.13);

const force=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),.7,0xffaa22,.2,.15);
const initial=api.enhance(force,camera,1920,2),later=api.enhance(force,camera,1920,2.3);
assert.notEqual(initial.markerY,later.markerY);assert.equal(initial.length,later.length);
assert.deepEqual(api.enhance(force,camera,1920,2),initial);
force.userData.annotationKind='optical-image';assert.equal(api.enhance(force,camera,1920,3).motion,false);
const enabled=require('../../src/autoshorts/assets/annotation-readability.js').enabled;
assert.equal(enabled({transitions:'continuous-v1'}),true);
assert.equal(enabled({annotations:'legacy',transitions:'continuous-v1'}),false);
// Native K.seta also receives the same thick, animated glyph in future scenes.
const vm=require('node:vm'),fs=require('node:fs');let legacyCalls=0;
const kit={tl:{roteiro:{direcaoVisual:{transitions:'continuous-v1'}}},scene:new T.Scene(),camera,canvas:{height:1920},tc:2,cores:{vermelho:0xff0000},componente:x=>x,render(){},seta(){legacyCalls++;return 'legacy';}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../../src/autoshorts/assets/annotation-readability.js'),'utf8'),{window:{K:kit,THREE:T}});
const controller=kit.seta();controller.em([0,0,0],[1,0,0],.5,1);kit.render();
assert.equal(kit.scene.children[0].type,'ArrowHelper');assert.ok(kit.scene.children[0].getObjectByName('annotation-readable-shaft'));
controller.esconder();assert.equal(kit.scene.children[0].visible,false);
kit.tl.roteiro.direcaoVisual.annotations='legacy';assert.equal(kit.seta(),'legacy');assert.equal(legacyCalls,1);

force.userData.annotationKind='force';api.enhance(force,camera,1920,2);
const physical=api.motionSignature(force);api.enhance(force,camera,1920,2.3);
assert.equal(api.motionSignature(force),physical,'glyph flow must not pass physical motion QA');
force.position.x+=.1;assert.notEqual(api.motionSignature(force),physical);

// Approved glyph revision: exactly 20% less thickness/head, same vector.
const scaled=new T.ArrowHelper(new T.Vector3(0,1,0),new T.Vector3(),1,0xffaa22,.2,.15);
const dimensions=api.enhance(scaled,camera,1920,0);
const pixel=2*camera.position.distanceTo(scaled.getWorldPosition(new T.Vector3()))*Math.tan(camera.fov*Math.PI/360)/1920;
const oldWidth=Math.min(.95,Math.max(.15*2.8,60*pixel));
const oldHead=Math.min(.42,Math.max(.2*1.5,32*pixel));
const oldRadius=Math.min(.14,Math.max(oldWidth*.14,10*pixel));
assert.ok(Math.abs(dimensions.headWidth-oldWidth*.8)<1e-9);
assert.ok(Math.abs(dimensions.headLength-oldHead*.8)<1e-9);
assert.ok(Math.abs(dimensions.shaftDiameter-oldRadius*2*.8)<1e-9);
assert.equal(dimensions.length,1);

const assert=require('node:assert/strict');
const T=require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const {guard}=require('../../src/autoshorts/assets/physical-dimensions.js');
for(const method of ['set','setScalar','fromArray','copy']){
  const mesh=guard(new T.Mesh(new T.SphereGeometry(1)));
  if(method==='set')mesh.scale.set(.065,.065,.026);
  if(method==='setScalar')mesh.scale.setScalar(.065);
  if(method==='fromArray')mesh.scale.fromArray([.065,.065,.026]);
  if(method==='copy')mesh.scale.copy(new T.Vector3(.065,.065,.026));
  const base=mesh.scale.clone();mesh.scale.multiplyScalar(.95);mesh.onBeforeRender();
  const parent=new T.Group();parent.scale.setScalar(3);parent.add(mesh);mesh.onBeforeRender();
  mesh.scale.setScalar(.9);assert.throws(()=>mesh.onBeforeRender(),/Physical dimension contract/);
  mesh.scale.copy(base);mesh.onBeforeRender();
  assert.deepEqual(mesh.userData.mpPrimitiveScaleGuard.base,base.toArray());
}
const intentionallyGrowing=guard(new T.Mesh(new T.SphereGeometry(1)));
intentionallyGrowing.scale.setScalar(.05);intentionallyGrowing.scale.setScalar(.8);
intentionallyGrowing.userData.mpAllowScaleGrowth={maxFactor:20,reason:'A narração demonstra a expansão física de um balão.'};
intentionallyGrowing.onBeforeRender();
intentionallyGrowing.userData.mpAllowScaleGrowth.reason='ignore';
assert.throws(()=>intentionallyGrowing.onBeforeRender(),/Physical dimension contract/);
const baked=guard(new T.Mesh(new T.SphereGeometry(1).scale(.04,.04,.04)));
assert.equal(baked.userData.mpPrimitiveScaleGuard,undefined,'already physical geometry does not need a unit-scale guard');
baked.scale.setScalar(.05);baked.scale.setScalar(1);baked.onBeforeRender();
console.log('Physical primitive dimensions protected without restricting package placement scale');

// Detect unit primitive animation replacing authored centimetre dimensions; never clamp content.
(function(root){
'use strict';
function guard(mesh){
  const p=mesh?.geometry?.parameters;
  const unit=p&&(p.radius===1||(p.width===1&&p.height===1&&p.depth===1));
  if(!unit||mesh.userData.mpPrimitiveScaleGuard)return mesh;
  // Three.js retains constructor parameters after geometry.scale(). Already baked
  // centimetre geometry must not be mistaken for a unit primitive.
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  const box=mesh.geometry.boundingBox,expected=p.radius===1?2:1;
  const dimensions=['x','y','z'].map(axis=>box.max[axis]-box.min[axis]);
  if(dimensions.some(n=>n<expected*.85||n>expected*1.05))return mesh;
  mesh.userData.mpPrimitiveScaleGuard={version:1,base:null};
  const state=mesh.userData.mpPrimitiveScaleGuard;
  for(const method of ['set','setScalar','fromArray','copy']){
    const original=mesh.scale[method];
    mesh.scale[method]=function(...args){
      const result=original.apply(this,args),values=this.toArray().map(Math.abs);
      if(!state.base&&values.every(n=>Number.isFinite(n)&&n>1e-5)&&Math.max(...values)<=.2)state.base=this.toArray();
      return result;
    };
  }
  const draw=mesh.onBeforeRender;
  mesh.onBeforeRender=function(...args){
    if(state.base){
      const permission=mesh.userData.mpAllowScaleGrowth;
      const limit=permission&&Number.isFinite(permission.maxFactor)&&permission.maxFactor>=1&&permission.maxFactor<=1000&&typeof permission.reason==='string'&&permission.reason.trim().length>=20?permission.maxFactor:4;
      for(let i=0;i<3;i++){
        const actual=Math.abs(mesh.scale.getComponent(i)),base=Math.abs(state.base[i]);
        if(!Number.isFinite(actual)||(actual>.25&&actual>base*limit+1e-8))throw Error('Physical dimension contract: '+(mesh.name||mesh.geometry.type)+' replaced centimetre dimensions on axis '+i+' ('+base+' -> '+actual+'). Preserve base scale before animation.');
      }
    }
    return draw?.apply(this,args);
  };
  return mesh;
}
if(typeof module!=='undefined')module.exports={guard};
if(root.K){
  const K=root.K,create=K.malha;
  K.malha=function(...args){
    const mesh=create.apply(this,args);
    return K.tl?.roteiro?.direcaoVisual?.transitions==='continuous-v1'?guard(mesh):mesh;
  };
}
})(typeof window==='undefined'?globalThis:window);

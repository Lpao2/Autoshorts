/* Reuse the library ATM's real note/roller/sensor animation in visible blocks. */
;(function(){'use strict';
const cfg=__ATM_CONFIG__,mount=CENA.montar;let blocks=[];
CENA.montar=function(timeline){
 blocks=[];let current;
 cfg.shots.forEach((s,i)=>{const start=i?timeline.frases[i].inicio:0,end=timeline.frases[i+1]?.inicio??timeline.total;
  if(['ator','cta'].includes(s.camera)){current=null;return;}
  if(current)current.end=end;else{current={start,end};blocks.push(current);}
 });
 const original=K.MPCaixaEletronicoV1;
 K.MPCaixaEletronicoV1={...original,criar:function(){
  const model=original.criar.apply(this,arguments),update=model.atualizar;
  model.atualizar=function(t,controls){
   const block=blocks.find(b=>t>=b.start&&t<b.end);
   const phase=block?Math.max(0,Math.min(1,(t-block.start)/(block.end-block.start))):0;
   const nativeTime=block ? .3+phase*8.3 : 0;
   const result=update.call(model,nativeTime,controls);
   window.AUTOSHORTS_ATM_FRAME={time:t,nativeTime,visibleBlock:!!block,notes:model.indicadores()};
   return result;
  };
  // Exact, same-facing coplanar box surfaces inside the mechanism: establish
  // stable depth priority for smaller overlays; preserve geometry and physics.
  const meshes=[];model.g.updateWorldMatrix(true,true);
  for(const part of [model.pecas.gabinete,model.pecas.cassetes,model.pecas.transporte])part.g.traverse(n=>{
   if(n.isMesh&&n.geometry.type==='BoxGeometry'&&!n.material.transparent)meshes.push({n,b:new THREE.Box3().setFromObject(n)});
  });
  const changed=new Set();
  for(let i=0;i<meshes.length;i++)for(let j=i+1;j<meshes.length;j++){
   const a=meshes[i],b=meshes[j];
   if(a.n.material.color?.getHex()===b.n.material.color?.getHex())continue;
   for(const axis of ['x','y','z']){
    const other=['x','y','z'].filter(k=>k!==axis);
    if(!['min','max'].some(side=>Math.abs(a.b[side][axis]-b.b[side][axis])<.0002))continue;
    if(!other.every(k=>Math.min(a.b.max[k],b.b.max[k])-Math.max(a.b.min[k],b.b.min[k])>.03))continue;
    const area=x=>other.reduce((v,k)=>v*(x.b.max[k]-x.b.min[k]),1);
    const chosen=area(a)<=area(b)?a.n:b.n;
    if(!changed.has(chosen)){chosen.material=chosen.material.clone();chosen.material.polygonOffset=true;
     chosen.material.polygonOffsetFactor=-1;chosen.material.polygonOffsetUnits=-2;changed.add(chosen);}
   }
  }
  // Delivered notes share the source model's front plane. Stable per-note
  // raster depth removes flickering without changing their positions or path.
  model.pecas.notas.forEach((note,index)=>note.g.traverse(n=>{
   if(!n.isMesh||!n.material||n.material.transparent)return;
   n.material=n.material.clone();n.material.polygonOffset=true;
   n.material.polygonOffsetFactor=0;n.material.polygonOffsetUnits=-2*(index+1);
  }));
  window.AUTOSHORTS_ATM_SETUP={depthPriorityMeshes:changed.size,nativeAnimation:true,blocks};
  return model;
 }};
 try{return mount.apply(this,arguments);}finally{K.MPCaixaEletronicoV1=original;}
};
})();

/* Isolated, reversible schematic housing effects. Never changes shared materials or simulation parameters. */
(function(){'use strict';
const T=window.THREE;
const finite=v=>v.every(Number.isFinite), visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const isAncestor=(a,b)=>{for(let p=b;p;p=p.parent)if(p===a)return true;return false;};
function make(bindings,shots,objects){
 const tracks=[];let applied=null;const debug=()=>window.AUTOSHORTS_INTERIOR_DEBUG={tracks:tracks.map(r=>({shot:r.shot,kind:r.kind,shell:r.shell,target:r.target,start:r.start,end:r.end})),active:null};
 function restore(){if(applied){const {track:r,position,meshes}=applied;r.object.position.copy(position);for(const m of meshes){m.mesh.material=m.original;m.mesh.castShadow=m.shadow;}applied=null;}debug();}
 for(const b of bindings||[]){const s=shots.find(s=>s.id===b.shot_id),o=objects[b.shell],inside=objects[s?.target];if(!s||!o?.isObject3D||!inside?.isObject3D||isAncestor(o,inside)||isAncestor(inside,o)||!o.parent)continue;
  const start=s.st+Math.min(2.5,(s.end-s.st)*.28)+.25,end=s.end-.25;if(end-start<3.3)continue;
  const box=new T.Box3().setFromObject(o),ib=new T.Box3().setFromObject(inside),size=box.getSize(new T.Vector3());if(box.isEmpty()||ib.isEmpty()||!finite([...box.min.toArray(),...box.max.toArray(),...ib.min.toArray(),...ib.max.toArray()]))continue;
  const meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m);});if(!meshes.length||meshes.length>64||meshes.some(m=>m.isSkinnedMesh||m.isInstancedMesh||!m.material))continue;
  // Schematic outward displacement, not a physically simulated disassembly path.
  const side=box.getCenter(new T.Vector3()).x>=ib.getCenter(new T.Vector3()).x?1:-1;
  const distance=Math.min(2.5,Math.max(.06,size.x+.12*Math.max(size.x,size.y,size.z)));
  const a=o.parent.worldToLocal(new T.Vector3(0,0,0)),z=o.parent.worldToLocal(new T.Vector3(side*distance,0,0)),offset=z.sub(a);if(!finite(offset.toArray()))continue;
  tracks.push({shot:s.id,kind:b.kind,shell:b.shell,target:s.target,start,end,object:o,inside,meshes,offset,cache:new Map()});
 }debug();
 function apply(t,shot,cover){if(cover)return;const r=tracks.find(r=>r.shot===shot&&t>=r.start&&t<r.end);if(!r||!visible(r.object)||!visible(r.inside))return;
  const position=r.object.position.clone(),meshes=[];applied={track:r,position,meshes};let progress=1,opaque=0;
  if(r.kind==='reveal'){
   for(const mesh of r.meshes){if(!visible(mesh))continue;const original=mesh.material,materials=Array.isArray(original)?original:[original];if(materials.some(m=>!m||typeof m.clone!=='function'||!Number.isFinite(m.opacity)))continue;
    if(!materials.some(m=>m.visible!==false&&m.opacity>=.75))continue;
    const alt=materials.map(m=>{if(!r.cache.has(m)){const mat=m.clone();mat.transparent=true;mat.opacity=Math.min(m.opacity,.19);mat.depthWrite=false;mat.needsUpdate=true;r.cache.set(m,mat);}return r.cache.get(m);});
    meshes.push({mesh,original,shadow:mesh.castShadow});mesh.material=Array.isArray(original)?alt:alt[0];mesh.castShadow=false;opaque++;
   }
  }else if(r.kind==='separate_cover'){
   const u=Math.max(0,Math.min(1,(t-r.start)/1.0,(r.end-t)/1.0));progress=u*u*(3-2*u);r.object.position.addScaledVector(r.offset,progress);r.object.updateMatrixWorld(true);
   const qbox=new T.Box3().setFromObject(r.object);K.camera.updateMatrixWorld(true);const points=[];for(const x of [qbox.min.x,qbox.max.x])for(const y of [qbox.min.y,qbox.max.y])for(const z of [qbox.min.z,qbox.max.z])points.push(new T.Vector3(x,y,z).project(K.camera));if(!points.every(q=>finite(q.toArray())&&Math.abs(q.x)<=.96&&q.y>=-.79&&q.y<=.86&&Math.abs(q.z)<1)){restore();return;}
  }
  window.AUTOSHORTS_INTERIOR_DEBUG.active={changedMeshIds:meshes.map(m=>m.mesh.uuid),shot,kind:r.kind,shell:r.shell,target:r.target,opaque,progress,original:position.toArray(),position:r.object.position.toArray(),displacement:r.object.position.distanceTo(position)};
 }
 return {restore,apply};
}
window.AutoShortsInteriorV1=Object.freeze({make});
})();

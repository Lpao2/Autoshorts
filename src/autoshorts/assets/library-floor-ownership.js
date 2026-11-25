/* Render ownership for coplanar floors; physics/support geometry is preserved. */
;(function(){'use strict';
const T=window.THREE;
function hide(mesh){
 if(!mesh?.material)return;
 mesh.castShadow=false;
 const map=m=>{const c=m.clone();c.transparent=true;c.opacity=0;c.depthWrite=false;return c;};
 mesh.material=Array.isArray(mesh.material)?mesh.material.map(map):map(mesh.material);
}
function hideSource(scene,layout){
 const source=layout?.stats?.sourceFloor;if(!source)return 0;
 let count=0;
 scene.updateMatrixWorld(true);
 scene.traverse(n=>{
  if(!n.isMesh||n===layout.surface?.object||n.name==='continuous-floor')return;
  const b=new T.Box3().setFromObject(n);
  if(b.isEmpty())return;
  const same=['x','y','z'].every(k=>Math.abs(b.min[k]-source.min[k])<.015&&Math.abs(b.max[k]-source.max[k])<.015);
  if(same&&b.max.y-b.min.y<.4){hide(n);count++;}
 });return count;
}
function mask(mesh,boxes){
 if(!mesh?.material||!boxes.length)return;
 const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 mesh.material=mats.map(original=>{
  const material=original.clone(),previous=original.onBeforeCompile;
  material.onBeforeCompile=shader=>{
   previous?.call(material,shader);
   shader.vertexShader='varying vec3 asFloorWorld;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','asFloorWorld=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
   shader.fragmentShader='varying vec3 asFloorWorld;\n'+shader.fragmentShader;
   const tests=boxes.map((b,i)=>{
    shader.uniforms['asFloorHole'+i]={value:new T.Vector4(b.min.x,b.min.z,b.max.x,b.max.z)};
    shader.fragmentShader='uniform vec4 asFloorHole'+i+';\n'+shader.fragmentShader;
    return `if(asFloorWorld.x>=asFloorHole${i}.x&&asFloorWorld.z>=asFloorHole${i}.y&&asFloorWorld.x<=asFloorHole${i}.z&&asFloorWorld.z<=asFloorHole${i}.w)discard;`;
   }).join('\n');
   shader.fragmentShader=shader.fragmentShader.replace('void main() {','void main() {\n'+tests);
  };
  material.customProgramCacheKey=()=> 'floor-ownership-v1-'+boxes.length;
  return material;
 });
 if(!Array.isArray(mesh.material)||mats.length===1)mesh.material=mesh.material[0];
}
window.AutoShortsFloorsV1={hide,hideSource,mask};
})();

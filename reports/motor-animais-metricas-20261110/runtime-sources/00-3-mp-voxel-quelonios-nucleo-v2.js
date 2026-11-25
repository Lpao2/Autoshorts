/* MPVoxelQueloniosNucleoV2: faceted low-shell geometry pooled across turtle instances. Three r160. */
(function(w){'use strict';
const K=w.K=w.K||{};if(K.MPVoxelQueloniosNucleoV2)throw Error('nucleo de quelonios voxel duplicado');
const cache=new Map(), PI=Math.PI;
function createGeometry(T){
 const pts=[[-.195,-.247],[-.097,-.286],[.097,-.286],[.195,-.247],[.234,-.145],[.234,.145],[.195,.247],[.097,.286],[-.097,.286],[-.195,.247],[-.234,.145],[-.234,-.145]];
 const verts=[], groups=[];let tri=0;
 function face(a,b,c,index){for(const v of [a,b,c])verts.push(...v);groups.push([tri*3,3,index]);tri++;}
 function ring(y,s){return pts.map(([x,z])=>[x*s,y,z*s]);}
 const rimLow=ring(.192,1),rimHigh=ring(.251,1.015),top=ring(.366,.785),center=[0,.366,0];
 for(let i=0;i<pts.length;i++){
  const j=(i+1)%pts.length;
  face(rimLow[j],rimLow[i],rimHigh[j],0);face(rimHigh[j],rimLow[i],rimHigh[i],0);
  face(rimHigh[j],rimHigh[i],top[j],1+(i%2));face(top[j],rimHigh[i],top[i],1+(i%2));
  face(top[j],top[i],center,3+(i%3));
 }
 // bottom flat plate
 for(let i=1;i<pts.length-1;i++)face(rimLow[0],rimLow[i],rimLow[i+1],0);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 for(const [start,count,m] of groups)g.addGroup(start,count,m);
 g.computeVertexNormals();g.userData.voxelHull=true;return g;
}
function acquire(T,colors){const key='hull-12-voxel';let r=cache.get(key);
 if(!r){r={geo:createGeometry(T),refs:0};cache.set(key,r);}r.refs++;
 const materials=colors.map(c=>new T.MeshStandardMaterial({color:c,roughness:1,metalness:0,flatShading:true}));
 return {geometry:r.geo,materials,release(){for(const m of materials)m.dispose();if(--r.refs===0){r.geo.dispose();cache.delete(key);}}};
}
K.MPVoxelQueloniosNucleoV2=Object.freeze({versao:'2.0.0',acquire,cacheStats:()=>({entries:cache.size,refs:[...cache.values()].reduce((n,r)=>n+r.refs,0)})});
})(window);

// Explicit spatial relations and oriented proxy audits; inert until called by a scene.
(function (root) {
  'use strict';
  function createAPI(T) {
    const finite = n => typeof n === 'number' && Number.isFinite(n);
    const object = value => {
      const g = value?.g || value;
      if (!g?.isObject3D) throw Error('Spatial contract requires Object3D');
      return g;
    };
    function visible(g) { for (let p=g;p;p=p.parent) if (!p.visible) return false; return true; }
    function meshes(value) {
      const list=[]; object(value).traverse(m => { if (m.isMesh && visible(m)) list.push(m); }); return list;
    }
    function obb(mesh) {
      if (mesh.isInstancedMesh || mesh.isSkinnedMesh) throw Error('Explicit proxies required for instanced/skinned geometry');
      mesh.updateWorldMatrix(true,false);
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const b=mesh.geometry.boundingBox, e=mesh.matrixWorld.elements;
      if (!b || b.isEmpty() || !e.every(finite)) throw Error('Invalid spatial bounds');
      const axes=[new T.Vector3(e[0],e[1],e[2]),new T.Vector3(e[4],e[5],e[6]),new T.Vector3(e[8],e[9],e[10])];
      const lengths=axes.map(a=>a.length());
      if (lengths.some(n=>n<1e-9)) throw Error('Degenerate spatial transform');
      axes.forEach((a,i)=>a.multiplyScalar(1/lengths[i]));
      if (Math.abs(new T.Vector3().crossVectors(axes[0],axes[1]).dot(axes[2]))<1e-9) throw Error('Degenerate spatial transform');
      return {center:b.getCenter(new T.Vector3()).applyMatrix4(mesh.matrixWorld),axes,half:b.getSize(new T.Vector3()).toArray().map((n,i)=>n*lengths[i]/2)};
    }
    function penetration(a,b,tolerance=.005) {
      if (!finite(tolerance)||tolerance<0) throw Error('Invalid spatial tolerance');
      const delta=b.center.clone().sub(a.center), axes=[];
      // Affine boxes (including shear): face normals are cross-products, not edges.
      for(const box of [a,b])for(const [i,j] of [[0,1],[1,2],[2,0]]){
        const n=new T.Vector3().crossVectors(box.axes[i],box.axes[j]);
        if(n.lengthSq()>1e-12)axes.push(n.normalize());
      }
      for(const x of a.axes)for(const y of b.axes){const n=new T.Vector3().crossVectors(x,y);if(n.lengthSq()>1e-12)axes.push(n.normalize());}
      let depth=Infinity;
      for(const n of axes){
        const ra=a.axes.reduce((s,v,i)=>s+Math.abs(v.dot(n))*a.half[i],0);
        const rb=b.axes.reduce((s,v,i)=>s+Math.abs(v.dot(n))*b.half[i],0);
        const d=ra+rb-Math.abs(delta.dot(n));
        if(d<=tolerance)return null;
        depth=Math.min(depth,d);
      }
      return depth;
    }
    function collisions(a,b,{tolerance=.005,limit=100}={}) {
      if (!Number.isInteger(limit)||limit<1||limit>10000) throw Error('Invalid report limit');
      const hits=[];let count=0;
      const aa=meshes(a).map((m,i)=>({m,id:m.name||'part-'+i,b:obb(m)}));
      const bb=meshes(b).map((m,i)=>({m,id:m.name||'part-'+i,b:obb(m)}));
      for(const x of aa)for(const y of bb){
        if(x.m===y.m)throw Error('A collision pair cannot contain the same mesh');
        const depth=penetration(x.b,y.b,tolerance);
        if(depth!==null){count++;if(hits.length<limit)hits.push({a:x.id,b:y.id,depth_m:depth});}
      }
      return {count,hits,truncated:count>hits.length,method:'oriented_geometry_bounds'};
    }
    function translateWorld(value,delta) {
      const g=object(value);
      if(g.userData.casa)throw Error("Solve placement before K.lugar; registered transforms reset each frame");
      g.updateWorldMatrix(true,false);
      const p=g.getWorldPosition(new T.Vector3()).add(delta);
      g.position.copy(g.parent?g.parent.worldToLocal(p):p);g.updateWorldMatrix(true,true);
    }
    function bounds(value){const g=object(value);g.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(g);if(b.isEmpty())throw Error('Empty placement bounds');return b;}
    function beside(moving,fixed,{axis='x',side=-1,gap=.12,maxDistance=4}={}) {
      if(!['x','z'].includes(axis)||![-1,1].includes(side)||!finite(gap)||gap<0||!finite(maxDistance)||maxDistance<=0)throw Error('Invalid beside relation');
      const a=bounds(moving),b=bounds(fixed),delta=new T.Vector3();
      delta[axis]=side<0?b.min[axis]-gap-a.max[axis]:b.max[axis]+gap-a.min[axis];
      if(Math.abs(delta[axis])>maxDistance)throw Error('Placement exceeds allowed movement');
      translateWorld(moving,delta);
      return {relation:'beside',axis,side,gap_m:gap,delta_world:delta.toArray()};
    }
    function supportInfo(moving,surface,{tolerance=.005}={}) {
      const g=object(surface.object),area=surface.area;
      if(!area||area.length!==4||!area.every(finite)||area[0]>=area[2]||area[1]>=area[3]||!finite(surface.y)||!finite(tolerance)||tolerance<0)throw Error('Invalid support surface');
      g.updateWorldMatrix(true,false);
      const normal=new T.Vector3(0,1,0).transformDirection(g.matrixWorld);
      if(normal.distanceTo(new T.Vector3(0,1,0))>1e-6)throw Error('V1 support must be horizontal and upright');
      const b=bounds(moving),inv=g.matrixWorld.clone().invert(),footprint=[];
      for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z])footprint.push(new T.Vector3(x,b.min.y,z).applyMatrix4(inv));
      const inside=footprint.every(p=>p.x>=area[0]-1e-6&&p.x<=area[2]+1e-6&&p.z>=area[1]-1e-6&&p.z<=area[3]+1e-6);
      const height=g.localToWorld(new T.Vector3(0,surface.y,0)).y;
      return {supported:inside&&Math.abs(b.min.y-height)<=tolerance,inside,gap_m:b.min.y-height};
    }
    function placeOn(moving,surface,options={}) {
      const before=supportInfo(moving,surface,options);
      if(!before.inside)throw Error('Object exceeds support footprint');
      const maxDistance=options.maxDistance??2;
      if(!finite(maxDistance)||maxDistance<0||Math.abs(before.gap_m)>maxDistance)throw Error('Support placement exceeds movement limit');
      translateWorld(moving,new T.Vector3(0,-before.gap_m,0));
      return {relation:'supported_on',delta_world:[0,-before.gap_m,0],...supportInfo(moving,surface,options)};
    }
    function coverage(spec, expected) {
      const issues=[];
      if(!spec || spec.version!==1 || !Array.isArray(spec.pairs)) return [{kind:'spatial_contract_error',detail:'Spatial contract missing'}];
      if(!spec.pairs.length && spec.environment==='open_stage' && typeof spec.openStageReason==='string' && spec.openStageReason.trim().length>=20)return issues;
      for(const value of expected){
        const g=object(value);if(!visible(g))continue;
        const contains=(root)=>{for(let p=g;p;p=p.parent)if(p===root)return true;return false;};
        const covered=spec.pairs.some(p=>contains(object(p.a))||contains(object(p.b)));
        if(!covered)issues.push({kind:'spatial_uncovered_actor',detail:g.name||'unnamed actor'});
      }
      return issues;
    }
    function audit(spec) {
      if(!spec||spec.version!==1||!Array.isArray(spec.pairs))throw Error('Invalid spatial scene contract');
      const issues=[];
      for(const pair of spec.pairs){
        try {const result=collisions(pair.a,pair.b,pair.options);if(result.count)issues.push({kind:'spatial_proxy_collision',id:pair.id,...result});}
        catch(e){issues.push({kind:'spatial_contract_error',id:pair.id,detail:e.message});}
      }
      for(const support of spec.supports||[]){
        try{const result=supportInfo(support.object,support.surface,support.options);if(!result.supported)issues.push({kind:'spatial_support',id:support.id,...result});}
        catch(e){issues.push({kind:'spatial_contract_error',id:support.id,detail:e.message});}
      }
      return issues;
    }
    return Object.freeze({version:1,obb,penetration,collisions,beside,placeOn,supportInfo,audit,coverage});
  }
  if(typeof module!=='undefined')module.exports={createAPI};
  if(root.K&&root.THREE)root.K.espacoSeguro=createAPI(root.THREE);
})(typeof window==='undefined'?globalThis:window);

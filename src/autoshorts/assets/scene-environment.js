// Measured floor continuity, contextual depth and explicit actor contact; no motor edits.
(function(root){
'use strict';
function createAPI(T,getSpatial,policyFor=()=>null){
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const obj=v=>v?.g||v;
 const spatial=()=>typeof getSpatial==='function'?getSpatial():getSpatial;
 function bounds(g){g=obj(g);if(!g?.isObject3D)throw Error('Environment needs real scene objects');g.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(g);if(b.isEmpty())throw Error('Empty environment bounds');return b;}
 function visible(g){for(let p=g;p;p=p.parent)if(!p.visible)return false;return true;}
 function contains(parent,child){for(let p=child;p;p=p.parent)if(p===parent)return true;return false;}
 function groundIssues(spec,actors,{time=0,total=Infinity}={}){
  const issues=[],seen=new Set(),S=spatial();
  if(!S)throw Error('Ground contact requires the spatial extension');
  for(const value of Object.values(actors||{})){
   const g=obj(value);if(!g?.isObject3D||seen.has(g)||!visible(g))continue;seen.add(g);
   const flying=(spec?.airborne||[]).some(e=>{
    const a=obj(e.object);
    return a?.isObject3D&&contains(a,g)&&typeof e.reason==='string'&&e.reason.trim().length>=20&&
     finite(e.start)&&finite(e.end)&&e.start>=0&&e.end>e.start&&e.end<=total&&time>=e.start&&time<e.end;
   });
   if(flying)continue;
   const declared=(spec?.supports||[]).filter(s=>obj(s.object)?.isObject3D&&contains(obj(s.object),g));
   if(!declared.length){issues.push({kind:'actor_ground_missing',actor:g.name||'unnamed',detail:'Declare the real floor support; collision clearance does not prove contact'});continue;}
   let supported=false,last;
   for(const s of declared){try{last=S.supportInfo(s.object,s.surface,s.options);if(last.supported)supported=true;}catch(e){last={error:e.message};}}
   if(!supported)issues.push({kind:'actor_ground_unsupported',actor:g.name||'unnamed',...last});
  }
  return issues;
 }
 function floorInfo(source,referenceY){
  const g=obj(source);if(!g?.isObject3D)throw Error('Pass the actual floor mesh/group, never a guessed area');
  g.updateWorldMatrix(true,true);const candidates=[];
  g.traverse(m=>{
   if(!m.isMesh||!visible(m)||!['BoxGeometry','PlaneGeometry'].includes(m.geometry?.type))return;
   const normal=new T.Vector3(0,m.geometry.type==='PlaneGeometry'?0:1,m.geometry.type==='PlaneGeometry'?1:0).transformDirection(m.matrixWorld);
   if(Math.abs(normal.y)<.99999)return;
   const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3());
   if(s.x<1||s.z<1||s.y>.4||Math.abs(b.max.y-referenceY)>.5)return;
   candidates.push({mesh:m,b,area:s.x*s.z,height:b.max.y});
  });
  candidates.sort((a,b)=>b.area-a.area);
  if(!candidates.length)throw Error('No measured horizontal floor near the actors; pass a specific physical floor');
  if(candidates[1]?.area>candidates[0].area*.9&&Math.abs(candidates[1].height-candidates[0].height)>.05)
   throw Error('Ambiguous floor levels; pass one floor mesh explicitly');
  return candidates[0];
 }
 function skyBackdrop(scene,base,style){
  if(!['day','night','none'].includes(style))throw Error('Unknown contextual sky');
  const group=new T.Group();group.name='contextual-sky-'+style;
  const center=base.getCenter(new T.Vector3()),size=base.getSize(new T.Vector3());
  group.position.set(center.x,base.min.y,center.z);scene.add(group);
  const radius=Math.max(45,Math.min(180,Math.max(size.x,size.z)*5)),geos=[],mats=[];
  const geometry=g=>{geos.push(g);return g;},material=m=>{mats.push(m);return m;};
  if(style!=='none'){
   const dome=new T.Mesh(geometry(new T.SphereGeometry(radius,24,12)),material(new T.MeshBasicMaterial({color:style==='day'?0x91b5cb:0x101d34,side:T.BackSide,depthWrite:false,fog:false})));
   dome.name='sky-dome';dome.renderOrder=-10;group.add(dome);
   if(style==='day'){
    const geo=geometry(new T.SphereGeometry(1,8,6)),mat=material(new T.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true,emissive:0xd7e5f4,emissiveIntensity:.4,transparent:false,opacity:1,depthWrite:true,fog:false}));
    for(let i=0;i<8;i++){
     const angle=i*Math.PI/4+.21,distance=radius*.64;
     const cloud=new T.Group();cloud.name='distant-cloud-'+i;
     cloud.position.set(Math.sin(angle)*distance,8+(i%3)*2,Math.cos(angle)*distance);
     for(let j=0;j<3;j++){
      const part=new T.Mesh(geo,mat);part.position.set((j-1)*1.6,(j===1?.6:0),0);
      part.scale.set(j===1?1.9:1.6,j===1?1.6:1.15,1.4);cloud.add(part);
     }
     cloud.rotation.y=-angle;cloud.scale.setScalar(.75);group.add(cloud);
    }
   }else{
    const points=[];
    for(let i=0;i<96;i++){
     const a=i*2.399963229728653,h=.12+.8*((i*.61803398875)%1),r=Math.sqrt(1-h*h)*radius*.88;
     points.push(Math.cos(a)*r,h*radius*.88,Math.sin(a)*r);
    }
    const geo=geometry(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const stars=new T.Points(geo,material(new T.PointsMaterial({color:0xd4e4f0,size:.15,transparent:true,opacity:.75,depthWrite:false,fog:false})));
    stars.name='distant-stars';group.add(stars);
   }
  }
  return {group,style,dispose(){scene.remove(group);geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}};
 }
 function create({scene,source,floor,actors={},subjects=[],existingSupports=[],mode='interior',padding=2,grid=true,colors={},sky='auto'}){
  if(!scene?.isScene||!['interior','workshop','outdoor','studio'].includes(mode)||!finite(padding)||padding<.5||padding>30)throw Error('Invalid environment composition');
  const contextual=policyFor()?.background==='contextual-v2';
  const S=spatial();if(!S)throw Error('Environment requires spatial support API');
  const alreadySupported=g=>existingSupports.some(s=>obj(s.object)?.isObject3D&&contains(obj(s.object),g)&&S.supportInfo(s.object,s.surface,s.options).supported);
  const actorRoots=[...new Set(Object.values(actors).map(obj))];
  const needsGround=actorRoots.filter(g=>!alreadySupported(g));
  const referenceY=needsGround.length?Math.min(...needsGround.map(g=>bounds(g).min.y)):0;
  const measured=floorInfo(floor||source,referenceY),base=measured.b.clone();
  for(const part of [...subjects,...actorRoots])base.union(bounds(part));
  const span=base.getSize(new T.Vector3()),margin=Math.max(padding,Math.max(span.x,span.z)*.6);
  const fixed={minX:base.min.x-margin,maxX:base.max.x+margin,minZ:base.min.z-margin,maxZ:base.max.z+margin};
  const floorY=measured.height-.003,group=new T.Group();group.name='continuous-environment';scene.add(group);
  const boxGeo=new T.BoxGeometry(1,1,1),mats=[];
  let floorMat=(Array.isArray(measured.mesh.material)?measured.mesh.material[0]:measured.mesh.material)?.clone();
  if(!floorMat)floorMat=new T.MeshStandardMaterial({color:colors.floor??0x657780,roughness:.9});
  floorMat.transparent=false;floorMat.opacity=1;if(colors.floor!==undefined)floorMat.color.set(colors.floor);mats.push(floorMat);
  const mat=(color,metalness=.05)=>{const m=new T.MeshStandardMaterial({color,metalness,roughness:.68});mats.push(m);return m;};
  const floorMesh=new T.Mesh(boxGeo,floorMat);floorMesh.name='continuous-floor';floorMesh.receiveShadow=true;group.add(floorMesh);
  const surface={object:floorMesh,area:[-.5,-.5,.5,.5],y:.5};
  const linesGeo=new T.BufferGeometry(),points=new Float32Array(512*2*3);linesGeo.setAttribute('position',new T.BufferAttribute(points,3));
  const lineMat=new T.LineBasicMaterial({color:colors.grid??0x253c45,transparent:true,opacity:.18});mats.push(lineMat);
  const lines=new T.LineSegments(linesGeo,lineMat);lines.name='floor-joints';lines.frustumCulled=false;lines.visible=grid&&mode!=='outdoor';group.add(lines);
  const skyStyle=sky==='auto'?(contextual&&mode==='outdoor'?'day':'none'):sky;
  const backdrop=skyStyle!=='none'?skyBackdrop(scene,base,skyStyle):null;
  const solids=[],supports=[],stats={floorCoverage:[],sourceFloor:measured.b.clone()};
  function box(parent,size,pos,material,name){const o=new T.Mesh(boxGeo,material);o.scale.set(...size);o.position.set(...pos);o.castShadow=true;o.receiveShadow=true;o.name=name;parent.add(o);return o;}
  if(mode==='interior'||mode==='workshop'){
   const wall=mat(colors.wall??floorMat.color.clone().multiplyScalar(.55)),trim=mat(colors.trim??0x203d46,.25),accent=mat(colors.accent??0xc7a26c,.15);
   const height=contextual?Math.max(9,Math.min(20,span.y*2+5)):Math.max(4,Math.min(7,span.y+.8)),back=measured.b.min.z-.7,width=fixed.maxX-fixed.minX;
   solids.push(box(group,[width,height,.14],[(fixed.minX+fixed.maxX)/2,measured.height+height/2,back],wall,'background-wall'));
   box(group,[width,.14,.12],[(fixed.minX+fixed.maxX)/2,measured.height+.18,back+.1],trim,'wall-skirting');
   for(let x=fixed.minX+.8;x<fixed.maxX;x+=4){
    box(group,[.14,height,.14],[x,measured.height+height/2,back+.12],trim,'wall-column');
    box(group,[.62,.05,.20],[x,measured.height+height-.35,back+.25],accent,'background-light');
   }
   if(contextual){
    const depth=Math.max(5,span.z+3),ceilingY=measured.height+height;
    // Architecture, not outdoor clouds inside a room. Sparse beams add depth.
    for(let x=fixed.minX+1;x<fixed.maxX;x+=4)
     solids.push(box(group,[.16,.20,depth],[x,ceilingY-.3,back+depth/2],trim,'ceiling-beam'));
   }
   if(mode==='workshop'){
    const rack=new T.Group();rack.name='secondary-storage';rack.position.set(base.min.x+1.15,measured.height,measured.b.min.z+.65);group.add(rack);solids.push(rack);
    const shelf=mat(colors.shelf??0x8b9da1,.45),bin=mat(colors.bin??0xb6bdb4),handles=trim;
    for(const x of [-.85,.85])for(const z of [-.25,.25])box(rack,[.055,2.25,.055],[x,1.125,z],trim,'rack-post');
    for(const y of [.18,.92,1.67]){
     box(rack,[1.8,.06,.58],[0,y,0],shelf,'rack-shelf');
     for(const x of [-.52,.10,.62]){
      box(rack,[.42,.30,.40],[x,y+.18,0],bin,'stored-bin');
      box(rack,[.16,.035,.025],[x,y+.24,.213],handles,'bin-handle');
     }
    }
   }
  }
  function frame(camera){
   const b={...fixed},hits=[];
   if(camera?.isPerspectiveCamera){
    camera.updateMatrixWorld(true);const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-floorY);
    for(const y of [.66,.98])for(const x of [.02,.98]){
     ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera);const hit=ray.ray.intersectPlane(plane,new T.Vector3());
     if(hit&&Math.abs(hit.x-base.getCenter(new T.Vector3()).x)<150&&Math.abs(hit.z-base.getCenter(new T.Vector3()).z)<150){
      b.minX=Math.min(b.minX,hit.x-1);b.maxX=Math.max(b.maxX,hit.x+1);b.minZ=Math.min(b.minZ,hit.z-1);b.maxZ=Math.max(b.maxZ,hit.z+1);hits.push(hit);
     }
    }
   }
   floorMesh.position.set((b.minX+b.maxX)/2,floorY-.05,(b.minZ+b.maxZ)/2);floorMesh.scale.set(b.maxX-b.minX,.1,b.maxZ-b.minZ);floorMesh.updateWorldMatrix(true,false);
   let count=0;const step=Math.max(1.3,Math.ceil(Math.max(b.maxX-b.minX,b.maxZ-b.minZ)/180));
   const add=(x,y,z)=>{points[count++]=x;points[count++]=y;points[count++]=z;};
   for(let x=Math.ceil(b.minX/step)*step;x<=b.maxX&&count<points.length-6;x+=step){add(x,floorY+.001,b.minZ);add(x,floorY+.001,b.maxZ);}
   for(let z=Math.ceil(b.minZ/step)*step;z<=b.maxZ&&count<points.length-6;z+=step){add(b.minX,floorY+.001,z);add(b.maxX,floorY+.001,z);}
   linesGeo.setDrawRange(0,count/3);linesGeo.attributes.position.needsUpdate=true;
   stats.floorCoverage=hits.map(p=>({point:p.toArray(),inside:p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ}));
   return b;
  }
  frame();
  for(const [id,actor]of Object.entries(actors)){
   const g=obj(actor);if(alreadySupported(g))continue;
   const before=S.supportInfo(g,surface);
   let placed=g;
   if(!before.supported){
    if(g.userData.casa){
     if(!g.parent)throw Error('Attach actor before solving floor contact');
     const wrapper=new T.Group();wrapper.name='ground-placement-'+id;
     g.parent.add(wrapper);wrapper.add(g);placed=wrapper;
    }
    S.placeOn(placed,surface,{maxDistance:2});
   }
   supports.push({id:'ground-'+id,object:placed,surface});
  }
  const pairs=actorRoots.flatMap((a,i)=>solids.map((b,j)=>({id:'environment-'+i+'-'+j,a,b})));
  function bind(cena){
   const spec=cena.espaco;
   if(spec?.version!==1||!Array.isArray(spec.pairs))throw Error('Declare the main spatial collision contract before drawing');
   spec.supports=spec.supports||[];
   for(const item of supports)if(!spec.supports.some(s=>s.object===item.object&&s.surface===item.surface))spec.supports.push(item);
   for(const item of pairs)if(!spec.pairs.some(p=>p.a===item.a&&p.b===item.b))spec.pairs.push(item);
   cena.cameraObstacles=[...new Set([...(cena.cameraObstacles||[]),...solids])];
  }
  function dispose(){backdrop?.dispose();scene.remove(group);boxGeo.dispose();linesGeo.dispose();mats.forEach(m=>m.dispose());}
  return {version:1,backdrop,group,surface,supports,pairs,solids,frame,bind,stats,dispose};
 }
 function modeFor(namespace=''){
  if(/Plantio|Irriga|Agric|Solo|Terreno|Erosao|Campo|Floresta|Jardim|Paisagem/i.test(namespace))return 'outdoor';
  if(/Moagem|Panifica|Injecao|Extrus|Oficina|Fabrica|Manutencao|Montagem|Forja/i.test(namespace))return 'workshop';
  return 'studio';
 }
 return Object.freeze({version:1,create,skyBackdrop,groundIssues,modeFor});
}
if(typeof module!=='undefined')module.exports={createAPI};
if(root.K&&root.THREE){
 const K=root.K,A=createAPI(root.THREE,()=>K.espacoSeguro,()=>K.tl?.roteiro?.direcaoVisual||null),draw=K.render;
 const obj=v=>v?.g||v;
 K.ambienteSeguroV1=A;
 function prepareLayout(){
  const actors={...(root.CENA?.atoresNarrativos||{})};(K.bonecos||[]).forEach((b,i)=>{actors['native_'+i]=b;});
  const policy=K.tl?.roteiro?.espacoSeguro||{},environment=K.tl?.roteiro?.ambienteAutoShorts||{};
  const modern=policy.required&&environment.scenario==='custom'&&K.tl?.roteiro?.direcaoVisual?.transitions==='continuous-v1';
  if((policy.environmentRequired||modern)&&!root.CENA?.environmentLayout){
   const participants=Object.values(root.CENA?.objetosNarrativos||{}).map(obj).filter(v=>v?.isObject3D);
   if(!participants.length)throw Error('Declare real narrative participants for environment layout');
   root.CENA.environmentLayout=A.create({scene:K.scene,source:K.scene,actors,subjects:participants,
    existingSupports:root.CENA.espaco?.supports||[],
    mode:environment.compositionMode||A.modeFor(environment.package),sky:environment.sky||'auto'});
  }
  const layout=root.CENA?.environmentLayout;
  if(K.tl?.roteiro?.espacoSeguro?.environmentRequired&&layout?.version!==1)
   throw Error('Scene needs a contextual environment layout and measured floor continuity');
  return {layout,policy,modern,actors};
 }
 // Build from the immutable assembly before animation/camera endpoint sampling.
 // Starting a preview at t=40 must produce the same layout as starting at t=0.
 const frame=K.quadro;
 if(typeof frame==='function')K.quadro=function(...args){prepareLayout();return frame.apply(this,args);};
 K.render=function(...args){
  const {layout,policy,modern,actors}=prepareLayout();
  if(layout?.frame){layout.frame(K.camera);layout.bind(root.CENA);}
  if(policy.groundRequired||modern){
   const issues=A.groundIssues(root.CENA?.espaco,actors,{time:K.tc,total:K.tl.total});
   if(issues.length)throw Error('Actor ground contact failed: '+JSON.stringify(issues.slice(0,3)));
  }
  return draw.apply(this,args);
 };
}
})(typeof window==='undefined'?globalThis:window);

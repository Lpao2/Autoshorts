;(function(){if(Object.hasOwn(K,"MPM02ImpressorasV1")||Object.hasOwn(window,"MPM02ImpressorasV1"))throw Error("Expanded namespace occupied: "+"MPM02ImpressorasV1");})();
/* M02.074 — impressoras FDM; Three.js r160; modelo educacional. */
(function(root){'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),faults=['normal','semFilamento','bicoEntupido','aquecimentoFalha','eixoTravado'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,v,k){x=x===undefined?d:x;if(!v.includes(x))throw RangeError(k);return x;}
function modelo(o={}){let m={tipo:e(o.tipo,'cartesiana',['cartesiana','corexy'],'tipo'),lado:n(o.lado,.055,.025,.12,'lado'),camada:n(o.camada,.0004,.00012,.0006,'camada'),largura:n(o.largura,.0008,.00035,.0012,'largura'),camadas:n(o.camadas,40,1,100,'camadas'),diametro:n(o.diametro, .00175,.0015,.003,'diametro'),densidade:n(o.densidade,1240,800,1800,'densidade'),escala:n(o.escala,1,.01,100,'escala')};if(!Number.isInteger(m.camadas)||m.largura<m.camada)throw RangeError('camadas/largura');return m;}
function programa(m=modelo()){const a=m.lado/2,segments=[];let total=0,extr=0,p=[-a,m.camada,-a];function add(q,depositar,layer){const l=Math.hypot(...q.map((v,i)=>v-p[i]));segments.push({a:p,b:q,l,inicio:total,fim:total+l,depositar,layer});total+=l;if(depositar)extr+=l;p=q;}for(let i=0;i<m.camadas;i++){const y=(i+1)*m.camada;if(i)add([-a,y,-a],false,i);for(const q of [[a,y,-a],[a,y,a],[-a,y,a],[-a,y,-a]])add(q,true,i);}return {segments,total,extr,area:m.largura*m.camada};}
function simular(t,f={},m=modelo(),p=programa(m)){const tempo=n(t,0,0,1e7,'tempo')*n(f.velocidade,1,0,100,'velocidade'),speed=n(f.vel,.045,.001,.3,'vel'),dir=e(f.direcao,1,[-1,1],'direcao'),falha=e(f.falha,'normal',faults,'falha'),at=n(f.falhaEm,20,0,1e7,'falhaEm'),temp=n(f.temperatura,205,0,320,'temperatura'),min=n(f.temperaturaMin,175,0,300,'temperaturaMin');const duration=p.total/speed,clock=dir===1?tempo:duration-tempo,u=clamp(clock,0,duration),active=u>=at,stop=falha==='eixoTravado'&&active,d=clamp(speed*(stop?at:u),0,p.total),failed=['semFilamento','bicoEntupido','aquecimentoFalha'].includes(falha),limit=temp<min?0:failed?Math.min(d,at*speed):d;let depositado=0,percurso=0;const fractions=[];let seg=p.segments.find(s=>d<s.fim)||p.segments.at(-1),fraction=clamp((d-seg.inicio)/seg.l,0,1),pos=seg.a.map((x,i)=>x+(seg.b[i]-x)*fraction);for(const s of p.segments){const q=clamp((d-s.inicio)/s.l,0,1),q2=s.depositar?clamp((limit-s.inicio)/s.l,0,1):0;fractions.push(q2);if(s.depositar){depositado+=s.l*q2;percurso+=s.l*q;}}const volume=depositado*p.area,areaFil=PI*m.diametro*m.diametro/4,dx=pos[0]+m.lado/2,dz=pos[2]+m.lado/2,finished=d>=p.total-1e-12,moving=!stop&&!finished&&clock>=0&&clock<duration,extrudando=dir===1&&moving&&seg.depositar&&temp>=min&&!(failed&&active);return {tempo,tempoPrograma:u,duracao:duration,falha,ativo:active,parado:stop,concluido:finished,pos,camada:seg.layer+1,progress:d/p.total,fractions,depositado,percurso,volume,massa:volume*m.densidade,filamento:volume/areaFil,vazao:extrudando?speed*p.area:0,extrudando,motorA:m.tipo==='corexy'?dx+dz:dx,motorB:m.tipo==='corexy'?dx-dz:-dz,temperatura:falha==='aquecimentoFalha'&&active?Math.min(temp,min-1):temp};}
const core={modelo,programa,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02ImpressorasV1)return;
function criar(o={}){const m=modelo(o),prog=programa(m),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x7da58d,steel:0xb8ccd0,dark:0x3c5148,amber:0xd2a66b,cream:0xe3d2af,blue:0x84afc2,red:0xc67c67};g.name='M02.074 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;const xy=m.tipo==='corexy',Y=xy?.28:.065;
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.65,metalness:.12}),z=new T.Mesh(geo,mat);z.position.set(...xyz);z.castShadow=z.receiveShadow=true;z.userData.base=mat.color.clone();p.add(z);geos.add(geo);mats.add(mat);return z;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,xyz),V=a=>new T.Vector3(...a),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
const base=part('base',[0,-.035,0]);box(base,[.36,.035,.36],C.green,[0,.0175,0]);for(const x of [-.15,.15])for(const z of [-.15,.15])box(base,[.035,.014,.035],C.dark,[x,-.005,z]);
const frame=part('estrutura',[0,.025,-.045]);for(const x of [-.155,.155])for(const z of (xy?[-.155,.155]:[-.13])){box(frame,[.022,.34,.022],C.green,[x,.205,z]);box(frame,[.008,.33,.024],C.dark,[x,.205,z]);}for(const z of (xy?[-.155,.155]:[-.13]))box(frame,[.33,.022,.022],C.green,[0,.375,z]);if(xy)for(const x of [-.155,.155])box(frame,[.022,.022,.33],C.green,[x,.375,0]);
const guide=part('guias',[.05,0,0]);for(const x of [-.135,.135])cyl(guide,.004,.32,C.steel,[x,.20,-.13]);if(xy)for(const x of [-.14,.14]){const z=cyl(guide,.005,.30,C.steel,[x,.34,0]);z.rotation.x=PI/2;}else for(const x of [-.065,.065]){const z=cyl(guide,.005,.30,C.steel,[x,.045,0]);z.rotation.x=PI/2;}
const belt=part('correias',[0,.035,.02]);if(xy){for(const dz of [-.145,.145])box(belt,[.28,.004,.006],C.dark,[0,.348,dz]);for(const dx of [-.14,.14])box(belt,[.006,.004,.29],C.dark,[dx,.348,0]);}else box(belt,[.28,.004,.005],C.dark,[0,.04,0]);const bed=part('mesa',[0,-.04,.035]);box(bed,[.23,.012,.23],C.steel,[0,-.008,0]);box(bed,[.224,.003,.224],C.dark,[0,-.0015,0]);for(const x of [-.10,.10])for(const z of [-.10,.10])cyl(bed,.007,.004,C.amber,[x,.001,z]);
const gantry=part('eixoX',[0,.035,-.06]);for(const y of [.026,.045]){const z=cyl(gantry,.005,.29,C.steel,[0,y,0]);z.rotation.z=PI/2;}box(gantry,[.30,.012,.02],C.green,[0,.057,0]);if(!xy)for(const x of [-.135,.135])box(gantry,[.018,.045,.13],C.green,[x,.04,-.065]);const head=part('carro',[.05,.025,.04]);box(head,[.038,.05,.035],C.dark,[0,.044,0]);const cover=part('capaCabeca',[.05,.035,.05],true);box(cover,[.045,.048,.043],C.green,[0,.045,.005]);const hot=part('hotend',[.04,0,.02]);for(let i=0;i<6;i++)box(hot,[.017,.002,.017],C.steel,[0,.023+i*.003,0]);box(hot,[.014,.009,.014],C.amber,[0,.012,0]);cyl(hot,.0018,.005,C.amber,[0,.0025,0]);const fan=part('ventilador',[0,0,.06]);const fc=cyl(fan,.015,.006,C.dark,[0,.048,.025]);fc.rotation.x=PI/2;const rot=part('rotorVentilador',[0,0,.07]);for(let j=0;j<5;j++){const b=box(rot,[.004,.012,.002],C.steel,[Math.sin(j*2*PI/5)*.007,Math.cos(j*2*PI/5)*.007,0]);b.rotation.z=-j*2*PI/5;}
const motors=[0,1].map(i=>{const p=part('motor'+i,[i===0?-.05:.05,0,0]);box(p,[.035,.036,.035],C.dark);cyl(p,.009,.007,C.amber,[0,.021,0]);return p;});const pulleys=[0,1].map(i=>{const p=part('polia'+i,[0,.035,0]);cyl(p,.009,.008,C.steel);box(p,[.014,.002,.003],C.amber,[0,.005,0]);return p;});const spool=part('bobina',[0,.05,0]);for(const x of [-.009,.009]){const z=cyl(spool,.045,.004,C.dark,[x,0,0]);z.rotation.z=PI/2;}const winding=cyl(spool,.037,.015,C.amber);winding.rotation.z=PI/2;
const print=part('impressao',[0,.04,0]);const beads=prog.segments.map(s=>{if(!s.depositar)return null;return box(print,[1,m.camada,m.largura],C.cream);});const marker=part('bicoMarcador',[0,.025,0]);mesh(marker,new T.SphereGeometry(.004,12,8),C.red);const pontos={centro:[0,.18,0],camera:[.55,.5,.64],base:[0,0,0],bico:[0,0,0],mesa:[0,0,0],filamento:[0,.43,-.10]},portas={base:{tipo:'fixacao',normal:[0,-1,0]},filamento:{tipo:'filamento',normal:[0,1,0]}};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m,prog),[x,y,z]=s.pos,bedY=xy?Y-y:Y,bedZ=xy?0:-z,headY=xy?Y: Y+y,headZ=xy?z:0,view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);for(const [id,p] of Object.entries(pecas)){p.position.set(0,0,0);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);if(view==='isolado'&&!iso.size)p.visible=['mesa','eixoX','carro','hotend','impressao','bobina'].includes(id);p.traverse(q=>{if(!q.isMesh)return;q.material.color.copy(q.userData.base);if(hi.has(id))q.material.color.lerp(new T.Color(C.red),.55);q.material.opacity=view==='transparente'&&meta[id].cover?.2:1;q.material.transparent=q.material.opacity<1;q.material.depthWrite=!q.material.transparent;});}
if(!xy)belt.position.set(0,headY,headZ);bed.position.set(0,bedY,bedZ);print.position.copy(bed.position);gantry.position.set(0,headY,headZ);for(const p of [head,cover,hot,fan,marker])p.position.set(x,headY,headZ);rot.position.set(x,headY+.048,headZ+.03);rot.rotation.z=s.tempoPrograma*20;marker.visible=marker.visible&&f.marcadores===true;motors.forEach((p,i)=>p.position.set(i===0?-.132:.132,xy?.33:.055,-.145));pulleys.forEach((p,i)=>{p.position.copy(motors[i].position);p.position.y+=.027;p.rotation.y=(i===0?s.motorA:s.motorB)/.009;});spool.position.set(0,.425,-.10);spool.rotation.x=s.filamento/.037;beads.forEach((b,i)=>{if(!b)return;const seg=prog.segments[i],q=s.fractions[i],len=seg.l*q;b.visible=q>0;b.scale.x=Math.max(1e-9,len);b.position.set(seg.a[0]+(seg.b[0]-seg.a[0])*q/2,seg.a[1]-m.camada/2,seg.a[2]+(seg.b[2]-seg.a[2])*q/2);b.rotation.y=-Math.atan2(seg.b[2]-seg.a[2],seg.b[0]-seg.a[0]);});pontos.bico=[x,headY,headZ];pontos.mesa=[0,bedY,bedZ];for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02ImpressorasV1={...core,versao:'1.0.0',criar,criarCartesiana:o=>criar({...o,tipo:'cartesiana'}),criarCoreXY:o=>criar({...o,tipo:'corexy'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02ImpressorasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

;

/* Separate stage for standalone models. Does not modify module bytes, scale or animation. */
(function(){'use strict';
const T=window.THREE;
function install(ns,globalExport){
 const api=K[ns];if(!api||typeof api.criar!=='function')throw Error('Factory missing');
 const wrapper=Object.freeze({...api,criar:function(){
   const a=globalExport?api.criar({THREE:T}):api.criar();
   const original=a.g||a.grupo||a.root;
   if(!original?.isObject3D||typeof a.atualizar!=='function')throw Error('Factory incompatible');
   a.atualizar(0);original.updateWorldMatrix(true,true);
   const b=new T.Box3().setFromObject(original),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)||Math.max(...size.toArray())>200)throw Error('Invalid model bounds');
   const stage=new T.Group();stage.name='expanded-model-stage';K.scene.add(stage);
   if(original.parent)original.removeFromParent();stage.add(original);
   const tabletop=Math.max(size.x,size.y,size.z)<1.1;
   const surfaceY=tabletop?.94:0;
   stage.position.set(-center.x,surfaceY-b.min.y,-center.z);
   const mesh=(w,h,d,x,y,z,color,name)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.85}));m.name=name;m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;K.scene.add(m);return m;};
   const floor=mesh(Math.max(8,size.x+6),.12,Math.max(8,size.z+6),0,-.06,0,0x849691,'expanded-physical-floor');
   let stand=null;if(tabletop){stand=mesh(Math.max(.65,size.x+.22),.94,Math.max(.55,size.z+.22),0,.47,0,0x697e7c,'expanded-display-plinth');}
   stage.updateWorldMatrix(true,true);
   // The executor points to the real floor mesh; model bounds never include furniture.
   const out={...a,g:stage,_expandedFloor:floor,_expandedStand:stand,_expandedPresentation:{tabletop,surfaceY,translation:stage.position.toArray(),scaleUnchanged:true},atualizar:t=>a.atualizar(t)};
   // Preserve live state: some M02 modules use a getter, others a method.
   if ('estado' in a) out.estado=(...args)=>typeof a.estado==='function'?a.estado(...args):a.estado;
   if(typeof a.indicadores==='function')out.indicadores=(...args)=>a.indicadores(...args);
   return out;
 }});
 K[ns]=wrapper;if(K[ns]!==wrapper)throw Error('Factory cannot be adapted');
}
window.AutoShortsExpandedStageV1=Object.freeze({install});
})();

;

;window.AutoShortsExpandedStageV1.install("MPM02ImpressorasV1",false);

;(function(){if(Object.hasOwn(K,"MPM02GuindastesV1")||Object.hasOwn(window,"MPM02GuindastesV1"))throw Error("Expanded namespace occupied: "+"MPM02GuindastesV1");})();
/* M02.071 — Three.js r160, modelos didáticos; nenhuma capacidade operacional. */
(function(root){'use strict';
const PI=Math.PI,G=9.81,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),faults=['normal','semEnergia','freioTravado','caboTravado','giroTravado'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,opts,k){x=x===undefined?d:x;if(!opts.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const tipo=e(o.tipo,'torre',['torre','movel'],'tipo'),torre=tipo==='torre',H=torre?10:2.2,min=torre?1.5:4,max=torre?10:10,raioTambor=.28;return {tipo,torre,H,min,max,raioTambor,escala:n(o.escala,1,.01,30,'escala'),eficiencia:n(o.eficiencia,.85,.2,1,'eficiencia'),momentoReferencia:n(o.momentoReferencia,torre?180000:90000,1000,1e7,'momentoReferencia')};}
function curso(x,v,t,lo,hi){const p=clamp(x+v*t,lo,hi);return {p,v:(p===lo&&v<0)||(p===hi&&v>0)?0:v};}
function simular(t,f={},m=modelo()){t=n(t,0,0,1e6,'t');const time=t*n(f.velocidade,1,0,10,'velocidade'),fa=e(f.falha,'normal',faults,'falha'),at=n(f.falhaEm,2,0,1e6,'falhaEm'),active=time>=at,all=active&&['semEnergia','freioTravado'].includes(fa),cable=all||active&&fa==='caboTravado',slew=all||active&&fa==='giroTravado',dir=e(f.direcao,1,[-1,1],'direcao');const a=m.torre?0:n(f.inclinacao,45,25,75,'inclinacao')*PI/180;
const ext=curso(n(f.alcanceInicial,4,m.min,m.max,'alcanceInicial'),dir*n(f.velAlcance,.25,0,1,'velAlcance'),all?at:time,m.min,m.max),len=ext.p,reach=len*Math.cos(a),tipY=m.H+len*Math.sin(a),maxRope=m.H+m.min*Math.sin(a)-1.05;const rope=curso(n(f.caboInicial,Math.min(2.5,maxRope),.4,maxRope,'caboInicial'),-dir*n(f.velIcar,.35,0,1.5,'velIcar'),cable?at:time,.4,maxRope);const omega=dir*n(f.velGiro,.12,0,.5,'velGiro'),yaw=n(f.giroInicial,0,-PI,PI,'giroInicial')+omega*(slew?at:time),mass=n(f.carga,800,0,5000,'carga'),weight=mass*G,vRope=cable?0:rope.v,vExt=all?0:ext.v,vy=vExt*Math.sin(a)-vRope,hookY=tipY-rope.p,force=weight,moment=weight*reach,p=-force*vRope,pin=p>=0?p/m.eficiencia:p*m.eficiencia;
return {tempo:time,tipo:m.tipo,falha:fa,ativo:active,parado:all,comprimentoLanca:len,alcance:reach,inclinacao:a,giro:yaw,velGiro:slew?0:omega,velAlcance:vExt,alturaPonta:tipY,cabo:rope.p,velCabo:vRope,alturaGancho:hookY,velGancho:vy,anguloTambor:(rope.p-n(f.caboInicial,Math.min(2.5,maxRope),.4,maxRope,'caboInicial'))/m.raioTambor,carga:mass,tensaoCabo:force,momentoCarga:moment,indiceMomento:moment/m.momentoReferencia,acimaReferencia:moment>m.momentoReferencia,potenciaIcar:p,potenciaEntradaIcar:pin,perdasIcar:pin-p,potenciaElevacaoPorLanca:force*vExt*Math.sin(a),energiaPotencial:force*hookY,ponta:[reach*Math.cos(yaw),tipY,-reach*Math.sin(yaw)],gancho:[reach*Math.cos(yaw),hookY,-reach*Math.sin(yaw)]};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02GuindastesV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),turn=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),pontos={gancho:[0,0,0],ponta:[0,0,0],centro:[0,m.H*.5,0],camera:[10,m.H+4,14]},portas={gancho:{parte:'gancho',tipo:'mecanica',normal:[0,-1,0]},ponta:{parte:'poliaPonta',tipo:'mecanica',normal:[0,-1,0]}},V=a=>new T.Vector3(...a);let last,disposed=false;g.add(turn);g.name='M02.071 '+m.tipo;g.scale.setScalar(m.escala);const C={green:0x789e88,steel:0xb8cad0,dark:0x3b5149,bronze:0xd2ac77,cream:0xe6d8ba,red:0xc87c69,blue:0x89b4c5};
function part(id,base=[0,0,0],ex=[0,0,0],rotates=true,cover=false){const p=new T.Group();p.name=id;(rotates?turn:g).add(p);pecas[id]=p;meta[id]={base,ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.62,metalness:.28}),x=new T.Mesh(geo,mat);x.position.set(...xyz);x.userData.base=mat.color.clone();x.castShadow=x.receiveShadow=true;p.add(x);geos.add(geo);mats.add(mat);return x;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,xyz),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function bar(p,a,b,w,c){const av=V(a),bv=V(b),d=bv.clone().sub(av),x=box(p,[d.length(),w,w],c,av.add(bv).multiplyScalar(.5).toArray());x.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.normalize());return x;}
function lattice(p,L,w){for(const y of [-w/2,w/2])for(const z of [-w/2,w/2])bar(p,[0,y,z],[L,y,z],.095,C.bronze);for(let i=0;i<Math.ceil(L/.8);i++){const a=i*L/Math.ceil(L/.8),b=(i+1)*L/Math.ceil(L/.8);for(const z of [-w/2,w/2]){bar(p,[a,-w/2,z],[b,w/2,z],.055,C.bronze);bar(p,[a,-w/2,z],[a,w/2,z],.055,C.bronze);}bar(p,[a,-w/2,-w/2],[a,-w/2,w/2],.055,C.bronze);}}
const base=part('base',[0,0,0],[0,-.5,0],false);box(base,[m.torre?3.8:5.6,.35,2.8],C.green,[0,.175,0]);
if(m.torre){const mast=part('torre',[0,.35,0],[-.6,0,0],false);for(const x of [-.55,.55])for(const z of [-.55,.55])bar(mast,[x,0,z],[x,m.H-.35,z],.13,C.bronze);for(let y=0;y<m.H-1;y+=1){for(const z of [-.55,.55])bar(mast,[-.55,y,z],[.55,y+1,z],.09,C.bronze);for(const x of [-.55,.55])bar(mast,[x,y,-.55],[x,y+1,.55],.09,C.bronze);}}else{for(const x of [-1.8,1.8])for(const z of [-1.36,1.36]){const p=part('roda'+(x>0?'F':'T')+(z>0?'D':'E'),[x,.58,z],[0,0,Math.sign(z)*.6],false);const w=cyl(p,.55,.38,C.dark);w.rotation.x=PI/2;const hub=cyl(p,.27,.4,C.steel);hub.rotation.x=PI/2;}for(const x of [-2,2])for(const z of [-1,1]){const p=part('patola'+(x>0?'F':'T')+(z>0?'D':'E'),[x,.45,z*1.8],[0,0,z*.5],false);box(p,[.23,.22,1.5],C.steel,[0,0,-z*.3]);box(p,[.5,.16,.5],C.green,[0,-.33,z*.5]);}}
const slew=part('coroa',[0,m.H-.28,0],[0,.4,0]);cyl(slew,.8,.35,C.dark);cyl(slew,.68,.38,C.steel);const cab=part('cabine',[.0,m.H-.15,.8],[0,0,.8],true,true);box(cab,[.9,1, .75],C.green,[0,.45,0]);box(cab,[.76,.53,.04],C.blue,[0,.62,.39]);
const counter=part('contrapeso',[-1.8,m.H,0],[-.65,.3,0]);box(counter,[1.25,.7,1.25],C.cream);const rear=part('contraLanca',[-2.35,m.H,0],[-.4,.2,0]);lattice(rear,2.35,.42);
const boom=part('lanca',[0,m.H,0],[0,.65,0]);if(m.torre)lattice(boom,m.max,.58);else box(boom,[4,.48,.55],C.green,[2,0,0]);const segments=[];if(!m.torre)for(let i=0;i<3;i++){const p=part('telescopio'+i,[0,m.H,0],[0,.4+i*.2,0]);box(p,[3.3,.4-i*.065,.46-i*.07],i%2?C.green:C.steel,[1.65,0,0]);segments.push(p);}
const trolley=part('carro',[0,m.H,0],[0,0,.55]);box(trolley,[.55,.28,.64],C.green);for(const z of [-.35,.35]){const wh=cyl(trolley,.13,.10,C.dark,[0,.13,z]);wh.rotation.x=PI/2;}
const pulley=part('poliaPonta',[0,m.H,0],[0,0,.5]);const wheel=cyl(pulley,.24,.19,C.bronze);wheel.rotation.x=PI/2;const drum=part('tambor',[-.9,m.H+.32,0],[0,.65,0]);const d=cyl(drum,m.raioTambor,.55,C.steel);d.rotation.x=PI/2;for(let i=0;i<6;i++){const q=cyl(drum,m.raioTambor+.025,.025,C.dark,[0,0,-.22+i*.088]);q.rotation.x=PI/2;}
const rope=part('cabo',[0,0,0],[.35,0,0]);cyl(rope,.022,1,C.dark);const hook=part('gancho',[0,0,0],[.5,0,0]);box(hook,[.25,.19,.24],C.bronze,[0,-.10,0]);const hk=mesh(hook,new T.TorusGeometry(.115,.035,8,22,PI*1.6),C.steel,[0,-.27,0]);hk.rotation.z=.5;const load=part('carga',[0,0,0],[.6,0,0]);box(load,[.9,.65,.75],C.cream,[0,-.62,0]);for(const z of [-.33,.33])box(load,[.94,.05,.06],C.green,[0,-.6,z]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);turn.rotation.y=s.giro;for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.set(...a.base);p.rotation.set(0,0,0);p.scale.set(1,1,1);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);if(view==='isolado'&&!iso.size)p.visible=['lanca','carro','cabo','gancho','poliaPonta','tambor'].includes(id)||id.startsWith('telescopio');p.traverse(z=>{if(!z.isMesh)return;z.material.color.copy(z.userData.base);if(hi.has(id))z.material.color.lerp(new T.Color(C.red),.55);z.material.opacity=view==='transparente'&&a.cover?.22:1;z.material.transparent=z.material.opacity<1;z.material.depthWrite=!z.material.transparent;});}
boom.rotation.z=s.inclinacao;segments.forEach((p,i)=>{const start=(s.comprimentoLanca-3.3)*(i+1)/3;p.position.set(start*Math.cos(s.inclinacao),m.H+start*Math.sin(s.inclinacao),0);p.rotation.z=s.inclinacao;});trolley.position.set(s.alcance,s.alturaPonta,0);if(!m.torre)trolley.visible=false;pulley.position.set(s.alcance,s.alturaPonta,0);drum.rotation.z=s.anguloTambor;rope.position.set(s.alcance,s.alturaPonta-s.cabo/2,0);rope.scale.y=s.cabo;hook.position.set(s.alcance,s.alturaGancho,0);load.position.copy(hook.position);if(s.carga===0)load.visible=false;if(s.acimaReferencia&&f.marcadores)load.traverse(z=>{if(z.isMesh)z.material.color.set(C.red);});for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,q] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const v=f[key][id];if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);q.set(q.x+v[0],q.y+v[1],q.z+v[2]);}}last=s;return s;}
function ponto(id){g.updateWorldMatrix(true,true);if(portas[id])return pecas[portas[id].parte].localToWorld(V([0,0,0]));if(!pontos[id])throw RangeError('ponto');return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02GuindastesV1={...core,versao:'1.0.0',criar,criarTorre:o=>criar({...o,tipo:'torre'}),criarMovel:o=>criar({...o,tipo:'movel'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02GuindastesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02GuindastesV1",false);

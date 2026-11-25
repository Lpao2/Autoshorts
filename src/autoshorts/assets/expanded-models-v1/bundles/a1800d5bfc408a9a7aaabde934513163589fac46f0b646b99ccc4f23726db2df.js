;(function(){if(Object.hasOwn(K,"MPM02BombeamentoRuralV1")||Object.hasOwn(window,"MPM02BombeamentoRuralV1"))throw Error("Expanded namespace occupied: "+"MPM02BombeamentoRuralV1");})();
/* M02.086 | SI, Y vertical | candidato educacional, sem solver de rede. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,G=9.81,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(x,m)=>((x%m)+m)%m;
const tipos=['superficie','submersivel'],falhas=['normal','semEnergia','semAgua','registroFechado','rotacaoReduzida'],vistas=['montado','corte','transparente','isolado'];
function num(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}function en(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const tipo=en(o.tipo,'superficie',tipos,'tipo');return {tipo,rpmRef:num(o.rpmRef,2900,100,10000,'rpmRef'),alturaRef:num(o.alturaRef,tipo==='superficie'?30:55,1,200,'alturaRef'),vazaoRef:num(o.vazaoRef,.004,.00001,.1,'vazaoRef'),alturaEstatica:num(o.alturaEstatica,tipo==='superficie'?10:25,0,200,'alturaEstatica'),resistencia:num(o.resistencia,1e6,0,1e10,'resistencia'),rendimento:num(o.rendimento,.65,.05,1,'rendimento'),densidade:num(o.densidade,1000,500,1500,'densidade'),escala:num(o.escala,1,.001,100,'escala')};}
function pontoOperacao(m,rpm,hs,k,fault='normal') { const n=rpm*(fault==='semEnergia'?0:fault==='rotacaoReduzida'?.55:1),H0=m.alturaRef*(n/m.rpmRef)**2,kb=m.alturaRef/m.vazaoRef**2,dry=fault==='semAgua',closed=fault==='registroFechado',Q=dry||closed||H0<=hs?0:Math.sqrt((H0-hs)/(kb+k)),H=dry?0:H0-kb*Q*Q,ph=m.densidade*G*Q*H,ps=Q>0?ph/m.rendimento:0;return {rpm:n,altura:H,alturaFechamento:H0,alturaSistema:hs+k*Q*Q,vazao:Q,potenciaHidraulica:ph,potenciaEixoEstimada:ps,perdasEstimadas:ps-ph,torqueEstimado:n?ps/(n*TAU/60):0,pressaoEquivalente:m.densidade*G*H,semFluxo:Q===0,potenciaSemFluxoNaoModelada:Q===0&&n>0}; }
function simular(t,f={},m=modelo()){const u=num(t,0,0,1e8,'tempo')*num(f.velocidade,1,0,10000,'velocidade'),rpm=num(f.rpm,m.rpmRef,0,12000,'rpm'),hs=num(f.alturaEstatica,m.alturaEstatica,0,200,'alturaEstatica'),k=num(f.resistencia,m.resistencia,0,1e10,'resistencia'),tf=num(f.instanteFalha,120,0,1e10,'instanteFalha'),fault=en(f.falha,'normal',falhas,'falha'),d=en(f.direcao,1,[-1,1],'direcao'),pre=Math.min(u,tf),post=Math.max(0,u-tf),a=pontoOperacao(m,rpm,hs,k),b=pontoOperacao(m,rpm,hs,k,fault),s=u>=tf?b:a;return {...s,tipo:m.tipo,tempo:u,falha:u>=tf?fault:'normal',alturaEstatica:hs,resistencia:k,volume:a.vazao*pre+b.vazao*post,energiaEstimada:a.potenciaEixoEstimada*pre+b.potenciaEixoEstimada*post,angulo:d*TAU/60*(a.rpm*pre+b.rpm*post),direcaoVisual:d,rendimento:m.rendimento};}
const core={modelo,pontoOperacao,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02BombeamentoRuralV1)return;
function criar(o={}){const m=modelo(o),sub=m.tipo==='submersivel',g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),V=a=>new T.Vector3(...a),C={green:0x769b83,steel:0xb8cbd1,dark:0x344b41,blue:0x75b5d0,amber:0xd1aa71,soil:0xb28e67,red:0xc37c69};g.name='M02.086 '+m.tipo;g.scale.setScalar(m.escala);let disposed=false,last;
function part(id,cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;const i=Object.keys(pecas).length;meta[id]={cover,ex:V([((i%3)-1)*.32,(i%2?1:-1)*.26,((i%5)-2)*.22])};return p;}
function mesh(p,h,c,pos=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color:c,roughness:.72,opacity:op,transparent:op<1,depthWrite:op===1}),x=new T.Mesh(h,mat);x.position.set(...pos);x.userData.base=mat.color.clone();x.userData.op=op;p.add(x);geos.add(h);mats.add(mat);return x;}
const box=(p,s,c,pos,op)=>mesh(p,new T.BoxGeometry(...s),c,pos,op),cyl=(p,r,h,c,pos,op)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,op);function bar(p,a,b,r,c,op=1){const A=V(a),B=V(b),d=B.clone().sub(A),x=cyl(p,r,d.length(),c,A.clone().add(B).multiplyScalar(.5).toArray(),op);x.quaternion.setFromUnitVectors(V([0,1,0]),d.normalize());return x;}
const base=part('base');box(base,[3.9,.12,1.65],C.soil,[0,-.06,0]);const well=part('poco',true);for(const z of [-.53,.53])box(well,[1.04,1.65,.10],C.soil,[-1.25,-.825,z]);box(well,[.1,1.65,1.06],C.soil,[-1.77,-.825,0]);box(well,[.1,1.65,1.06],C.soil,[-.73,-.825,0]);box(well,[1.14,.10,1.14],C.green,[-1.25,.05,0]);const water=part('aguaFonte');box(water,[.92,1.05,.92],C.blue,[-1.25,-1.08,0],.4);
const pc=sub?[-1.25,-.95,0]:[-.35,.28,0],axis=sub?[0,1,0]:[1,0,0],ax=V(axis),motor=part('motor',true),pos=(v)=>V(pc).addScaledVector(ax,v).toArray();function axisCyl(p,r,h,c,v){let x=cyl(p,r,h,c,pos(v));x.quaternion.setFromUnitVectors(V([0,1,0]),ax);return x;}
axisCyl(motor,.18,.40,C.green,-.27);for(let i=0;i<6;i++)axisCyl(motor,.195,.016,C.dark,-.45+i*.065);const casing=part('carcaca',true);axisCyl(casing,.235,.28,C.green,.05);const rotor=part('rotor'),pivot=new T.Group();pivot.position.set(...pc);pivot.quaternion.setFromUnitVectors(V([0,1,0]),ax);rotor.add(pivot);const spin=new T.Group();pivot.add(spin);cyl(spin,.19,.024,C.steel,[0,0,0]);for(let i=0;i<6;i++){const a=i*TAU/6;box(spin,[.125,.05,.027],C.amber,[.105*Math.cos(a),.025,.105*Math.sin(a)]).rotation.y=-a+.5;}const shaft=part('eixo');axisCyl(shaft,.038,.45,C.steel,-.13);
const tank=part('reservatorio',true);box(tank,[.85,.10,.85],C.green,[1.35,.61,0]);cyl(tank,.43,.65,C.green,[1.35,1,0],.40);for(const x of [1.0,1.7])for(const z of [-.32,.32])bar(tank,[x,0,z],[x,.61,z],.035,C.green);const tankWater=part('aguaDestino');cyl(tankWater,.39,.30,C.blue,[1.35,.81,0],.5);
const path=sub?[[-1.25,-.75,0],[-1.25,.18,0],[-.55,.18,0],[.45,.18,0],[.45,1.45,0],[1.35,1.45,0],[1.35,1.27,0]]:[[-1.25,-1.30,0],[-1.25,.28,0],[-.59,.28,0],[-.1,.28,0],[.45,.28,0],[.45,1.45,0],[1.35,1.45,0],[1.35,1.27,0]];
const pipe=part('tubulacao');for(let i=1;i<path.length;i++)bar(pipe,path[i-1],path[i],.045,C.steel,.55);const valve=part('registro');cyl(valve,.105,.12,C.amber,[.45,.75,0]);const lever=new T.Group();lever.position.set(.45,.75,.04);valve.add(lever);box(lever,[.20,.035,.048],C.red,[.06,0,.05]);const filter=part('filtro');cyl(filter,.075,.16,C.dark,sub?[-1.25,-1.22,0]:[-1.25,-1.3,0]);const gauge=part('manometro');cyl(gauge,.095,.034,C.steel,[.45,1.12,.09]).rotation.x=PI/2;const needle=new T.Group();needle.position.set(.45,1.12,.12);gauge.add(needle);box(needle,[.013,.07,.009],C.red,[0,.028,0]);
const flow=part('fluxo'),drops=Array.from({length:34},()=>mesh(flow,new T.SphereGeometry(.018,8,6),C.blue));const segs=path.slice(1).map((b,i)=>({a:V(path[i]),b:V(b),len:V(path[i]).distanceTo(V(b))})),length=segs.reduce((a,b)=>a+b.len,0);function at(u){let v=mod(u,length);for(const s of segs){if(v<=s.len)return s.a.clone().lerp(s.b,v/s.len);v-=s.len;}return segs.at(-1).b.clone();}
const pontos={centro:[0,.05,0],entrada:path[0],saida:path.at(-1),bomba:pc,camera:[3,2.4,4]},portas={entrada:{tipo:'fluido',normal:[0,-1,0],diametro:.09},saida:{tipo:'fluido',normal:[0,-1,0],diametro:.09}},set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=en(f.vista,'montado',vistas,'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),hide=set(f.ocultar);for(const [id,p] of Object.entries(pecas)){p.position.copy(meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);p.visible=!(view==='corte'&&meta[id].cover)&&(!iso.size||iso.has(id))&&!hide.has(id)&&!(view==='isolado'&&!iso.size&&!hi.has(id));p.traverse(x=>{if(x.isMesh){x.material.color.copy(x.userData.base);if(hi.has(id))x.material.color.lerp(new T.Color(C.amber),.65);x.material.opacity=view==='transparente'&&meta[id].cover?.18:x.userData.op;x.material.transparent=x.material.opacity<1;x.material.depthWrite=!x.material.transparent;}});for(const [key,val] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);val.set(val.x+a[0],val.y+a[1],val.z+a[2]);}}
spin.rotation.y=s.angulo*.035;lever.rotation.z=s.falha==='registroFechado'?PI/2:0;needle.rotation.z=PI/2-clamp(s.altura/m.alturaRef,0,1)*PI;water.visible=water.visible&&s.falha!=='semAgua';for(let i=0;i<drops.length;i++){drops[i].visible=s.vazao>0;drops[i].position.copy(at(i*length/drops.length+s.volume*500));}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray(),diametro:portas[id].diametro*m.escala};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02BombeamentoRuralV1={...core,versao:'1.0.0',criar,criarSuperficie:o=>criar({...o,tipo:'superficie'}),criarSubmersivel:o=>criar({...o,tipo:'submersivel'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02BombeamentoRuralV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02BombeamentoRuralV1",false);

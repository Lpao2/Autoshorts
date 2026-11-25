;(function(){if(Object.hasOwn(K,"MPM02EscadasV1")||Object.hasOwn(window,"MPM02EscadasV1"))throw Error("Expanded namespace occupied: "+"MPM02EscadasV1");})();
/* M02.070 — Three.js r160; geometria procedural original. */
(function(root){'use strict';
const PI=Math.PI,G=9.81,mod=(x,l)=>((x%l)+l)%l;
const faults=['normal','semEnergia','travado','corrimaoLento','emergencia'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,opts,k){x=x===undefined?d:x;if(!opts.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const tipo=e(o.tipo,'larga',['larga','compacta'],'tipo'),H=n(o.altura,3,1,6,'altura'),a=n(o.inclinacao,30,15,35,'inclinacao')*PI/180,r=.38,b=.85,X=H/Math.tan(a),D=H/Math.sin(a),top=2*b+D,L=2*top+2*PI*r,N=Math.ceil(L/.42),passo=L/N;return {tipo,H,a,r,b,X,D,top,L,N,passo,largura:tipo==='larga'?1:.65,escala:n(o.escala,1,.01,20,'escala'),eficiencia:n(o.eficiencia,.85,.2,1,'eficiencia'),atrito:n(o.atrito,180,0,2000,'atrito')};}
function percurso(s,m){if(!Number.isFinite(s))throw RangeError('s');s=mod(s,m.L);const {b,X,H,D,r,top}=m,arc=PI*r;function upper(q){if(q<b)return {x:q-b,y:0,theta:0};if(q<b+D){const u=(q-b)/D;return {x:X*u,y:H*u,theta:m.a};}return {x:X+q-b-D,y:H,theta:0};}if(s<top)return {...upper(s),trecho:'util'};s-=top;if(s<arc){const a=s/r;return {x:X+b+r*Math.sin(a),y:H-r+r*Math.cos(a),theta:-a,trecho:'curvaAlta'};}s-=arc;if(s<top){const p=upper(top-s);return {...p,y:p.y-2*r,theta:p.theta-PI,trecho:'retorno'};}s-=top;const a=s/r;return {x:-b-r*Math.sin(a),y:-r-r*Math.cos(a),theta:PI-a,trecho:'curvaBaixa'};}
function simular(t,f={},m=modelo()){t=n(t,0,0,1e6,'t');const v=n(f.vel, .5,0,.75,'vel'),dir=e(f.direcao,1,[-1,1],'direcao'),rate=n(f.velocidade,1,0,10,'velocidade'),tempo=t*rate,fa=e(f.falha,'normal',faults,'falha'),at=n(f.falhaEm,0,0,1e6,'falhaEm'),active=tempo>=at,stop=active&&['semEnergia','travado','emergencia'].includes(fa),elapsed=stop?at:tempo,slow=active&&fa==='corrimaoLento',s=dir*v*elapsed,hand=dir*v*(slow?at+.65*(tempo-at):elapsed),speed=stop?0:dir*v,handSpeed=slow?.65*speed:speed,occ=n(f.ocupacao,.5,0,1,'ocupacao'),mass=n(f.massaPessoa,75,30,150,'massaPessoa'),people=occ*m.D/m.passo,Fg=people*mass*G*Math.sin(m.a),Pgrav=Fg*speed,Pfric=m.atrito*Math.abs(speed),Pmech=Pgrav+Pfric,Pin=Pmech>=0?Pmech/m.eficiencia:Pmech*m.eficiencia;return {tempo,falha:fa,ativo:active,parado:stop||v===0,deslocamento:s,deslocamentoCorrimao:hand,velocidade:speed,velCorrimao:handSpeed,anguloRoda:-s/m.r,pessoasEquivalentes:people,forcaGravidade:Fg,potenciaGravitacional:Pgrav,potenciaAtrito:Pfric,potenciaMecanica:Pmech,potenciaEntrada:Pin,perdas:Pin-Pmech,passo:m.passo,capacidadeNominal:3600*Math.abs(speed)/m.passo,poses:Array.from({length:m.N},(_,i)=>percurso(i*m.passo+s,m))};}
const core={modelo,percurso,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02EscadasV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),pontos={},portas={},steps=[],chains=[],handMarks=[],wheels=[];let last,disposed=false;const C={green:0x80a58e,steel:0xb9cbd1,dark:0x40564c,bronze:0xd0aa74,cream:0xe5d9bc,blue:0x83b2c6,red:0xc77b67},V=x=>new T.Vector3(...x);g.name='M02.070 '+m.tipo;g.scale.setScalar(m.escala);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={base,ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.62,metalness:.25}),x=new T.Mesh(geo,mat);x.position.set(...xyz);x.userData.base=mat.color.clone();x.castShadow=x.receiveShadow=true;p.add(x);geos.add(geo);mats.add(mat);return x;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,xyz),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function bar(p,a,b,w,c){const av=V(a),bv=V(b),d=bv.clone().sub(av),x=box(p,[d.length(),w,w],c,av.add(bv).multiplyScalar(.5).toArray());x.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.normalize());return x;}
function trace(p,z,offset,c,w){const pts=Array.from({length:Math.ceil(m.L/.12)},(_,i)=>{const a=percurso(i*m.L/Math.ceil(m.L/.12),m);return [a.x,a.y+offset,z]});for(let i=0;i<pts.length;i++)bar(p,pts[i],pts[(i+1)%pts.length],w,c);}
const W=m.largura,frame=part('estrutura',[0,0,0],[0,-.4,0]);for(const z of [-W/2-.16,W/2+.16]){bar(frame,[-m.b,-m.r,z],[0,-m.r,z],.12,C.green);bar(frame,[0,-m.r,z],[m.X,m.H-m.r,z],.15,C.green);bar(frame,[m.X,m.H-m.r,z],[m.X+m.b,m.H-m.r,z],.12,C.green);}for(const x of [-m.b,m.X+m.b])box(frame,[.65,.15,W+.6],C.green,[x,(x<0?0:m.H)-.8,0]);
const rails=part('guias',[0,0,0],[0,-.35,0]);for(const z of [-W/2-.04,W/2+.04])trace(rails,z,0,C.steel,.045);
for(const side of [-1,1]){const z=side*(W/2+.13),panel=part(side<0?'painelTras':'painelFrente',[0,0,0],[0,0,side*.65],true);const b=bar(panel,[-m.b,-m.r,z],[0,-m.r,z],.07,C.green);const q=box(panel,[m.D,.7,.05],C.green,[m.X/2,m.H/2-.36,z]);q.rotation.z=m.a;for(const x of [-m.b/2,m.X+m.b/2])box(panel,[m.b,.7,.05],C.green,[x,(x<0?0:m.H)-.36,z]);const hand=part(side<0?'corrimaoTras':'corrimaoFrente',[0,0,0],[0,.35,side*.35]);trace(hand,z,.88,C.dark,.065);for(let i=0;i<20;i++){const p=mesh(hand,new T.SphereGeometry(.042,8,6),C.bronze);handMarks.push({p,i,z});}for(let i=0;i<9;i++){const x=m.X*i/8,y=m.H*i/8;bar(hand,[x,y,z],[x,y+.88,z],.045,C.steel);}const chain=part(side<0?'correnteTras':'correnteFrente',[0,0,0],[0,-.15,side*.25]);for(let i=0;i<m.N;i++){const p=box(chain,[m.passo*.55,.065,.08],C.bronze);chains.push({p,i,z:side*(W/2+.02)});}}
for(let i=0;i<m.N;i++){const p=part('degrau'+i,[0,0,0],[0,.3+(i%3)*.07,0]);box(p,[m.passo*.72,.095,W],C.steel,[0,.045,0]);box(p,[.07,.13,W],C.dark,[-m.passo*.34,-.035,0]);for(let j=0;j<9;j++)box(p,[m.passo*.68,.013,.014],C.dark,[0,.099,-W*.44+j*W*.11]);steps.push(p);}
for(const [id,x,y] of [['rodaInferior',-m.b,-m.r],['rodaSuperior',m.X+m.b,m.H-m.r]]){const p=part(id,[x,y,0],[0,0,.4]);const disk=cyl(p,m.r,.19,C.green);disk.rotation.x=PI/2;for(let i=0;i<12;i++){const a=i*PI/6,q=box(p,[.06,.10,.22],C.bronze,[m.r*.86*Math.cos(a),m.r*.86*Math.sin(a),0]);q.rotation.z=a;}wheels.push(p);}
const motor=part('motor',[m.X+m.b,m.H-m.r,-.38],[0,.5,-.45]);const mo=cyl(motor,.2,.4,C.green);mo.rotation.x=PI/2;const brake=part('freio',[m.X+m.b,m.H-m.r,.3],[.4,0,.4]);box(brake,[.22,.3,.18],C.bronze);for(const [id,x,y] of [['patamarInferior',-m.b-.3,0],['patamarSuperior',m.X+m.b+.3,m.H]]){const p=part(id,[x,y,0],[x<0?-.3:.3,0,0]);box(p,[.6,.11,W+.44],C.cream,[0,.03,0]);for(let i=0;i<12;i++)box(p,[.18,.014,.018],C.bronze,[x<0?.20:-.20,.095,-W*.45+i*W*.082]);}
pontos.centro=[m.X/2,m.H/2,0];pontos.camera=[m.X/2,m.H/2+3,8];pontos.entrada=[-m.b-.3,.1,0];pontos.saida=[m.X+m.b+.3,m.H+.1,0];pontos.acionamento=[0,0,0];portas.acionamento={parte:'motor',tipo:'mecanica',normal:[0,0,1]};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.set(...a.base).addScaledVector(V(a.ex),ex);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);if(view==='isolado'&&!iso.size)p.visible=id.startsWith('degrau')||id.startsWith('roda')||id.startsWith('corrente');p.traverse(z=>{if(!z.isMesh)return;z.material.color.copy(z.userData.base);if(hi.has(id))z.material.color.lerp(new T.Color(C.red),.55);z.material.opacity=view==='transparente'&&a.cover?.22:1;z.material.transparent=z.material.opacity<1;z.material.depthWrite=!z.material.transparent;});}steps.forEach((p,i)=>{const a=s.poses[i];p.position.x+=a.x;p.position.y+=a.y;p.rotation.z=a.trecho==='util'?0:a.theta;if(view==='montado'&&!iso.size&&!ex&&a.trecho!=='util')p.visible=false;});chains.forEach(({p,i,z})=>{const a=s.poses[i];p.position.set(a.x,a.y-.04,z);p.rotation.z=a.theta;});handMarks.forEach(({p,i,z})=>{const a=percurso(i*m.L/20+s.deslocamentoCorrimao,m);p.position.set(a.x,a.y+.88,z);p.visible=!!f.marcadores&&(a.trecho==='util'||view!=='montado');});wheels.forEach(p=>p.rotation.z=s.anguloRoda);if(f.marcadores&&s.parado)brake.traverse(z=>{if(z.isMesh)z.material.color.set(C.red);});for(const [id,p] of Object.entries(pecas))for(const [key,q] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const v=f[key][id];if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);q.set(q.x+v[0],q.y+v[1],q.z+v[2]);}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?V(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02EscadasV1={...core,versao:'1.0.0',criar,criarLarga:o=>criar({...o,tipo:'larga'}),criarCompacta:o=>criar({...o,tipo:'compacta'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02EscadasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02EscadasV1",false);

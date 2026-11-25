;(function(){if(Object.hasOwn(K,"MPM02EsteirasV1")||Object.hasOwn(window,"MPM02EsteirasV1"))throw Error("Expanded namespace occupied: "+"MPM02EsteirasV1");})();
/* M02.072 – Three.js r160; transportador didático, sem dimensionamento industrial. */
(function(root){'use strict';
const PI=Math.PI,G=9.81,mod=(x,l)=>((x%l)+l)%l, faults=['normal','semEnergia','travada','patinagem','semCarga'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,opts,k){x=x===undefined?d:x;if(!opts.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const tipo=e(o.tipo,'plana',['plana','inclinada'],'tipo'),L=n(o.comprimento,4,2,8,'comprimento'),r=n(o.raio,.16,.1,.25,'raio'),W=n(o.largura,.65,.4,1.2,'largura'),a=tipo==='plana'?0:n(o.inclinacao,20,5,30,'inclinacao')*PI/180,N=Math.floor(L/.6),esp=.025;return {tipo,L,r,W,a,N,passo:L/N,esp,circuito:2*L+2*PI*r,escala:n(o.escala,1,.01,20,'escala'),eficiencia:n(o.eficiencia,.85,.2,1,'eficiencia'),atrito:n(o.atrito,80,0,500,'atrito')};}
function percurso(s,m){if(!Number.isFinite(s))throw RangeError('s');s=mod(s,m.circuito);const {L,r}=m;if(s<L)return {x:s,y:r,theta:0,trecho:'superior'};s-=L;if(s<PI*r){const q=s/r;return {x:L+r*Math.sin(q),y:r*Math.cos(q),theta:-q,trecho:'curvaSaida'};}s-=PI*r;if(s<L)return {x:L-s,y:-r,theta:-PI,trecho:'retorno'};s-=L;const q=s/r;return {x:-r*Math.sin(q),y:-r*Math.cos(q),theta:-PI-q,trecho:'curvaEntrada'};}
function simular(t,f={},m=modelo()){t=n(t,0,0,1e6,'t');const tempo=t*n(f.velocidade,1,0,10,'velocidade'),v=n(f.vel,.5,0,2,'vel'),dir=e(f.direcao,1,[-1,1],'direcao'),falha=e(f.falha,'normal',faults,'falha'),at=n(f.falhaEm,2,0,1e6,'falhaEm'),ativo=tempo>=at,stop=ativo&&['semEnergia','travada'].includes(falha),slip=ativo&&falha==='patinagem'?n(f.patinagem,.65,0,1,'patinagem'):0,drive=stop?0:dir*v,belt=drive*(1-slip),before=Math.min(tempo,at),after=Math.max(0,tempo-at),sd=dir*v*(before+(stop?0:after)),sb=dir*v*(before+(stop?0:after*(1-slip))),count=ativo&&falha==='semCarga'?0:Math.round(n(f.ocupacao,.75,0,1,'ocupacao')*m.N),mass=n(f.massaPeca,20,0,100,'massaPeca'),Fg=count*mass*G*Math.sin(m.a),Pgrav=Fg*belt,Pfric=m.atrito*Math.abs(belt),Pslip=Math.abs(Fg+dir*m.atrito)*Math.abs(drive-belt),Pmech=Pgrav+Pfric+Pslip,Pin=Pmech>=0?Pmech/m.eficiencia:Pmech*m.eficiencia;
return {tempo,falha,ativo,parado:stop||v===0,velCorreia:belt,velTambor:drive,deslocamento:sb,deslocamentoTambor:sd,anguloMotor:-sd/m.r,anguloRetorno:-sb/m.r,patinagem:slip,quantidade:count,massaTotal:count*mass,capacidadeNominal:3600*Math.abs(belt)/m.passo,pecasHora:count*3600*Math.abs(belt)/m.L,kgHora:count*mass*3600*Math.abs(belt)/m.L,forcaGravidade:Fg,potenciaGravidade:Pgrav,potenciaAtrito:Pfric,potenciaPatinagem:Pslip,potenciaMecanica:Pmech,potenciaEntrada:Pin,perdasMotor:Pin-Pmech,poses:Array.from({length:m.N},(_,i)=>({x:mod((i+.5)*m.passo+sb,m.L),ativo:i<count}))};}
const core={modelo,percurso,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02EsteirasV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),axis=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),marks=[],cargo=[],rollers=[],V=x=>new T.Vector3(...x);let last,disposed=false;g.name='M02.072 '+m.tipo;g.scale.setScalar(m.escala);g.add(axis);axis.rotation.z=m.a;axis.position.y=.85;const C={green:0x789e88,steel:0xb8cbd0,dark:0x3d5148,belt:0x536d60,bronze:0xd1ab75,cream:0xe4d6b8,red:0xc77b67,blue:0x86b2c5};
function part(id,base=[0,0,0],ex=[0,0,0],cover=false,world=false){const p=new T.Group();p.name=id;(world?g:axis).add(p);pecas[id]=p;meta[id]={base,ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.65,metalness:.2}),x=new T.Mesh(geo,mat);x.position.set(...xyz);x.userData.base=mat.color.clone();x.castShadow=x.receiveShadow=true;p.add(x);geos.add(geo);mats.add(mat);return x;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,xyz),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
const {L,r,W,esp}=m;const frame=part('estrutura',[0,0,0],[0,-.25,0]);for(const z of [-W/2-.08,W/2+.08])box(frame,[L+.5,.13,.08],C.green,[L/2,-.06,z]);for(const [i,x] of [.2,L/2,L-.2].entries()){const p=part('suporte'+i,[x*Math.cos(m.a),0,0],[0,-.2,0],false,true),h=.85+x*Math.sin(m.a)-.18;for(const z of [-W/2-.08,W/2+.08]){box(p,[.09,h,.09],C.green,[0,h/2,z]);box(p,[.23,.07,.23],C.green,[0,.035,z]);}box(p,[.1,.09,W+.35],C.steel,[0,h*.48,0]);}
function drum(id,x){const p=part(id,[x,0,0],[0,0,.35]);const a=cyl(p,r-esp/2,W+.05,C.steel);a.rotation.x=PI/2;const shaft=cyl(p,.045,W+.32,C.dark);shaft.rotation.x=PI/2;box(p,[.035,.035,W+.06],C.bronze,[0,r-.026,0]);return p;}
const drive=drum('tamborMotor',L),tail=drum('tamborRetorno',0);for(let i=1;i<=Math.floor(L/.45);i++){const x=i*L/(Math.floor(L/.45)+1),p=part('rolete'+i,[x,r-.075,0],[0,-.2,0]);const q=cyl(p,.06,W,C.steel);q.rotation.x=PI/2;box(p,[.025,.02,W+.01],C.bronze,[0,.049,0]);rollers.push(p);}
const belt=part('correia',[0,0,0],[0,.28,0]);const verts=[],idx=[],samples=[];for(const start of [0,L,L+PI*r,2*L+PI*r]){const len=(start===0||start===L+PI*r)?L:PI*r;const count=len===L?Math.ceil(L/.13):32;for(let i=0;i<count;i++)samples.push(percurso(start+i*len/count,m));}for(const p of samples){const nx=-Math.sin(p.theta),ny=Math.cos(p.theta);for(const [off,z] of [[esp/2,-W/2],[esp/2,W/2],[-esp/2,W/2],[-esp/2,-W/2]])verts.push(p.x+nx*off,p.y+ny*off,z);}for(let i=0;i<samples.length;i++){const j=(i+1)%samples.length;for(let k=0;k<4;k++){const h=(k+1)%4;idx.push(i*4+k,j*4+k,j*4+h,i*4+k,j*4+h,i*4+h);}}const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setIndex(idx);geom.computeVertexNormals();const strip=mesh(belt,geom,C.belt);strip.material.side=T.DoubleSide;
const cover=part('protecoes',[0,0,0],[0,0,.5],true);for(const z of [-W/2-.12,W/2+.12])box(cover,[L+.4,.29,.055],C.green,[L/2,0,z]);const motor=part('motor',[L,-.10,W/2+.27],[0,0,.5]);const mo=cyl(motor,.14,.33,C.green);mo.rotation.x=PI/2;for(let i=0;i<7;i++)box(motor,[.24,.025,.028],C.dark,[0,.12,-.13+i*.043]);box(motor,[.35,.32,.14],C.steel,[0,0,-.21]);
const count=Math.ceil(m.circuito/.22);for(let i=0;i<count;i++){const p=part('marca'+i,[0,0,0],[0,.30,0]);box(p,[.035,.008,W*.82],C.bronze);marks.push(p);}for(let i=0;i<m.N;i++){const p=part('carga'+i,[0,0,0],[0,.36,0]);box(p,[m.passo*.55,.24,W*.6],C.cream,[0,.12,0]);box(p,[.035,.245,W*.61],C.bronze,[0,.12,0]);cargo.push(p);}
const pontos={centro:[L/2,r,0],camera:[L/2,2,3],entrada:[0,r+esp/2,0],saida:[L,r+esp/2,0]},portas={entrada:{tipo:'material',normal:[-1,0,0]},saida:{tipo:'material',normal:[1,0,0]}};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.set(...a.base);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);if(view==='isolado'&&!iso.size)p.visible=['correia','tamborMotor','tamborRetorno'].includes(id)||id.startsWith('marca');p.traverse(z=>{if(!z.isMesh)return;z.material.color.copy(z.userData.base);if(hi.has(id))z.material.color.lerp(new T.Color(C.red),.55);z.material.opacity=view==='transparente'&&a.cover?.22:1;z.material.transparent=z.material.opacity<1;z.material.depthWrite=!z.material.transparent;});}drive.rotation.z=s.anguloMotor;tail.rotation.z=s.anguloRetorno;rollers.forEach(p=>p.rotation.z=-s.deslocamento/.06);marks.forEach((p,i)=>{const a=percurso(i*m.circuito/count+s.deslocamento,m);p.position.set(a.x-Math.sin(a.theta)*(esp/2+.005),a.y+Math.cos(a.theta)*(esp/2+.005),0);p.rotation.z=a.theta;p.visible=p.visible&&(f.marcadores!==false);});cargo.forEach((p,i)=>{p.position.set(s.poses[i].x,r+esp/2,0);p.visible=p.visible&&s.poses[i].ativo;});for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,q] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const v=f[key][id];if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);q.set(q.x+v[0],q.y+v[1],q.z+v[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return axis.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(axis.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02EsteirasV1={...core,versao:'1.0.0',criar,criarPlana:o=>criar({...o,tipo:'plana'}),criarInclinada:o=>criar({...o,tipo:'inclinada'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02EsteirasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02EsteirasV1",false);

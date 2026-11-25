;(function(){if(Object.hasOwn(K,"MPM02PivoV1")||Object.hasOwn(window,"MPM02PivoV1"))throw Error("Expanded namespace occupied: "+"MPM02PivoV1");})();
/* M02.085 | SI, Y up | irrigação por anéis equivalentes; candidato. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,rad=PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,m)=>((x%m)+m)%m;
const tipos=['completo','setorial'],falhas=['normal','bombaParada','torreTravada','bicoEntupido','pressaoBaixa'],vistas=['montado','corte','transparente','isolado'];
function num(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}function integer(x,d,a,b,k){x=num(x,d,a,b,k);if(!Number.isInteger(x))throw RangeError(k);return x;}function en(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const tipo=en(o.tipo,'completo',tipos,'tipo'),raio=num(o.raio,24,8,120,'raio'),torres=integer(o.torres,3,2,5,'torres'),porVao=integer(o.porVao,4,2,6,'porVao'),setor=tipo==='completo'?360:num(o.setor,120,30,300,'setor'),N=torres*porVao,area=PI*raio*raio*setor/360;return {tipo,raio,torres,porVao,N,setor,area,altura:num(o.altura,2.6,1.8,5,'altura'),raioRoda:num(o.raioRoda,.38,.25,.6,'raioRoda'),vazaoNominal:num(o.vazaoNominal,.003,1e-5,.1,'vazaoNominal'),pressaoNominal:num(o.pressaoNominal,2e5,1e4,6e5,'pressaoNominal'),escala:num(o.escala,1,.001,100,'escala')};}
function anel(i,m){const a=m.raio*i/m.N,b=m.raio*(i+1)/m.N;return {interno:a,externo:b,raio:Math.sqrt((a*a+b*b)/2),area:m.area*(2*i+1)/(m.N*m.N),peso:(2*i+1)/(m.N*m.N)};}
function pose(dist,m,d=1){const span=m.setor*rad,a=dist/m.raio;if(m.tipo==='completo')return d*a;const u=mod(a,2*span);return d*(-span/2+(u<=span?u:2*span-u));}
function simular(t,f={},m=modelo()){const u=num(t,0,0,1e8,'tempo')*num(f.velocidade,1,0,1e4,'velocidade'),v=num(f.velPonta,.02,0,2,'velPonta'),d=en(f.direcao,1,[-1,1],'direcao'),p=num(f.pressao,m.pressaoNominal,0,6e5,'pressao'),tf=num(f.instanteFalha,120,0,1e10,'instanteFalha'),fault=en(f.falha,'normal',falhas,'falha'),idx=integer(f.indiceFalha,m.N-1,0,m.N-1,'indiceFalha'),pre=Math.min(u,tf),post=Math.max(0,u-tf),real=u>=tf?fault:'normal',stop=real==='torreTravada',dist=v*(stop?pre:u),theta=pose(dist,m,d),span=m.setor*rad,base=m.vazaoNominal*Math.sqrt(p/m.pressaoNominal),factor=kind=>kind==='bombaParada'?0:kind==='pressaoBaixa'?.5:1;
const emissores=Array.from({length:m.N},(_,i)=>{const a=anel(i,m),q0=base*a.peso,q1=q0*factor(fault)*(fault==='bicoEntupido'&&i===idx?0:1),q=q0*factor(real)*(real==='bicoEntupido'&&i===idx?0:1),volume=q0*pre+q1*post;return {...a,i,vazao:q,volume,laminaMedia:volume/a.area*1000};});const Q=emissores.reduce((s,e)=>s+e.vazao,0),V=emissores.reduce((s,e)=>s+e.volume,0),moving=v>0&&!stop,velAngular=moving?(m.tipo==='setorial'&&mod(dist/m.raio,2*span)>=span?-1:1)*d*v/m.raio:0,areaPercorrida=m.area*Math.min(1,dist/(m.raio*span)),laminaPassagem=moving?Q*(m.raio*span/v)/m.area*1000:null,radial=emissores.map(e=>e.vazao/e.area),media=Q/m.area,uniformidadeRadial=media?Math.min(...radial)/media:null;return {tipo:m.tipo,tempo:u,angulo:theta,anguloInicial:pose(0,m,d),velAngular,velPonta:moving?v:0,distanciaPonta:dist,area:m.area,areaPercorrida,vazao:Q,volume:V,pressao:p*factor(real)**2,laminaMedia:V/m.area*1000,laminaPassagem,uniformidadeRadial,emissores,falha:real,torreParada:!moving};}
const core={modelo,anel,pose,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02PivoV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x779b81,dark:0x394e43,steel:0xb9cbd0,amber:0xd0ad74,blue:0x72b5d0,soil:0xa78560};g.name='M02.085 '+m.tipo;g.scale.setScalar(m.escala);let disposed=false,last;const V=x=>new T.Vector3(...x);function part(id,mobile=false,cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;const i=Object.keys(pecas).length;meta[id]={mobile,cover,ex:V([((i%3)-1)*.7,(i%2?1:-1)*.7,((i%5)-2)*.5])};return p;}function mesh(p,h,c,pos=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color:c,roughness:.72,transparent:op<1,opacity:op,depthWrite:op===1}),x=new T.Mesh(h,mat);x.position.set(...pos);x.userData.base=mat.color.clone();x.userData.op=op;p.add(x);geos.add(h);mats.add(mat);return x;}const box=(p,s,c,pos,op)=>mesh(p,new T.BoxGeometry(...s),c,pos,op),cyl=(p,r,h,c,pos,op)=>mesh(p,new T.CylinderGeometry(r,r,h,20),c,pos,op);function bar(p,a,b,r,c){const A=V(a),B=V(b),delta=B.clone().sub(A),x=cyl(p,r,delta.length(),c,A.clone().add(B).multiplyScalar(.5).toArray());x.quaternion.setFromUnitVectors(V([0,1,0]),delta.normalize());return x;}
const H=m.altura,R=m.raio,W=m.raioRoda,span=R/m.torres,base=part('base');box(base,[2,.18,2],C.soil,[0,.09,0]);for(const x of [-.65,.65])for(const z of [-.65,.65])bar(base,[x,.18,z],[0,H,0],.065,C.green);const entrada=part('entrada');bar(entrada,[-1.5,.25,0],[0,.25,0],.11,C.dark);bar(entrada,[0,.25,0],[0,H,0],.11,C.steel);const valvula=part('valvula');cyl(valvula,.19,.18,C.amber,[-.75,.27,0]).rotation.z=PI/2;const cab=part('cabeca',true,true);cyl(cab,.24,.25,C.green,[0,H,0]);const tubo=part('tubo',true);bar(tubo,[0,H,0],[R,H,0],.12,C.steel);const tr=part('trelica',true);for(let i=0;i<m.torres;i++){const a=i*span,b=(i+1)*span,mid=(a+b)/2;for(const z of [-.25,.25]){bar(tr,[a,H,z],[mid,H+.52,z],.045,C.green);bar(tr,[mid,H+.52,z],[b,H,z],.045,C.green);bar(tr,[a,H,z],[b,H,z],.035,C.green);bar(tr,[mid,H+.52,z],[mid,H,z],.035,C.green);}}
const wheels=[];for(let i=0;i<m.torres;i++){const x=(i+1)*span,p=part('torre'+i,true);for(const z of [-.65,.65])bar(p,[x,H,0],[x,W+.12,z],.075,C.green);bar(p,[x,W,-.88],[x,W,.88],.09,C.steel);const motor=part('motor'+i,true,true);box(motor,[.44,.33,.38],C.green,[x,W+.25,0]);for(let j=0;j<2;j++){const w=part('roda'+i+'_'+j,true),pivot=new T.Group();pivot.position.set(x,W,j===0?-.88:.88);w.add(pivot);cyl(pivot,W,.21,C.dark,[0,0,0]).rotation.z=PI/2;cyl(pivot,W*.55,.23,C.steel,[0,0,0]).rotation.z=PI/2;for(let k=0;k<10;k++){const a=k*TAU/10;box(pivot,[.24,.045,.09],C.green,[0,W*Math.cos(a),W*Math.sin(a)]).rotation.x=a;}wheels.push({pivot,x});}}
const emit=[],drops=[];for(let i=0;i<m.N;i++){const x=anel(i,m).raio,p=part('emissor'+i,true);bar(p,[x,H,0],[x,H-.48,0],.025,C.dark);cyl(p,.08,.08,C.amber,[x,H-.5,0]);emit.push(p);const water=part('jato'+i,true),ds=[];for(let k=0;k<14;k++)ds.push(mesh(water,new T.SphereGeometry(.04,8,6),C.blue));drops.push(ds);}
const coverage=part('cobertura');const geom=new T.BufferGeometry(),arr=new Float32Array(96*9);geom.setAttribute('position',new T.BufferAttribute(arr,3));const disk=mesh(coverage,geom,C.blue,[0,.018,0],.14);disk.material.side=T.DoubleSide;disk.frustumCulled=false;const pontos={centro:[0,H/2,0],entrada:[-1.5,.25,0],camera:[R*.75,R*.65,R*.9]},portas={entrada:{tipo:'fluido',normal:[-1,0,0]}};const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=en(f.vista,'montado',vistas,'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),hide=set(f.ocultar);for(const [id,p] of Object.entries(pecas)){p.position.set(0,0,0);p.quaternion.identity();p.scale.set(1,1,1);const k=meta[id];if(k.mobile)p.rotation.y=-s.angulo;p.position.addScaledVector(k.ex,ex);p.visible=!(view==='corte'&&k.cover)&&(!iso.size||iso.has(id))&&!hide.has(id)&&!(view==='isolado'&&!iso.size&&!hi.has(id));p.traverse(x=>{if(x.isMesh){x.material.color.copy(x.userData.base);if(hi.has(id))x.material.color.lerp(new T.Color(C.blue),.65);x.material.opacity=view==='transparente'&&k.cover?.18:x.userData.op;x.material.transparent=x.material.opacity<1;x.material.depthWrite=!x.material.transparent;}});for(const [key,val] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);val.set(val.x+a[0],val.y+a[1],val.z+a[2]);}}
for(const w of wheels)w.pivot.rotation.x=(s.angulo-s.anguloInicial)*w.x/W;for(let i=0;i<m.N;i++){const e=s.emissores[i];if(!e.vazao)emit[i].traverse(x=>{if(x.isMesh)x.material.color.lerp(new T.Color(0xc47c67),.5)});for(let k=0;k<14;k++){const u=mod(k/14+s.tempo*.7+i*.071,1),a=k*2.399963;const x=drops[i][k];x.visible=e.vazao>0;x.position.set(e.raio+Math.cos(a)*u*(e.externo-e.interno)*.5,(H-.54)*(1-u)+Math.sin(PI*u)*.1,Math.sin(a)*u*(e.externo-e.interno)*.5);}}
const start=m.tipo==='completo'?0:-m.setor*rad/2,spanA=m.setor*rad;for(let i=0;i<96;i++){const a=start+spanA*i/96,b=start+spanA*(i+1)/96;arr.set([0,0,0,R*Math.cos(a),0,R*Math.sin(a),R*Math.cos(b),0,R*Math.sin(b)],i*9);}geom.attributes.position.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingSphere();last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02PivoV1={...core,versao:'1.0.0',criar,criarCompleto:o=>criar({...o,tipo:'completo'}),criarSetorial:o=>criar({...o,tipo:'setorial'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02PivoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02PivoV1",false);

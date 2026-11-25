;(function(){if(Object.hasOwn(K,"MPM02AspersaoV1")||Object.hasOwn(window,"MPM02AspersaoV1"))throw Error("Expanded namespace occupied: "+"MPM02AspersaoV1");})();
/* M02.084 | SI, Y up. Modelo de área média, sem solução hidráulica ou balística real. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,rad=PI/180,mod=(x,m)=>((x%m)+m)%m,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tipos=['fixo','rotativo'],falhas=['normal','bicoEntupido','rotorTravado','pressaoBaixa','bombaParada'],vistas=['montado','corte','transparente','isolado'];
function num(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x}function en(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x}
function modelo(o={}){const tipo=en(o.tipo,'rotativo',tipos,'tipo');return {tipo,raio:num(o.raio,tipo==='fixo'?3:8,.5,20,'raio'),setor:num(o.setor,tipo==='fixo'?180:360,30,360,'setor'),vazaoNominal:num(o.vazaoNominal,tipo==='fixo'?.00012:.0003,1e-6,.005,'vazaoNominal'),pressaoNominal:num(o.pressaoNominal,2e5,1e4,6e5,'pressaoNominal'),rpm:num(o.rpm,2,0,30,'rpm'),escala:num(o.escala,1,.01,100,'escala')};}
function angulo(t,m,d){const a=m.setor*rad,x=t*m.rpm*TAU/60*d;if(m.setor===360)return mod(x,TAU);const z=mod(x+a/2,2*a);return (z<=a?z:2*a-z)-a/2;}
function regime(m,p,vento,fault){const pe=p*(fault==='bombaParada'?0:fault==='pressaoBaixa'?.25:1),ratio=pe/m.pressaoNominal,q=m.vazaoNominal*Math.sqrt(ratio)*(fault==='bicoEntupido'?.25:1),r=q>0?m.raio*Math.sqrt(ratio):0,perda=q*clamp(.025*vento,0,.5),setor=m.tipo==='rotativo'&&(fault==='rotorTravado'||m.rpm===0)?Math.min(12,m.setor):m.setor,area=PI*r*r*setor/360;return {pressao:pe,vazao:q,raio:r,perda,util:q-perda,setor,area,precipitacao:area?(q-perda)/area*3.6e6:0};}
function simular(t,f={},m=modelo()){const u=num(t,0,0,1e8,'tempo')*num(f.velocidade,1,0,1e4,'velocidade'),p=num(f.pressao,2e5,0,6e5,'pressao'),vento=num(f.vento,0,0,20,'vento'),d=en(f.direcao,1,[-1,1],'direcao'),fault=en(f.falha,'normal',falhas,'falha'),tf=num(f.instanteFalha,120,0,1e10,'instanteFalha'),pre=Math.min(u,tf),post=Math.max(0,u-tf),a=regime(m,p,vento,'normal'),b=regime(m,p,vento,fault),active=u>=tf,cur=active?b:a,real=active?fault:'normal',locked=m.tipo==='rotativo'&&(real==='rotorTravado'||real==='bombaParada'||p===0),tt=locked?Math.min(u,real==='rotorTravado'||real==='bombaParada'?tf:0):u,theta=m.tipo==='fixo'?0:angulo(tt,m,d),volumeEntrada=a.vazao*pre+b.vazao*post,volumeUtil=a.util*pre+b.util*post,volumePerda=a.perda*pre+b.perda*post;return {...cur,tipo:m.tipo,tempo:u,falha:real,angulo:theta,volumeEntrada,volumeUtil,volumePerda,rotorParado:locked||m.rpm===0};}
const core={modelo,angulo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02AspersaoV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x779b81,dark:0x394e43,steel:0xb9cbd0,amber:0xd0ad74,blue:0x72b5d0,soil:0xa78560};g.name='M02.084 '+m.tipo;g.scale.setScalar(m.escala);let disposed=false,last;const V=x=>new T.Vector3(...x),sz=.22;function part(id,cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;const i=Object.keys(pecas).length;meta[id]={cover,ex:V([((i%3)-1)*.22,(i%2?1:-1)*.25,((i%5)-2)*.1])};return p;}function mesh(p,h,c,pos=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color:c,roughness:.72,transparent:op<1,opacity:op,depthWrite:op===1}),x=new T.Mesh(h,mat);x.position.set(...pos);x.userData.base=mat.color.clone();x.userData.op=op;p.add(x);geos.add(h);mats.add(mat);return x;}const box=(p,s,c,pos,op)=>mesh(p,new T.BoxGeometry(...s),c,pos,op),cyl=(p,r,h,c,pos,op)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,op);const base=part('base');cyl(base,.22,.08,C.green,[0,.04,0]);const tubo=part('tubo');const pipe=cyl(tubo,.045,.65,C.dark,[-.325,.08,0]);pipe.rotation.z=PI/2;const corpo=part('corpo',true);cyl(corpo,.095,.44,C.green,[0,.30,0]);const eixo=part('eixo');cyl(eixo,.03,.49,C.steel,[0,.32,0]);const valvula=part('valvula');cyl(valvula,.06,.08,C.amber,[0,.12,0]);const cabeca=part('cabeca');cyl(cabeca,.13,.09,C.dark,[0,.56,0]);const bico=part('bico');box(bico,[.19,.055,.075],C.amber,[.105,.59,0]);const giro=part('engrenagem');cyl(giro,.074,.035,C.amber,[0,.47,0]);for(let i=0;i<12;i++){const a=i*TAU/12;const x=box(giro,[.025,.038,.023],C.steel,[.08*Math.cos(a),.47,.08*Math.sin(a)]);x.rotation.y=-a;}const jatos=part('jatos');const drops=[];for(let i=0;i<12;i++){const line=[];for(let k=0;k<18;k++)line.push(mesh(jatos,new T.SphereGeometry(.024,8,6),C.blue));drops.push(line);}const area=part('cobertura');const ag=new T.BufferGeometry();const arr=new Float32Array(96*9);ag.setAttribute('position',new T.BufferAttribute(arr,3));const cov=mesh(area,ag,C.blue,[0,.012,0],.16);cov.material.side=T.DoubleSide;const solo=part('solo');box(solo,[1.25,.08,1.25],C.soil,[0,-.06,0]);const pontos={centro:[0,.32,0],entrada:[-.65,.08,0],bico:[0,.59,0],camera:[1.8,1.6,2.1]},portas={entrada:{tipo:'fluido',normal:[-1,0,0]}};const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=en(f.vista,'montado',vistas,'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),hide=set(f.ocultar);Object.values(pecas).forEach(p=>{p.position.set(0,0,0);p.quaternion.identity();p.scale.set(1,1,1)});for(const p of [cabeca,bico,giro])p.rotation.y=-s.angulo;const fan=m.tipo==='fixo',start=fan?-m.setor*rad/2:s.angulo-.04,span=fan?m.setor*rad:.08;for(let i=0;i<12;i++){const a=start+span*i/(fan&&m.setor===360?12:11),r=s.raio*(fan?.72+.28*(i%3)/2:.93+.07*(i%2));for(let k=0;k<18;k++){const u=mod(k/18+s.tempo*.8+i*.019,1),x=drops[i][k];x.visible=s.vazao>0&&(fan||i<3);x.position.set((sz+(r-sz)*u)*Math.cos(a),.59*(1-u)+Math.min(2,r*.3)*4*u*(1-u),(sz+(r-sz)*u)*Math.sin(a));}}const center=m.tipo==='rotativo'&&(s.falha==='rotorTravado'||m.rpm===0)?s.angulo:0,begin=center-s.setor*rad/2;for(let i=0;i<96;i++){const a=begin+s.setor*rad*i/96,b=begin+s.setor*rad*(i+1)/96,j=i*9;arr.set([0,0,0,s.raio*Math.cos(a),0,s.raio*Math.sin(a),s.raio*Math.cos(b),0,s.raio*Math.sin(b)],j);}ag.attributes.position.needsUpdate=true;ag.computeVertexNormals();ag.computeBoundingSphere();cov.frustumCulled=false;for(const [id,p] of Object.entries(pecas)){const k=meta[id];p.position.addScaledVector(k.ex,ex);p.visible=!(view==='corte'&&k.cover)&&(!iso.size||iso.has(id))&&!hide.has(id)&&!(view==='isolado'&&!iso.size&&!hi.has(id))&&(!['jatos','cobertura'].includes(id)||s.vazao>0);p.traverse(x=>{if(x.isMesh){x.material.color.copy(x.userData.base);if(hi.has(id))x.material.color.lerp(new T.Color(C.blue),.65);x.material.opacity=view==='transparente'&&k.cover?.18:x.userData.op;x.material.transparent=x.material.opacity<1;x.material.depthWrite=!x.material.transparent;}});for(const [key,val] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);val.set(val.x+a[0],val.y+a[1],val.z+a[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');const pos=ponto(id).toArray();return {...portas[id],pos,normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02AspersaoV1={...core,versao:'1.0.0',criar,criarFixo:o=>criar({...o,tipo:'fixo'}),criarRotativo:o=>criar({...o,tipo:'rotativo'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02AspersaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02AspersaoV1",false);

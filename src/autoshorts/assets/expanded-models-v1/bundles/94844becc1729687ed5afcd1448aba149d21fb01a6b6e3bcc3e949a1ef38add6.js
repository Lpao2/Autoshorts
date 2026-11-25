;(function(){if(Object.hasOwn(K,"MPM02ColheitadeirasV1")||Object.hasOwn(window,"MPM02ColheitadeirasV1"))throw Error("Expanded namespace occupied: "+"MPM02ColheitadeirasV1");})();
/* M02.088 | SI, Y vertical | modelo de balanço didático, não dimensionamento. */
(function(root){'use strict';
const TAU=2*Math.PI,types=['convencional','axial'],faults=['normal','plataformaDegradada','trilhaSobrecarregada','peneiraDegradada','motorParado'],views=['montado','corte','transparente','isolado'];
function num(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function en(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const tipo=en(o.tipo,'convencional',types,'tipo');return {tipo,largura:num(o.largura,4,2,8,'largura'),produtividade:num(o.produtividade,6000,0,25000,'produtividade'),relacaoPalha:num(o.relacaoPalha,1.1,0,4,'relacaoPalha'),capacidade:num(o.capacidade,tipo==='axial'?12:8,.1,50,'capacidade'),tanque:num(o.tanque,2500,1,15000,'tanque'),raioRoda:num(o.raioRoda,.48,.25,.75,'raioRoda'),escala:num(o.escala,1,.001,100,'escala')};}
function simular(t,f={},m=modelo()){
 const u=num(t,0,0,1e7,'tempo')*num(f.velocidade,1,0,1000,'velocidade'),v=num(f.velSolo,1.5,0,8,'velSolo'),rpm=num(f.rpm,650,0,2000,'rpm'),tf=num(f.instanteFalha,8,0,1e10,'instanteFalha'),fault=en(f.falha,'normal',faults,'falha'),dir=en(f.direcao,1,[-1,1],'direcao'),unload=num(f.fracaoDescarga,0,0,1,'fracaoDescarga'),yieldKg=num(f.produtividade,m.produtividade,0,25000,'produtividade')/10000;
 function rates(fault){const stop=fault==='motorParado'||rpm===0,vel=stop?0:v,area=vel*m.largura,g=area*yieldKg,p=g*m.relacaoPalha,header=fault==='plataformaDegradada'?.18:.02,sep=(m.tipo==='axial'?.015:.025)*(fault==='peneiraDegradada'?8:1),cap=m.capacidade*Math.min(1,rpm/650)*(fault==='trilhaSobrecarregada'?.35:1),available=g*(1-header)+p,k=available?Math.min(1,cap/available):1,inG=g*(1-header)*k,inP=p*k,good=inG*(1-sep);return {vel,area,grao:g,palha:p,perdaPlataforma:g*header,graoNaoProcessado:g*(1-header)*(1-k),palhaNaoProcessada:p*(1-k),perdaSeparacao:inG*sep,recolhido:good,palhaSaida:inP,entrada:inG+inP,capacidade:stop?0:cap,rpm:stop?0:rpm};}
 const pre=Math.min(u,tf),post=Math.max(0,u-tf),a=rates('normal'),b=rates(fault),s=u>=tf?b:a,keys=['area','grao','palha','perdaPlataforma','graoNaoProcessado','palhaNaoProcessada','perdaSeparacao','recolhido','palhaSaida','entrada'],tot={};for(const k of keys)tot[k]=a[k]*pre+b[k]*post;const descarga=tot.recolhido*unload,retido=tot.recolhido-descarga,tanque=Math.min(m.tanque,retido),transbordo=Math.max(0,retido-tanque),dist=a.vel*pre+b.vel*post,turn=(a.rpm*pre+b.rpm*post)*TAU/60;
 return {tipo:m.tipo,tempo:u,falha:u>=tf?fault:'normal',direcaoVisual:dir,taxas:s,totais:tot,distancia:dist,descarga,tanque,transbordo,perdasGrao:tot.perdaPlataforma+tot.graoNaoProcessado+tot.perdaSeparacao+transbordo,produtividadeEfetiva:tot.area?10000*(tanque+descarga)/tot.area:0,anguloTrilha:dir*turn,anguloMolinet:dir*turn*.045,anguloRosca:dir*turn*.25,anguloRoda:-dir*dist/m.raioRoda,fracaoDescarga:unload};
}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02ColheitadeirasV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),V=a=>new T.Vector3(...a),C={green:0x779d83,steel:0xb9cbd0,dark:0x43564a,amber:0xd1aa70,soil:0xb28b62,grain:0xe2bb6d,blue:0x84b7cf};g.name='M02.088 '+m.tipo;g.scale.setScalar(m.escala);let disposed=false,last;
 function part(id,pos=[0,0,0],cover=false){const p=new T.Group();p.position.set(...pos);p.name=id;g.add(p);pecas[id]=p;const i=Object.keys(pecas).length;meta[id]={base:V(pos),cover,ex:V([((i%3)-1)*.36,(i%2?1:-1)*.36,((i%5)-2)*.25])};return p;}
 function mesh(p,h,c,pos=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color:c,roughness:.78,opacity:op,transparent:op<1,depthWrite:op===1}),x=new T.Mesh(h,mat);x.position.set(...pos);x.userData.base=mat.color.clone();x.userData.op=op;p.add(x);geos.add(h);mats.add(mat);return x;}
 const box=(p,s,c,pos,op)=>mesh(p,new T.BoxGeometry(...s),c,pos,op),cyl=(p,r,h,c,pos,op)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,op);function axle(p,r,h,c,pos,axis='z'){const x=cyl(p,r,h,c,pos);if(axis==='z')x.rotation.x=Math.PI/2;if(axis==='x')x.rotation.z=Math.PI/2;return x;}function bar(p,a,b,r,c){const A=V(a),B=V(b),d=B.clone().sub(A),x=cyl(p,r,d.length(),c,A.clone().add(B).multiplyScalar(.5).toArray());x.quaternion.setFromUnitVectors(V([0,1,0]),d.normalize());return x;}
 const frame=part('chassi');box(frame,[2.6,.22,1.45],C.green,[0,.66,0]);const skin=part('carcaca',[0,1.24,0],true);box(skin,[2.45,1.0,1.48],C.green,[0,0,0]);const cabin=part('cabine',[.89,1.73,0]);box(cabin,[.68,.67,.84],C.blue,[0,0,0],.65);box(cabin,[.76,.09,.93],C.green,[0,.38,0]);const header=part('plataforma',[1.95,.35,0]);box(header,[.8,.14,m.largura],C.green,[0,0,0]);for(const z of [-m.largura/2,m.largura/2])box(header,[.82,.36,.10],C.green,[0,.12,z]);const cutter=part('barraCorte',[2.38,.36,0]);for(let i=0;i<Math.ceil(m.largura/.12);i++){const z=-m.largura/2+(i+.5)*m.largura/Math.ceil(m.largura/.12);const tooth=box(cutter,[.18,.035,.08],C.steel,[0,0,z]);tooth.rotation.y=.55;}
 const reel=part('molinete',[2.10,.77,0]),rspin=new T.Group();reel.add(rspin);axle(rspin,.065,m.largura,C.steel,[0,0,0]);for(let i=0;i<6;i++){const a=i*TAU/6,y=.30*Math.cos(a),x=.30*Math.sin(a);axle(rspin,.025,m.largura,C.amber,[x,y,0]);for(const z of [-m.largura*.48,m.largura*.48])bar(rspin,[0,0,z],[x,y,z],.025,C.steel);for(let j=0;j<Math.ceil(m.largura/.25);j++)bar(rspin,[x,y,-m.largura/2+(j+.5)*m.largura/Math.ceil(m.largura/.25)],[x*1.25,y*1.25,-m.largura/2+(j+.5)*m.largura/Math.ceil(m.largura/.25)],.011,C.dark);}
 function screw(id,pos,length,axis){const p=part(id,pos),spin=new T.Group();p.add(spin);axle(spin,.08,length,C.steel,[0,0,0],axis);for(let i=0;i<48;i++){const a=i*TAU/12,z=(i/47-.5)*length,x=.15*Math.cos(a),y=.15*Math.sin(a),b=box(spin,[.17,.045,length/47*2],C.amber,axis==='x'?[z,y,x]:[x,y,z]);b.rotation[axis]=a;}return spin;}
 const headerScrew=screw('roscaPlataforma',[1.76,.53,0],m.largura*.95,'z');const feed=part('alimentador',[1.15,.86,0]);const feeder=box(feed,[1.20,.20,.67],C.steel,[0,0,0]);feeder.rotation.z=-.43;const tr=part('trilha',[.05,1.22,0]),tspin=new T.Group();tr.add(tspin);const axis=m.tipo==='axial'?'x':'z';axle(tspin,.20,m.tipo==='axial'?1.60:1.0,C.steel,[0,0,0],axis);for(let i=0;i<8;i++){const a=i*TAU/8;const b=box(tspin,m.tipo==='axial'?[1.50,.065,.07]:[.07,.065,.95],C.amber,m.tipo==='axial'?[0,.22*Math.cos(a),.22*Math.sin(a)]:[.22*Math.sin(a),.22*Math.cos(a),0]);b.rotation[axis]=a;}
 const concave=part('concavo',[.05,1.0,0]);for(let i=0;i<9;i++)box(concave,[m.tipo==='axial'?1.7:.75,.025,.035],C.steel,[0,-.06,i*.10-.4]);const sieve=part('peneira',[-.40,.82,0]);box(sieve,[1.3,.045,1.13],C.steel,[0,0,0]);for(let i=0;i<13;i++)box(sieve,[.035,.045,1.13],C.dark,[-.60+i*.1,.035,0]);const fan=part('ventilador',[-.55,.66,0]),fspin=new T.Group();fan.add(fspin);axle(fspin,.10,.9,C.steel,[0,0,0]);for(let i=0;i<6;i++){const a=i*TAU/6;box(fspin,[.17,.035,.82],C.blue,[.12*Math.cos(a),.12*Math.sin(a),0]).rotation.z=a;}
 const tank=part('tanque',[-.42,1.85,0],true);for(const z of [-.66,.66])box(tank,[1.25,.48,.08],C.green,[0,0,z]);for(const x of [-.62,.62])box(tank,[.08,.48,1.25],C.green,[x,0,0]);box(tank,[1.25,.08,1.25],C.green,[0,-.24,0]);const grains=part('graosTanque',[-.42,1.85,0]),grain=box(grains,[1.13,.40,1.13],C.grain,[0,0,0]);const unload=part('tuboDescarga',[-.64,1.94,0]);bar(unload,[0,0,0],[0,.25,1.75],.075,C.steel);const unloadEnd=part('saidaDescarga',[-.64,2.19,1.75]);bar(unloadEnd,[0,0,0],[0,-.17,0],.07,C.amber);const straw=part('saidaPalha',[-1.24,.83,0]);box(straw,[.23,.26,1.0],C.green,[0,0,0]);
 const wheels=[];for(const x of [-.78,.77])for(const z of [-.79,.79]){const p=part('roda'+wheels.length,[x,m.raioRoda,z]),spin=new T.Group();p.add(spin);axle(spin,m.raioRoda,.26,C.dark,[0,0,0]);axle(spin,m.raioRoda*.55,.28,C.steel,[0,0,0]);for(let i=0;i<12;i++){const a=i*TAU/12;box(spin,[.09,.08,.29],C.dark,[m.raioRoda*.94*Math.cos(a),m.raioRoda*.94*Math.sin(a),0]).rotation.z=a;}box(spin,[.04,m.raioRoda*.8,.30],C.amber,[0,0,0]);wheels.push(spin);}
 const field=part('campo');box(field,[6.8,.12,m.largura+.3],C.soil,[1,-.07,0]);const stalks=[];for(let i=0;i<9;i++)for(let j=0;j<12;j++){const p=new T.Group();field.add(p);bar(p,[0,0,0],[0,.42,0],.012,C.green);box(p,[.047,.09,.045],C.grain,[0,.40,0]);stalks.push({p,i,j});}
 const streams=part('fluxo'),particles=[];for(let i=0;i<42;i++)particles.push(mesh(streams,new T.SphereGeometry(.025,8,6),i<24||i>=36?C.grain:C.amber));const points={centro:[.25,1.1,0],entrada:[2.4,.4,0],saida:[-.64,2.02,1.75],camera:[4,3,5],palha:[-1.4,.83,0]},portas={entrada:{tipo:'material',normal:[1,0,0]},saida:{tipo:'graos',normal:[0,-1,0]},palha:{tipo:'palha',normal:[-1,0,0]}};const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
 function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=en(f.vista,'montado',views,'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),hide=set(f.ocultar);for(const [id,p] of Object.entries(pecas)){p.position.copy(meta[id].base).addScaledVector(meta[id].ex,ex);p.rotation.set(0,0,0);p.visible=!(view==='corte'&&meta[id].cover)&&(!iso.size||iso.has(id))&&!hide.has(id)&&!(view==='isolado'&&!iso.size&&!hi.has(id));p.traverse(x=>{if(x.isMesh){x.material.color.copy(x.userData.base);if(hi.has(id))x.material.color.lerp(new T.Color(C.amber),.65);x.material.opacity=view==='transparente'&&meta[id].cover?.18:x.userData.op;x.material.transparent=x.material.opacity<1;x.material.depthWrite=!x.material.transparent;}});for(const [key,val] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);val.set(val.x+a[0],val.y+a[1],val.z+a[2]);}}
 rspin.rotation.z=s.anguloMolinet;headerScrew.rotation.z=s.anguloRosca;tspin.rotation[axis]=s.anguloTrilha;fspin.rotation.z=s.anguloTrilha*1.4;wheels.forEach(w=>w.rotation.z=s.anguloRoda);cutter.position.z+=.025*Math.sin(s.anguloTrilha*2);sieve.position.x+=.025*Math.sin(s.anguloTrilha);grain.scale.y=Math.max(.001,s.tanque/m.tanque);grain.position.y=-.2+.2*grain.scale.y;grain.visible=s.tanque>0;for(const {p,i,j} of stalks){const x=2.45+((i*.19-s.distancia)%1.71+1.71)%1.71;p.position.set(x,0,-m.largura/2+(j+.5)*m.largura/12);p.visible=true;}for(let i=0;i<particles.length;i++){const p=particles[i],a=((i/particles.length+Math.abs(s.anguloTrilha)/90)%1);p.visible=i<24?s.taxas.entrada>0:i<36?s.taxas.palhaSaida>0:s.taxas.recolhido*s.fracaoDescarga>0;if(i<12)p.position.set(2.1-2.1*a,.49+.78*a,Math.sin(i*3)*.25);else if(i<24)p.position.set(-.1-.4*a,1.2+.63*a,Math.sin(i*3)*.27);else if(i<36)p.position.set(-.65-.9*a,.8-.4*a,Math.sin(i*3)*.38);else p.position.set(-.64,2.02-1.7*a,1.75);}last=s;return s;}
 function ponto(id){if(!points[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(points[id]));}function porta(id){if(!portas[id])throw RangeError('porta');const pos=ponto(id);return {...portas[id],pos:pos.toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos:points,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02ColheitadeirasV1={...core,versao:'1.0.0',criar,criarConvencional:o=>criar({...o,tipo:'convencional'}),criarAxial:o=>criar({...o,tipo:'axial'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02ColheitadeirasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02ColheitadeirasV1",false);

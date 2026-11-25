;(function(){if(Object.hasOwn(K,"MPM02EnvaseV1")||Object.hasOwn(window,"MPM02EnvaseV1"))throw Error("Expanded namespace occupied: "+"MPM02EnvaseV1");})();
/* M02.077 — Máquinas de envase indexadas. Three.js r160, Y up, SI. */
(function(root){'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},faults=['normal','semFrasco','bicoEntupido','vazaoBaixa','travada'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,vs,k){x=x===undefined?d:x;if(!vs.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const tipo=e(o.tipo,'linear',['linear','rotativa'],'tipo'),m={tipo,bicos:tipo==='linear'?1:2,capacidade:n(o.capacidade,.00065,.00015,.002,'capacidade'),alvo:n(o.alvo,.0005,.00005,.002,'alvo'),vazao:n(o.vazao,.00025,.00001,.002,'vazao'),enchimento:n(o.enchimento,2,.2,12,'enchimento'),aproximacao:n(o.aproximacao,.3,.1,2,'aproximacao'),recuo:n(o.recuo,.3,.1,2,'recuo'),indexacao:n(o.indexacao,1,.2,5,'indexacao'),densidade:n(o.densidade,1000,100,2500,'densidade'),tolerancia:n(o.tolerancia,.02,0,.2,'tolerancia'),escala:n(o.escala,1,.01,100,'escala')};if(m.alvo>m.capacidade)throw RangeError('alvo > capacidade');return m;}
function pose(m,slot,lane,progress=0){const k=slot+progress;if(m.tipo==='linear')return [(k-1)*.32,0,0];const a=2*PI*(2*k+lane)/6;return [.47*Math.cos(a),0,.47*Math.sin(a)];}
function simular(t,f={},m=modelo()){
 const tempo=n(t,0,0,1e7,'tempo')*n(f.velocidade,1,0,100,'velocidade'),fault=e(f.falha,'normal',faults,'falha'),vazao=n(f.vazao,m.vazao,0,.002,'vazao'),alvo=n(f.alvo,m.alvo,.00001,m.capacidade,'alvo'),T=m.aproximacao+m.enchimento+m.recuo+m.indexacao,clock=fault==='travada'?0:tempo,cycle=Math.floor(clock/T),u=clock-cycle*T,fill=clamp(u-m.aproximacao,0,m.enchimento),idx=Math.max(0,u-m.aproximacao-m.enchimento-m.recuo)/m.indexacao,progress=smooth(idx),down=u<m.aproximacao?smooth(u/m.aproximacao):u<m.aproximacao+m.enchimento?1:1-smooth((u-m.aproximacao-m.enchimento)/m.recuo),phase=fault==='travada'?'parada':u<m.aproximacao?'aproximacao':u<m.aproximacao+m.enchimento?'envase':u<m.aproximacao+m.enchimento+m.recuo?'recuo':'indexacao';
 const lanes=Array.from({length:m.bicos},(_,i)=>{const present=!(fault==='semFrasco'&&i===0),flow=!present||fault==='bicoEntupido'&&i===0?0:vazao*(fault==='vazaoBaixa'?.45:1),dose=Math.min(alvo,flow*m.enchimento),volume=Math.min(alvo,flow*fill),open=phase==='envase'&&present&&flow>0&&volume<alvo,good=present&&dose>=alvo*(1-m.tolerancia);return {i,presente:present,vazao:flow,volume,dose,valvula:open,aprovado:good};});
 const frascos=[];for(let slot=0;slot<3;slot++)for(const p of lanes){const volume=slot===0?0:slot===1?p.volume:cycle>0?p.dose:0;frascos.push({id:`frasco${slot}_${p.i}`,slot,lane:p.i,presente:p.presente&&(slot!==2||cycle>0),volume,pos:pose(m,slot,p.i,progress)});}
 const soma=(fn)=>lanes.reduce((a,p)=>a+fn(p),0),total=soma(p=>cycle*p.dose+p.volume),cheios=cycle*soma(p=>Number(p.aprovado)),rejeitados=cycle*soma(p=>Number(p.presente&&!p.aprovado));
 return {tempo:clock,periodo:T,ciclo:cycle,fase:phase,progresso:progress,bicoDescida:down,alvo,linhas:lanes,frascos,volumeTotal:total,massaTotal:total*m.densidade,volumeAtual:soma(p=>p.volume),vazaoAtual:soma(p=>p.valvula?p.vazao:0),frascosProcessados:cheios+rejeitados,aprovados:cheios,rejeitados,ausentes:cycle*soma(p=>Number(!p.presente)),capacidadeNominal:m.bicos*3600/T,producaoAprovada: fault==='travada'?0:soma(p=>Number(p.aprovado))*3600/T,falha:fault};
}
const core={modelo,simular,pose};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02EnvaseV1)return;
function criar(o={}){const m=modelo(o),rot=m.tipo==='rotativa',g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x799c85,steel:0xbacdd1,dark:0x3b5148,amber:0xd2ab73,blue:0x77b5cd,cream:0xe2d2b2,red:0xc57b68};g.name='M02.077 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;
const V=x=>new T.Vector3(...x),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0],opacity=1){const mat=new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.16,transparent:opacity<1,opacity,depthWrite:opacity===1}),q=new T.Mesh(geo,mat);q.position.set(...pos);q.castShadow=opacity===1;q.receiveShadow=true;q.userData.base=mat.color.clone();q.userData.opacity=opacity;p.add(q);geos.add(geo);mats.add(mat);return q;}
const box=(p,s,c,pos)=>mesh(p,new T.BoxGeometry(...s),c,pos),cyl=(p,r,h,c,pos,op=1,open=false)=>mesh(p,new T.CylinderGeometry(r,r,h,32,1,open),c,pos,op);
function rod(p,a,b,r,c){const D=V(b).sub(V(a)),q=cyl(p,r,D.length(),c,V(a).addScaledVector(D,.5).toArray());q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return q;}
const base=part('base',[0,-.08,0]);box(base,rot?[1.3,.09,1.3]:[1.42,.09,.45],C.green,[0,.055,0]);for(const x of [-.48,.48])for(const z of (rot?[-.48,.48]:[-.15,.15]))box(base,[.065,.07,.065],C.dark,[x,.035,z]);
const conveyor=part(rot?'carrossel':'esteira',[0,.08,0]);if(rot){cyl(conveyor,.59,.055,C.steel,[0,.18,0]);cyl(conveyor,.09,.12,C.green,[0,.12,0]);for(let j=0;j<3;j++)for(let i=0;i<2;i++){const p=pose(m,j,i);cyl(conveyor,.083,.012,C.dark,[p[0],.213,p[2]]);}}else{box(conveyor,[1.30,.065,.30],C.dark,[.13,.18,0]);for(let i=0;i<23;i++)box(conveyor,[.012,.006,.29],C.steel,[-.49+i*.055,.216,0]);}
const frame=part('estrutura',[0,0,-.12]);for(const x of [-.57,.57])box(frame,[.046,.64,.046],C.green,[x,.44,-.19]);box(frame,[1.17,.045,.13],C.green,[0,.75,-.12]);
const tank=part('reservatorio',[0,.14,-.1]);cyl(tank,.10,.21,C.steel,[0,.885,-.12]);cyl(tank,.112,.025,C.green,[0,.995,-.12]);const pipe=part('tubulacao',[0,.07,.09]);rod(pipe,[0,.78,-.12],[0,.7,-.12],.012,C.amber);
const panel=part('painel',[.09,0,.04]);box(panel,[.16,.15,.06],C.green,[.59,.57,-.10]);const lamp=cyl(panel,.018,.008,C.blue,[.59,.545,-.063]);lamp.rotation.x=PI/2;box(panel,[.11,.045,.007],C.dark,[.59,.61,-.065]);
const cover=part('protecao',[0,0,.16],true);mesh(cover,new T.BoxGeometry(rot?1.15:1.1,.40,.012),C.blue,[0,.43,rot?.64:.19],.18);
const radius=.048,bodyH=m.capacidade/(PI*radius*radius),bottom=.22,top=bottom+bodyH+.045,nozzles=[],bottles=[];
for(let i=0;i<m.bicos;i++){const p=pose(m,1,i),x=p[0],z=p[2],sp=part('sensor'+i,[.055,.03,.04]);box(sp,[.035,.035,.035],C.dark,[x+.078,top-.025,z]);const valve=part('valvula'+i,[0,.10,.035]);cyl(valve,.034,.07,C.green,[x,top+.20,z]);rod(pipe,[0,.7,-.12],[x,top+.235,z],.009,C.amber);const nozzle=part('bico'+i,[0,.06,.08]);cyl(nozzle,.017,.10,C.steel,[x,top+.10,z]);cyl(nozzle,.008,.065,C.amber,[x,top+.025,z]);const jet=part('jato'+i,[0,0,0]);const j=cyl(jet,.005,1,C.blue,[x,top,z]);nozzles.push({nozzle,valve,sp,jet,j,x,z});}
for(let slot=0;slot<3;slot++)for(let i=0;i<m.bicos;i++){const id=`frasco${slot}_${i}`,p=part(id,[.03*slot,.055,.06]),li=part(`liquido${slot}_${i}`,[.03*slot,.055,.06]);cyl(p,radius,bodyH,C.blue,[0,bottom+bodyH/2,0],.28,true);cyl(p,radius,.005,C.blue,[0,bottom,0],.38);const shoulder=mesh(p,new T.CylinderGeometry(.022,radius,.028,32,1,true),C.blue,[0,bottom+bodyH+.014,0],.28);cyl(p,.022,.017,C.blue,[0,top-.0085,0],.36,true);const fill=cyl(li,radius*.965,1,C.amber,[0,bottom,0],.87);bottles.push({id,p,li,fill});}
const pontos={centro:[0,.50,0],camera:[1.5,1.3,1.5],entrada:rot?pose(m,0,0):[-.65,.22,0],saida:rot?pose(m,2,0):[.65,.22,0],envase:[...pose(m,1,0)],reservatorio:[0,.995,-.12]};if(rot){pontos.entrada[1]=.22;pontos.saida[1]=.22;}pontos.envase[1]=top;const portas={entrada:{tipo:'material',normal:rot?[1,0,0]:[-1,0,0]},saida:{tipo:'material',normal:rot?[-.5,0,-Math.sqrt(3)/2]:[1,0,0]},reservatorio:{tipo:'fluido',normal:[0,1,0]}};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);
 for(const [id,p] of Object.entries(pecas)){p.position.set(0,0,0);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);if(view==='isolado'&&!iso.size)p.visible=/^(bico|valvula|frasco|liquido|jato|sensor)/.test(id);p.traverse(q=>{if(!q.isMesh)return;q.material.color.copy(q.userData.base);if(hi.has(id))q.material.color.lerp(new T.Color(C.red),.55);q.material.opacity=view==='transparente'&&meta[id].cover?.08:q.userData.opacity;q.material.transparent=q.material.opacity<1;q.material.depthWrite=!q.material.transparent;});}
 if(rot)conveyor.rotation.y=-s.progresso*2*PI/3;else conveyor.children.slice(1).forEach((q,i)=>q.position.x=-.49+((i*.055+s.progresso*.32)%1.265));
 for(const [i,b] of bottles.entries()){const d=s.frascos[i],h=bodyH*d.volume/m.capacidade;b.p.position.set(...d.pos);b.li.position.copy(b.p.position);b.p.visible=b.p.visible&&d.presente;b.li.visible=b.li.visible&&d.presente&&h>0;b.fill.scale.y=Math.max(1e-8,h);b.fill.position.y=bottom+h/2;}
 for(const [i,a] of nozzles.entries()){const d=s.linhas[i];a.nozzle.position.y=-.04*s.bicoDescida;a.valve.children[0].material.color.set(d.valvula?C.blue:C.green);a.sp.children[0].material.color.set(d.presente?C.green:C.red);a.jet.visible=a.jet.visible&&d.valvula;const y0=top-.047,y1=bottom+bodyH*d.volume/m.capacidade;a.j.position.y=(y0+y1)/2;a.j.scale.y=Math.max(.001,y0-y1);}
 lamp.material.color.set(s.falha==='normal'||s.falha==='semFrasco'?C.blue:C.red);for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02EnvaseV1={...core,versao:'1.0.0',criar,criarLinear:o=>criar({...o,tipo:'linear'}),criarRotativa:o=>criar({...o,tipo:'rotativa'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02EnvaseV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02EnvaseV1",false);

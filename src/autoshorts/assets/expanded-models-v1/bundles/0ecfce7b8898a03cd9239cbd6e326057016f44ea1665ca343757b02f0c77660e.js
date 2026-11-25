;(function(){if(Object.hasOwn(K,"MPM02RefrigeracaoV1")||Object.hasOwn(window,"MPM02RefrigeracaoV1"))throw Error("Expanded namespace occupied: "+"MPM02RefrigeracaoV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,types=['arrefecimento','refrigeracao'],faults=['normal','semAlimentacao','bombaTravada','ventiladorTravado','compressorTravado','vazamento','radiadorObstruido'];
function num(x,d,l,h,n){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<l||x>h)throw RangeError(n);return x;}
function pick(x,d,a,n){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(n);return x;}
function modelo(o={}){return {tipo:pick(o.tipo,'arrefecimento',types,'tipo'),escala:num(o.escala,1,.01,100,'escala'),capacidadeTermica:num(o.capacidadeTermica,18000,100,1e7,'capacidadeTermica'),uaPassivo:num(o.uaPassivo,12,1,1000,'uaPassivo'),uaRadiador:num(o.uaRadiador,240,1,10000,'uaRadiador'),uaGabinete:num(o.uaGabinete,18,1,1000,'uaGabinete'),vazaoRef:num(o.vazaoRef,.22,.001,10,'vazaoRef'),potenciaCompressor:num(o.potenciaCompressor,350,1,10000,'potenciaCompressor'),cp:4180};}
function simular(t,f={},d=modelo()){
 t=Math.max(0,num(t,0,-1e7,1e7,'tempo'));const falha=pick(f.falha,'normal',faults,'falha'),amb=num(f.ambiente,25,-20,60,'ambiente'),inicial=num(f.inicial,d.tipo==='arrefecimento'?85:25,-40,180,'inicial'),carga=num(f.carga,d.tipo==='arrefecimento'?12000:120,0,1e5,'carga'),b=num(f.bomba,1,0,1,'bomba'),fan=num(f.ventilador,1,0,1,'ventilador'),cmd=num(f.compressor,1,0,1,'compressor'),speed=num(f.velocidadeVisual,1,0,20,'velocidadeVisual'),dir=pick(f.direcao,1,[-1,1],'direcao');
 const on=falha!=='semAlimentacao',pump=on&&falha!=='bombaTravada'?b:0,vent=on&&falha!=='ventiladorTravado'?fan:0,leak=falha==='vazamento'?.25:1,block=falha==='radiadorObstruido'?.2:1;
 const cooling=d.tipo==='arrefecimento',flow=cooling?d.vazaoRef*pump*leak:0,ua=cooling?d.uaPassivo+d.uaRadiador*pump*leak*block*(.25+.75*vent):d.uaGabinete;
 const evap=num(f.evaporacao,-5,-35,15,'evaporacao'),cond=amb+num(f.aproximacaoCondensador,15,5,40,'aproximacaoCondensador')+(1-vent)*15; if(!cooling&&cond<=evap)throw RangeError('condensação deve superar evaporação');
 const compressor=!cooling&&on&&falha!=='compressorTravado'?cmd:0,copIdeal=cooling?0:(evap+273.15)/(cond-evap),cop=copIdeal*.42*leak,pe=compressor*d.potenciaCompressor,qEvap=pe*cop,qCond=qEvap+pe;
 const eq=amb+(carga-qEvap)/ua,tau=d.capacidadeTermica/ua,temp=eq+(inicial-eq)*Math.exp(-t/tau),qAmb=ua*(temp-amb),dE=carga-qEvap-qAmb,delta=flow>0?(qAmb-d.uaPassivo*(temp-amb))/(flow*d.cp):0;
 return {tipo:d.tipo,falha,t,ambiente:amb,temperatura:temp,temperaturaInicial:inicial,equilibrio:eq,tau,carga,ua,vazao:flow,calorAmbiente:qAmb,variacaoEnergia:dE,energiaRelativa:d.capacidadeTermica*(temp-amb),temperaturaRetorno:temp-delta,deltaRadiador:delta,potenciaCompressor:pe,calorEvaporador:qEvap,calorCondensador:qCond,foraFaixa:!cooling&&pe>0&&temp<=evap,cop:pe>0?cop:0,copIdeal,evaporacao:evap,condensacao:cond,bomba:pump,ventilador:vent,compressor,thetaBomba:dir*speed*t*pump*TAU*2,thetaVentilador:dir*speed*t*vent*TAU*1.5,thetaCompressor:dir*speed*t*compressor*TAU*2.5,fluxoVisual:cooling?pump*leak:compressor*leak};
}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02RefrigeracaoV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},pontos={centro:[0,.3,0],camera:[2,1.7,3]},portas={},geos=new Set(),mats=new Set();g.name='M02.063 '+d.tipo;g.scale.setScalar(d.escala);let last,disposed=false;const C={green:0x779d86,steel:0xb9cdd0,dark:0x415e54,brass:0xc69b65,hot:0xd88d60,cold:0x6cafd0,base:0x567b67},vec=x=>new T.Vector3(...x);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;pecas[id]=p;meta[id]={base,ex,cover};g.add(p);return p;}
function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.52,metalness:.26,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();m.castShadow=m.receiveShadow=true;p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,s,c,pos)=>mesh(p,new T.BoxGeometry(...s),c,pos);const cyl=(p,r,h,c,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,pos);function tube(p,pts,r,c){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)),64,r,10,false),c);}
const base=part('base',[0,-.07,0],[0,-.18,0]);box(base,[1.82,.12,.91],C.base,[0,0,0]);
function hx(id,x,y,c){const p=part(id,[x,y,0],[Math.sign(x)*.25,0,0]);for(let j=0;j<12;j++)box(p,[.045,.57,.30],C.steel,[-.27+j*.049,0,0]);for(const a of [-.29,.29])box(p,[.055,.66,.34],C.green,[a,0,0]);const q=part(id+'Serpentina',[x,y,0],[0,.18,-.27]);let pts=[];for(let j=0;j<6;j++){const yy=-.25+j*.1;pts.push([j%2===0?-.265:.265,yy,.17],[j%2===0?.265:-.265,yy,.17]);}tube(q,pts,.017,c);return p;}
function fan(x,y){const p=part('ventilador',[x,y,.24],[0,0,.30]);const hub=cyl(p,.06,.055,C.dark,[0,0,0]);hub.rotation.x=PI/2;for(let j=0;j<6;j++){const a=new T.Group();a.rotation.z=j*TAU/6;p.add(a);const m=box(a,[.085,.15,.025],C.green,[0,.115,0]);m.rotation.z=.28;}const guard=part('grade',[x,y,.30],[0,0,.33],true);mesh(guard,new T.TorusGeometry(.235,.012,10,48),C.steel);for(let j=-3;j<=3;j++)box(guard,[.012,.43-Math.abs(j)*.045,.012],C.steel,[j*.062,0,0]);}
function drive(id,x,y){const p=part(id,[x,y,0],[0,-.18,0]);const body=cyl(p,.14,.31,C.green,[0,0,0]);body.rotation.x=PI/2;const cover=part(id+'Tampa',[x,y,.17],[0,0,.27],true);const a=cyl(cover,.135,.04,C.steel,[0,0,0]);a.rotation.x=PI/2;const rotor=part(id+'Rotor',[x,y,.14],[0,0,.23]);const disk=cyl(rotor,.10,.025,C.brass,[0,0,0]);disk.rotation.x=PI/2;for(let j=0;j<6;j++){const b=new T.Group();b.rotation.z=j*TAU/6;rotor.add(b);box(b,[.026,.065,.035],C.steel,[0,.055,.025]);}return rotor;}
const cool=d.tipo==='arrefecimento';let routes=[];
function route(id,pts,c){const p=part(id,[0,0,0],[0,.2,.2]);tube(p,pts,.027,c);routes.push({id,curve:new T.CatmullRomCurve3(pts.map(vec)),color:c});}
if(cool){const hot=part('blocoMotor',[-.58,.39,0],[-.22,0,0]);box(hot,[.38,.53,.42],C.dark,[0,0,0]);for(let j=0;j<4;j++)box(hot,[.43,.035,.47],C.steel,[0,-.19+j*.12,0]);const jacket=part('camisa',[-.58,.39,0],[-.24,0,.3],true);box(jacket,[.39,.54,.035],C.green,[0,0,.23]);hx('radiador',.52,.43,C.hot);fan(.52,.43);drive('bomba',-.03,.18);const reservoir=part('reservatorio',[-.04,.68,0],[0,.2,-.26]);box(reservoir,[.20,.20,.20],0xbccab6,[0,0,0]);box(reservoir,[.09,.035,.09],C.dark,[0,.118,0]);route('ida',[[-.58,.66,0],[-.58,.78,.12],[.52,.78,.12],[.52,.72,0]],C.hot);route('retorno',[[.52,.12,0],[.52,.10,.13],[-.03,.10,.13],[-.58,.12,.13],[-.58,.14,0]],C.cold);}
else{hx('evaporador',-.53,.43,C.cold);hx('condensador',.53,.43,C.hot);fan(.53,.43);drive('compressor',-.05,.18);const v=part('expansao',[0,.76,0],[0,.22,.2]);box(v,[.12,.13,.15],C.brass,[0,0,0]);const knob=cyl(v,.055,.04,C.dark,[0,.08,0]);route('aspiracao',[[-.53,.12,0],[-.53,.08,.12],[-.05,.08,.12],[-.05,.18,0]],C.cold);route('descarga',[[-.05,.28,0],[.15,.29,.13],[.53,.12,.13],[.53,.12,0]],C.hot);route('liquido',[[.53,.72,0],[.53,.76,.12],[0,.76,.12],[0,.76,0]],C.hot);route('expansaoSaida',[[0,.76,0],[-.26,.76,.12],[-.53,.76,.12],[-.53,.72,0]],C.cold);const cover=part('gabinete',[-.53,.43,0],[-.25,0,.3],true);box(cover,[.68,.67,.035],C.green,[0,0,.25]);}
for(const [id,parte,local,normal,tipo] of cool?[['entradaCalor','blocoMotor',[-.19,0,0],[-1,0,0],'termico'],['saidaCalor','radiador',[.29,0,0],[1,0,0],'termico']]:[['entradaCalor','evaporador',[-.29,0,0],[-1,0,0],'termico'],['saidaCalor','condensador',[.29,0,0],[1,0,0],'termico'],['alimentacao','compressor',[0,0,-.155],[0,0,-1],'eletrico']]){pontos[id]=local;portas[id]={parte,normal,tipo};}
const flow=part('fluxo');for(let j=0;j<routes.length;j++)for(let i=0;i<7;i++){const m=mesh(flow,new T.SphereGeometry(.022,10,8),routes[j].color);m.userData.route=j;m.userData.i=i;}
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),e=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(k=>!meta[k].cover).forEach(k=>iso.add(k));for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.base).addScaledVector(vec(m.ex),e);p.rotation.set(0,0,id==='ventilador'?s.thetaVentilador:id==='bombaRotor'?s.thetaBomba:id==='compressorRotor'?s.thetaCompressor:0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&m.cover);p.traverse(z=>{if(!z.isMesh)return;const a=z.material;a.color.copy(z.userData.base);if(hi.has(id))a.color.lerp(new T.Color(0xf5d190),.65);a.opacity=view==='transparente'&&m.cover?.18:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;});}flow.visible=flow.visible&&f.marcadores!==false&&e<.05&&s.fluxoVisual>0;for(const m of flow.children){const r=routes[m.userData.route];m.position.copy(r.curve.getPoint(((m.userData.i/7+s.t*.4*s.fluxoVisual)%1+1)%1));}for(const [id,p] of Object.entries(pecas))for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02RefrigeracaoV1={...core,versao:'1.0.0',criar,criarArrefecimento:o=>criar({...o,tipo:'arrefecimento'}),criarRefrigeracao:o=>criar({...o,tipo:'refrigeracao'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02RefrigeracaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02RefrigeracaoV1",false);

;(function(){if(Object.hasOwn(K,"MPM02MotoresAeroV1")||Object.hasOwn(window,"MPM02MotoresAeroV1"))throw Error("Expanded namespace occupied: "+"MPM02MotoresAeroV1");})();
/* M02.081 — motor aeronáutico; ciclo equivalente didático, SI, Three.js r160. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,types=['turbofan','turboelice'],faults=['normal','semCombustao','compressorDegradado','eixoTravado','fanDegradado'];
function n(v,d,a,b,k){v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k);return v;}
function e(v,d,vs,k){v=v===undefined?d:v;if(!vs.includes(v))throw RangeError(k);return v;}
function modelo(o={}){const tipo=e(o.tipo,'turbofan',types,'tipo');return {tipo,raio:n(o.raio,.35,.15,.8,'raio'),raioHelice:n(o.raioHelice,1.05,.5,2.5,'raioHelice'),escala:n(o.escala,1,.01,100,'escala'),bypass:n(o.bypass,5,.5,12,'bypass'),vazao:n(o.vazao,12,.5,60,'vazao'),densidade:n(o.densidade,1.225,.2,2,'densidade'),cp:1005,gamma:1.4};}
function jato(P,m,V){if(m<=0||P<=0)return {velSaida:V,empuxo:0,potencia:0};const ve=Math.sqrt(V*V+2*P/m);return {velSaida:ve,empuxo:2*P/(ve+V),potencia:P};}
function disco(P,rho,A,V){if(P<=0)return {vi:0,empuxo:0};let lo=0,hi=Math.cbrt(P/(2*rho*A));for(let i=0;i<64;i++){const x=(lo+hi)/2;if(2*rho*A*x*(V+x)**2>P)hi=x;else lo=x;}const vi=(lo+hi)/2;return {vi,empuxo:2*rho*A*vi*(V+vi)};}
function simular(t,f={},m=modelo()){
 const u=n(t,0,0,1e7,'tempo')*n(f.velocidade,1,0,100,'velocidade'),thr=n(f.acelerador,.75,0,1,'acelerador'),V=n(f.velAr,40,0,180,'velAr'),T1=n(f.temperaturaEntrada,288.15,200,340,'temperaturaEntrada'),falha=e(f.falha,'normal',faults,'falha'),tf=n(f.instanteFalha,2,0,1e7,'instanteFalha'),a=u>=tf,stop=a&&['semCombustao','eixoTravado'].includes(falha),degr=a&&falha==='compressorDegradado',fanBad=a&&falha==='fanDegradado',d=stop?0:thr,core=m.vazao*d,fan=m.tipo==='turbofan',bypass=fan?core*m.bypass:0,rp=1+9*d,exp=(m.gamma-1)/m.gamma,etaC=degr?.60:.84,etaT=.89,T2=T1*(1+(rp**exp-1)/etaC),T3=T2+d*750,T4=T3*(1-etaT*(1-rp**(-exp))),Pc=core*m.cp*(T2-T1),Pt=core*m.cp*(T3-T4),Qin=core*m.cp*(T3-T2),Qout=core*m.cp*(T4-T1),loss=Pt*.035,net=Pt-Pc-loss,ext=Math.max(0,-net),avail=Math.max(0,net),fraction=fan?.65:.85,eta=fanBad?.45:.84,shaft=avail*fraction,propPower=shaft*eta,jetPower=avail-shaft,jet=jato(jetPower,core,V),secondary=fan?jato(propPower,bypass,V):disco(propPower,m.densidade,PI*m.raioHelice**2,V),rpmCore=18000*d,rpmProp=(fan?4800:1700)*d,phaseTime=stop?tf:u,thetaCore=TAU*18000*thr/60*phaseTime,thetaProp=TAU*(fan?4800:1700)*thr/60*phaseTime,F=jet.empuxo+secondary.empuxo;
 return {tipo:m.tipo,tempo:u,falha,ativa:a&&falha!=='normal',acelerador:d,rpmCore,rpmProp,thetaCore,thetaProp,vazaoCore:core,vazaoBypass:bypass,razaoPressao:rp,temperaturas:[T1,T2,T3,T4],calorEntrada:Qin,calorRejeitado:Qout,potenciaCompressor:Pc,potenciaTurbina:Pt,perdaMecanica:loss,potenciaLiquida:avail,potenciaExterna:ext,potenciaEixo:shaft,potenciaPropulsor:propPower,perdaPropulsor:shaft-propPower,potenciaJato:jetPower,empuxoJato:jet.empuxo,empuxoPropulsor:secondary.empuxo,empuxo:F,velSaida:jet.velSaida,velInduzida:fan?null:secondary.vi,torque:rpmProp?shaft/(rpmProp*TAU/60):0,potenciaUtil:F*V,combustao:d>0};
}
const core={modelo,simular,jato,disco};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02MotoresAeroV1)return;
function criar(o={}){const m=modelo(o),R=m.raio,fan=m.tipo==='turbofan',g=new T.Group(),pecas={},meta={},geo=new Set(),mat=new Set(),C={green:0x759c85,steel:0xbacdd2,amber:0xd2ac76,dark:0x405e50,blue:0x83bad0,hot:0xe5a16d,red:0xbf7867};g.name='M02.081 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;const V=a=>new T.Vector3(...a),set=a=>new Set(typeof a==='string'?[a]:Array.isArray(a)?a:[]);
function part(id,x,y=0,z=0,cover=false,spin=''){const p=new T.Group();p.name=id;g.add(p);p.position.set(x*R,y*R,z*R);pecas[id]=p;meta[id]={base:p.position.clone(),ex:new T.Vector3(x*.18*R,cover?1.6*R:(Object.keys(pecas).length%2?1:-1)*R,0),cover,spin};return p;}
function mesh(p,h,color,pos=[0,0,0],op=1){const a=new T.MeshStandardMaterial({color,metalness:.25,roughness:.5,side:T.DoubleSide,opacity:op,transparent:op<1,depthWrite:op===1}),b=new T.Mesh(h,a);b.position.set(...pos);b.userData.color=a.color.clone();b.userData.op=op;p.add(b);geo.add(h);mat.add(a);return b;}
const box=(p,s,c,pos)=>mesh(p,new T.BoxGeometry(...s),c,pos);function cyl(p,r1,r2,h,c,pos=[0,0,0],open=false,op=1){const q=mesh(p,new T.CylinderGeometry(r1,r2,h,48,1,open),c,pos,op);q.rotation.z=-PI/2;return q;}
function stage(id,x,r,count,color,spin='core'){const p=part(id,x,0,0,false,spin);cyl(p,.22*R,.22*R,.17*R,C.steel);for(let i=0;i<count;i++){const b=new T.Group();b.rotation.x=TAU*i/count;p.add(b);const h=r-.23*R,q=box(b,[.18*R,h,.12*R],color,[0,.23*R+h/2,0]);q.rotation.y=.38;}return p;}
const base=part('base',0,-(fan?1.75:Math.max(1.65,m.raioHelice/R+.15)),0);box(base,[7.8*R,.16*R,2.8*R],C.dark);for(const x of [-1.7,1.7])box(base,[.45*R,(fan?1.1:Math.max(1,m.raioHelice/R-.6))*R,.65*R],C.green,[x*R,(fan?.6:Math.max(.55,m.raioHelice/R/2-.25))*R,0]);
const nac=part('nacele',-.15,0,0,true);cyl(nac,(fan?1.32:.85)*R,(fan?1.32:.85)*R,6.5*R,C.green,[0,0,0],true);const shell=part('carcacaCore',0,0,0,true);cyl(shell,.8*R,.8*R,5.3*R,C.steel,[0,0,0],true);const inlet=part('entrada',-3.35);cyl(inlet,(fan?1.32:.83)*R,(fan?1.43:.9)*R,.25*R,C.steel,[0,0,0],true);
const shaft=part('eixoCore',0,0,0,false,'core');cyl(shaft,.1*R,.1*R,5.8*R,C.steel);for(let i=0;i<4;i++){stage('compressor'+i,-2.5+i*.49,(.61+i*.035)*R,15,C.steel);stage('estatorC'+i,-2.26+i*.49,(.66+i*.035)*R,14,C.dark,'');}for(let i=0;i<2;i++){stage('turbina'+i,1.05+i*.6,.68*R,14,C.amber);stage('estatorT'+i,.82+i*.6,.69*R,13,C.dark,'');}
const chamber=part('camara',0);for(let i=0;i<8;i++){const a=i*TAU/8;cyl(chamber,.16*R,.16*R,1.05*R,C.steel,[0,.44*R*Math.cos(a),.44*R*Math.sin(a)],true);}const flame=part('combustao',0);for(let i=0;i<8;i++){const a=i*TAU/8;cyl(flame,.10*R,.14*R,.6*R,C.hot,[0,.44*R*Math.cos(a),.44*R*Math.sin(a)],false,.8);}const nozzle=part('bocal',3.0);cyl(nozzle,.43*R,.76*R,.6*R,C.steel,[0,0,0],true);
const prop=part(fan?'fan':'helice',-3.65,0,0,false,'prop');cyl(prop,.27*R,.27*R,.3*R,C.steel);const pr=fan?1.23*R:m.raioHelice;for(let i=0;i<(fan?18:4);i++){const b=new T.Group();b.rotation.x=TAU*i/(fan?18:4);prop.add(b);const q=box(b,[.16*R,pr-.23*R,(fan?.14:.26)*R],fan?C.steel:C.amber,[0,(pr+.23*R)/2,0]);q.rotation.y=.42;}
if(!fan){const gear=part('redutor',-3.0);cyl(gear,.43*R,.43*R,.42*R,C.green);const drive=part('eixoHelice',-3.33,0,0,false,'prop');cyl(drive,.1*R,.1*R,.55*R,C.steel);}
const flow=part('fluxo',0);for(let i=0;i<24;i++){const a=i*TAU/6,rr=(fan&&i>=12?1.02:.34)*R;const p=new T.Group();flow.add(p);p.position.set(0,rr*Math.cos(a),rr*Math.sin(a));cyl(p,.045*R,.045*R,.23*R,i>=12&&fan?C.blue:C.hot);}
const pontos={centro:[0,0,0],entradaAr:[-3.9*R,0,0],saidaJato:[3.4*R,0,0],camera:[3*R,3*R,9*R]},portas={entradaAr:{normal:[-1,0,0],tipo:'ar'},saidaJato:{normal:[1,0,0],tipo:'ar'}};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);for(const [id,p] of Object.entries(pecas)){const k=meta[id];p.position.copy(k.base).addScaledVector(k.ex,ex);p.rotation.set(k.spin==='core'?s.thetaCore:k.spin==='prop'?s.thetaProp:0,0,0);p.visible=!(view==='corte'&&k.cover)&&(!iso.size||iso.has(id))&&(!set(f.ocultar).has(id));p.traverse(v=>{if(v.isMesh){const a=v.material;a.color.copy(v.userData.color);if(hi.has(id))a.color.lerp(new T.Color(C.blue),.65);a.opacity=view==='transparente'&&k.cover?.18:v.userData.op;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;}});for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}
 flame.visible=flame.visible&&s.combustao;flow.visible=flow.visible&&s.vazaoCore>0&&f.fluxo!==false;flow.children.forEach((p,i)=>{p.position.x=(((i/24+s.tempo*.45*s.acelerador)%1)*7.7-3.85)*R;});last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geo.forEach(x=>x.dispose());mat.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02MotoresAeroV1={...core,versao:'1.0.0',criar,criarTurbofan:o=>criar({...o,tipo:'turbofan'}),criarTurboelice:o=>criar({...o,tipo:'turboelice'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02MotoresAeroV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02MotoresAeroV1",false);

;(function(){if(Object.hasOwn(K,"MPM02SensoresV1")||Object.hasOwn(window,"MPM02SensoresV1"))throw Error("Expanded namespace occupied: "+"MPM02SensoresV1");})();
(function(root){'use strict';
const tipos=['temperatura','distancia','servo','solenoide','malha'],falhas=['normal','sensorAberto','sensorTravado','atuadorTravado','semAlimentacao'],vistas=['montado','corte','transparente','isolado'];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function num(x,d,a,b,n){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}
function pick(x,d,a,n){x=x??d;if(!a.includes(x))throw RangeError(n);return x;}
function modelo(o={}){const tipo=pick(o.tipo,'malha',tipos,'tipo');return {tipo,escala:num(o.escala,tipo==='malha'?6:15,.1,300,'escala'),tau:num(o.tau,.35,.001,100,'tau'),ganho:num(o.ganho,3,0,100,'ganho'),vref:num(o.vref,3.3,.1,24,'vref'),largura:tipo==='malha'?.20:.055,altura:.055,profundidade:.055};}
function temperatura(c){return clamp((c+40)/165,0,1);}
function eco(d,c=20){return 2*d/(331.3+.606*c);}
function servo(t,alvo,inicial,tau){return t===0?inicial:clamp(alvo+(inicial-alvo)*Math.exp(-t/tau),Math.min(alvo,inicial),Math.max(alvo,inicial));}
// Feedback proporcional sem saturação durante o ensaio: alvo e x0 em [0,1], comando é taxa normalizada.
function malha(t,ref,x0,k,tau){const x=servo(t,ref,x0,tau/(1+k));return {x,erro:ref-x,velocidade:(1+k)*(ref-x)/tau,comando:k*(ref-x)};}
function simular(t,f={},d=modelo()){t=num(t,0,0,1e7,'tempo')*num(f.velocidade,1,0,100,'velocidade');const falha=pick(f.falha,'normal',falhas,'falha'),temp=num(f.temperatura,25,-40,125,'temperatura'),dist=num(f.distancia,.25,.02,4,'distancia'),ref=num(f.referencia,.75,0,1,'referencia'),x0=num(f.inicial,0,0,1,'inicial'),cmd=num(f.comando,.75,0,1,'comando'),v=num(f.alimentacao,d.vref,0,24,'alimentacao'),ligado=v>=d.vref*.8&&falha!=='semAlimentacao',sensorOk=ligado&&falha!=='sensorAberto',travado=falha==='atuadorTravado',q=falha==='sensorTravado'?x0:temperatura(temp),medDist=falha==='sensorTravado'?.02+3.98*x0:dist;
let x=x0,erro=null,controle=0,vel=0;if(ligado&&!travado){if(d.tipo==='malha'&&sensorOk&&falha!=='sensorTravado'){const a=malha(t,ref,x0,d.ganho,d.tau);x=a.x;vel=a.velocidade;controle=a.comando;}else if(d.tipo==='malha'){// fail-safe: no fresh measurement or stuck sensor -> hold initial position (diagnosed fault)
 x=x0;}else if(d.tipo==='servo'||d.tipo==='solenoide'){const alvo=d.tipo==='solenoide'?Number(cmd>=.5):cmd;x=servo(t,alvo,x0,d.tau);vel=(alvo-x)/d.tau;controle=cmd;}}
if(d.tipo==='malha'&&sensorOk)erro=ref-(falha==='sensorTravado'?x0:x);return {tempo:t,tipo:d.tipo,falha,ligado,sensorOk,temperatura:temp,distancia:dist,tensaoSensor:sensorOk?(d.tipo==='malha'?(falha==='sensorTravado'?x0:x):d.tipo==='distancia'?(medDist-.02)/3.98:q)*d.vref:null,eco:sensorOk?eco(medDist,temp):null,medidaDistancia:sensorOk?medDist:null,posicao:x,anguloGraus:180*x,curso:.022*x,velocidadeAtuador:vel,erro,comando:controle,referencia:ref,indicador:ligado&&sensorOk};}
const core={modelo,temperatura,eco,servo,malha,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02SensoresV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),portas={},pontos={centro:[0,0,0],camera:[.12,.13,.14]},act={};let last,disposed=false;g.name='M02.052 '+d.tipo;g.scale.setScalar(d.escala);const C={green:0x558470,steel:0xb6c9cf,copper:0xcb9863,dark:0x374d45,cream:0xe1d4ad,blue:0x7eb8cc};
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();g.add(p);p.name=id;pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,color,pos=[0,0,0],metal=0){const ma=new T.MeshStandardMaterial({color,metalness:metal,roughness:.5});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,s,c,pos,m=0)=>mesh(p,new T.BoxGeometry(...s),c,pos,m),cyl=(p,r,h,c,pos,m=.5)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,pos,m),vec=a=>new T.Vector3(...a);
function rod(p,a,b,r,c){const A=vec(a),B=vec(b),v=B.clone().sub(A);if(v.length()<1e-10)return;const m=cyl(p,r,v.length(),c,A.clone().add(B).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
function terminal(id,x,z,y=0){const p=part(id,[0,-.014,0]);rod(p,[x,y,z],[x,y-.008,z],.0008,C.steel);portas[id]={pos:[x,y-.008,z],normal:[0,-1,0],part:id};pontos[id]=portas[id].pos;}
function base(x,w,z){const p=part('base',[0,-.025,0]);box(p,[w,.003,z],C.green,[x,-.0015,0]);return p;}
function sensor(x,dist=false){const p=part('sensor',[0,.015,-.018]);box(p,[.046,.003,.029],C.green,[x,.002,0]);if(dist){for(const [j,dx] of [-.012,.012].entries()){const body=cyl(p,.009,.009,C.steel,[x+dx,.008,0]);const face=cyl(p,.0075,.001,C.dark,[x+dx,.013,0]);act['face'+j]=face;for(let k=-3;k<=3;k++)rod(p,[x+dx+k*.0018,.0136,-.005],[x+dx+k*.0018,.0136,.005],.00025,C.steel);}const beam=part('eco',[0,.02,0]);for(let i=1;i<=4;i++){const m=mesh(beam,new T.TorusGeometry(.005+i*.003,.00045,8,32),C.blue,[x+.012,.016+i*.009,0]);m.rotation.x=Math.PI/2;}}else{const die=part('elementoSensor',[0,.018,0]);act.die=box(die,[.008,.001,.007],C.blue,[x,.005,0]);const cv=part('carcacaSensor',[0,.028,0],true);box(cv,[.013,.007,.012],C.dark,[x,.0085,0]);for(const dx of [-.004,0,.004])rod(p,[x+dx,.003,0],[x+dx,.003,.011],.0006,C.copper);}for(const [j,id] of ['VCC','GND','SIG'].entries())terminal(id,x+(j-1)*.008,.012,.001);}
function servoGeo(x){const p=part('motor',[0,.016,0]);cyl(p,.012,.016,C.steel,[x,.013,0]);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;cyl(p,.002,.014,C.copper,[x+.008*Math.cos(a),.013,.008*Math.sin(a)]);}const cover=part('carcaca',[0,.035,0],true);box(cover,[.039,.030,.029],C.green,[x,.015,0]);const gears=part('engrenagens',[0,.022,0]);for(const [dx,r] of [[-.009,.006],[.006,.009]]){cyl(gears,r,.004,C.cream,[x+dx,.024,0]);for(let i=0;i<16;i++){const a=i*Math.PI/8,m=box(gears,[.0018,.004,.002],C.cream,[x+dx+r*Math.cos(a),.024,r*Math.sin(a)]);m.rotation.y=-a;}}const arm=part('braco',[0,.047,0]);arm.position.set(x,.034,0);cyl(arm,.005,.004,C.steel,[0,0,0]);box(arm,[.033,.004,.007],C.cream,[.014,0,0]);act.arm=arm;for(const [j,id] of ['A_VCC','A_GND','A_SIG'].entries())terminal(id,x+(j-1)*.008,-.012,.001);}
function solenoide(){const p=part('bobina',[0,.015,0]);for(let i=0;i<20;i++){const m=mesh(p,new T.TorusGeometry(.012,.0008,8,32),C.copper,[-.010+i*.001, .018,0]);m.rotation.y=Math.PI/2;}const shell=part('carcaca',[0,.035,0],true);box(shell,[.035,.031,.031],C.dark,[0,.018,0]);const pl=part('embolo',[.035,0,0]);rod(pl,[-.018,.018,0],[.031,.018,0],.006,C.steel);const sp=part('mola',[.04,.018,0]);for(let i=0;i<10;i++){const m=mesh(sp,new T.TorusGeometry(.008,.0006,8,24),C.steel,[.019+i*.0018,.018,0]);m.rotation.y=Math.PI/2;}terminal('A_VCC',-.01,.016);terminal('A_GND',.01,.016);}
base(0,d.largura,d.profundidade);if(d.tipo==='temperatura')sensor(0);if(d.tipo==='distancia')sensor(0,true);if(d.tipo==='servo')servoGeo(0);if(d.tipo==='solenoide')solenoide();if(d.tipo==='malha'){sensor(-.065);servoGeo(.045);const p=part('controlador',[0,.025,0]);box(p,[.035,.004,.033],C.green,[-.008,.004,0]);box(p,[.016,.004,.016],C.dark,[-.008,.008,0]);act.led=box(p,[.004,.003,.004],0x8bc7a0,[.004,.008,.011]);const f=part('feedback',[0,-.01,0]);for(const z of [-.017,.017])rod(f,[-.065,.003,z],[.045,.003,z],.0008,z>0?C.blue:C.copper);}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(vec(pontos[id]));}function porta(id){const a=portas[id];if(!a)throw RangeError('porta');g.updateWorldMatrix(true,true);const m=pecas[a.part].matrixWorld;return {tipo:'eletrica',pos:vec(a.pos).applyMatrix4(m).toArray(),normal:vec(a.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,d),view=pick(f.vista,'montado',vistas,'vista'),ex=num(f.explodir,0,0,1,'explodir'),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)for(const id of Object.keys(pecas))if(!meta[id].cover&&id!=='base')iso.add(id);for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);if(id==='braco'){p.position.x+=d.tipo==='malha'?.045:0;p.position.y+=.034;p.rotation.y=-st.posicao*Math.PI;}if(id==='embolo')p.position.x+=st.curso;if(id==='mola')p.scale.x=1-.35*st.posicao;for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover)&&(id!=='eco'||!!f.marcadores&&st.sensorOk);p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf4d19a),.65);ma.emissive.setHex(0);if(f.marcadores&&st.indicador&&['sensor','feedback','controlador','eco'].includes(id))ma.emissive.setHex(0x315b4b);ma.opacity=meta[id].cover&&view==='transparente'?.16:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02SensoresV1={...core,versao:'1.0.0',criar,criarTemperatura:o=>criar({...o,tipo:'temperatura'}),criarDistancia:o=>criar({...o,tipo:'distancia'}),criarServo:o=>criar({...o,tipo:'servo'}),criarSolenoide:o=>criar({...o,tipo:'solenoide'}),criarMalha:o=>criar({...o,tipo:'malha'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02SensoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02SensoresV1",false);

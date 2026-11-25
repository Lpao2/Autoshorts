;(function(){if(Object.hasOwn(K,"MPM02FontesV1")||Object.hasOwn(window,"MPM02FontesV1"))throw Error("Expanded namespace occupied: "+"MPM02FontesV1");})();
(function(root){'use strict';
const tipos=['linear','buck','boost'],falhas=['normal','aberto','protecao','entradaAberta','capacitorDegradado'],vistas=['montado','corte','transparente','isolado'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(x,d,a,b,n){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}
function pick(x,d,a,n){x=x??d;if(!a.includes(x))throw RangeError(n);return x;}
function modelo(o={}){const tipo=pick(o.tipo,'buck',tipos,'tipo');return {tipo,escala:num(o.escala,12,.1,300,'escala'),tensaoAlvo:num(o.tensaoAlvo,5,0,60,'tensaoAlvo'),dropout:num(o.dropout,1.2,0,10,'dropout'),resSaida:num(o.resSaida,.12,.001,10,'resSaida'),indutancia:num(o.indutancia,100e-6,1e-6,1,'indutancia'),capacitancia:num(o.capacitancia,470e-6,1e-7,1,'capacitancia'),esr:num(o.esr,.03,0,10,'esr'),frequencia:num(o.frequencia,50000,100,1e6,'frequencia'),largura:.11,altura:.045,profundidade:.066};}
function simular(t,f={},d=modelo()){t=num(t,0,0,1e7,'tempo')*num(f.velocidade,1,0,100,'velocidade');const vin=num(f.tensaoEntrada,12,0,60,'tensaoEntrada'),duty=num(f.duty,.5,0,.85,'duty'),r=num(f.resCarga,10,.1,1e6,'resCarga'),hz=num(f.frequencia,d.frequencia,100,1e6,'frequencia'),falha=pick(f.falha,'normal',falhas,'falha'),linear=d.tipo==='linear',boost=d.tipo==='boost',off=falha==='protecao'||falha==='entradaAberta'||vin===0,open=falha==='aberto',M=linear?1:boost?1/(1-duty):duty,ideal=off?0:linear?Math.min(d.tensaoAlvo,Math.max(0,vin-d.dropout)):vin*M;
const i=off||open?0:ideal/(r+d.resSaida),v=off?0:open?ideal:i*r,ii=linear?i:M*i,pin=vin*ii,pout=v*i,loss=Math.max(0,pin-pout),cap=d.capacitancia*(falha==='capacitorDegradado'?.2:1),esr=d.esr*(falha==='capacitorDegradado'?5:1),il=linear?0:boost?ii:i;
// Ondulação aproximada: usa tensões ideais no indutor; válida em CCM, não é solução de transiente.
const di=off||linear?0:boost?vin*duty/(d.indutancia*hz):vin*duty*(1-duty)/(d.indutancia*hz),ccm=linear?null:!off&&!open&&il>di/2&&duty>0,ripple=off||linear||!ccm?null:boost?i*duty/(cap*hz)+il*esr:di/(8*cap*hz)+di*esr;
const phase=(t*hz)%1,on=!off&&!linear&&phase<duty;return {tempo:t,tipo:d.tipo,falha,tensaoEntrada:vin,duty,frequencia:hz,tensaoIdeal:ideal,tensaoSaida:v,correnteSaida:i,correnteEntrada:ii,potenciaEntrada:pin,potenciaSaida:pout,perdas:loss,rendimento:pin>0?pout/pin:0,correnteIndutor:il,ondulacaoCorrente:di,ondulacaoTensao:ripple,ccm,estimativaValida:linear||off||(!open&&ccm),fase:phase,chave:on,ligado:!off,capacitanciaEfetiva:cap};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02FontesV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),portas={},pontos={centro:[0,.010,0],camera:[.12,.14,.14]},act={};let last,disposed=false;g.name='M02.053 '+d.tipo;g.scale.setScalar(d.escala);const C={green:0x558470,steel:0xb6c9cf,copper:0xcb9863,dark:0x374d45,cream:0xe1d4ad,blue:0x7eb8cc,black:0x303c38};
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();g.add(p);p.name=id;pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,color,pos=[0,0,0],metal=0){const ma=new T.MeshStandardMaterial({color,metalness:metal,roughness:.52});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,s,c,pos,m=0)=>mesh(p,new T.BoxGeometry(...s),c,pos,m),cyl=(p,r,h,c,pos,m=.4)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,pos,m),vec=a=>new T.Vector3(...a);
function rod(p,a,b,r,c){const A=vec(a),B=vec(b),v=B.clone().sub(A);if(v.length()<1e-10)return;const m=cyl(p,r,v.length(),c,A.clone().add(B).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
function term(id,x,z){const p=part(id,[x<0?-.018:.018,.006,0]);box(p,[.010,.012,.012],C.green,[x,.006,z]);cyl(p,.0035,.002,C.steel,[x,.013,z]);box(p,[.0009,.0005,.005],C.dark,[x,.0142,z]);rod(p,[x,.006,z],[x+(x<0?-.012:.012),.006,z],.0012,C.copper);portas[id]={pos:[x+(x<0?-.012:.012),.006,z],normal:[x<0?-1:1,0,0],part:id};pontos[id]=portas[id].pos;}
function capacitor(id,x,z,r,h){const p=part(id,[0,.025,0]);cyl(p,r,h,C.blue,[x,h/2+.002,z]);cyl(p,r*.94,.001,C.steel,[x,h+.0025,z]);box(p,[r*.9,.0005,.001],C.dark,[x,h+.0031,z]);for(const dx of [-r*.4,r*.4])rod(p,[x+dx,0,z],[x+dx,.003,z],.0005,C.steel);}
const base=part('placa',[0,-.025,0]);box(base,[.11,.003,.066],C.green,[0,-.0015,0]);for(const x of [-.047,.047])for(const z of [-.027,.027])cyl(base,.003,.0006,C.steel,[x,.0003,z]);
term('IN+',-.047,-.010);term('IN-',-.047,.010);term('OUT+',.047,-.010);term('OUT-',.047,.010);capacitor('capacitorEntrada',-.026,-.016,.007,.019);capacitor('capacitorSaida',.029,-.016,.009,.024);
const tr=part('trilhas',[0,-.008,0]);for(const [a,b] of [[[-.041,.001,.010],[.041,.001,.010]],[[-.041,.001,-.010],[-.026,.001,-.016]],[[-.026,.001,-.016],[-.016,.001,-.010]],[[.015,.001,-.010],[.029,.001,-.016]],[[.029,.001,-.016],[.041,.001,-.010]]])rod(tr,a,b,.0008,C.copper); // rotas ilustrativas, não netlist
if(d.tipo==='linear'){const reg=part('regulador',[0,.022,.012]);box(reg,[.014,.019,.004],C.dark,[0,.011,.005]);for(const x of [-.004,0,.004])rod(reg,[x,0,.005],[x,.005,.005],.0007,C.steel);const sink=part('dissipador',[0,.025,-.023]);box(sink,[.026,.026,.003],C.steel,[0,.014,.011]);for(let i=-3;i<=3;i++)box(sink,[.002,.026,.011],C.steel,[i*.0035,.014,.018]);}
else{const inductor=part('indutor',[0,.025,.02]);const tor=mesh(inductor,new T.TorusGeometry(.011,.004,12,48),C.dark,[0,.008,-.010]);tor.rotation.x=Math.PI/2;const pts=[];for(let j=0;j<=640;j++){const u=j/640*Math.PI*2*.93,phi=j/640*Math.PI*2*18,rr=.011+.0048*Math.cos(phi);pts.push(new T.Vector3(rr*Math.cos(u),.008+.0048*Math.sin(phi),-.010+rr*Math.sin(u)));}mesh(inductor,new T.TubeGeometry(new T.CatmullRomCurve3(pts),640,.00055,6,false),C.copper);const sw=part('chave',[0,.020,.016]);act.sw=box(sw,[.014,.005,.011],C.dark,[-.018,.004,.019]);for(const x of [-.023,-.018,-.013])rod(sw,[x,.002,.015],[x,.001,.011],.0006,C.steel);const dio=part('diodo',[0,.018,.024]);box(dio,[.013,.005,.008],C.black,[.013,.004,.019]);box(dio,[.002,.0052,.0082],C.steel,[.017,.004,.019]);const ctl=part('controle',[0,.022,.030]);box(ctl,[.012,.003,.010],C.dark,[0,.003,.023]);for(const x of [-.004,-.001,.002,.005])for(const z of [.016,.030])box(ctl,[.001,.001,.004],C.steel,[x,.001,z]);}
const cap=part('carcaca',[0,.048,0],true);box(cap,[.115,.002,.071],C.cream,[0,.040,0]);for(const z of [-.0345,.0345])box(cap,[.115,.040,.002],C.cream,[0,.020,z]);
const markers=part('marcadores');for(let i=0;i<12;i++)mesh(markers,new T.SphereGeometry(.0013,10,8),C.blue,[0,.003,-.010]);
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(portas[id].pos).applyMatrix4(pecas[id].matrixWorld):g.localToWorld(vec(pontos[id]));}
function porta(id){const a=portas[id];if(!a)throw RangeError('porta');g.updateWorldMatrix(true,true);const m=pecas[a.part].matrixWorld;return {tipo:'eletrica',pos:vec(a.pos).applyMatrix4(m).toArray(),normal:vec(a.normal).transformDirection(m).toArray(),polaridade:id.endsWith('+')?'+':'-'};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,d),view=pick(f.vista,'montado',vistas,'vista'),ex=num(f.explodir,0,0,1,'explodir'),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)for(const id of Object.keys(pecas))if(!meta[id].cover&&id!=='placa')iso.add(id);for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover)&&(id!=='marcadores'||!!f.marcadores&&st.correnteSaida>0);p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf4d19a),.65);ma.emissive.setHex(id==='chave'&&st.chave?0x4b6031:id==='regulador'&&st.perdas>5?0x66321a:0);ma.opacity=meta[id].cover&&view==='transparente'?.16:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}markers.children.forEach((m,i)=>{m.position.x=-.041+.082*((i/12+st.tempo*2)%1);});last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02FontesV1={...core,versao:'1.0.0',criar,criarLinear:o=>criar({...o,tipo:'linear'}),criarBuck:o=>criar({...o,tipo:'buck'}),criarBoost:o=>criar({...o,tipo:'boost'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02FontesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02FontesV1",false);

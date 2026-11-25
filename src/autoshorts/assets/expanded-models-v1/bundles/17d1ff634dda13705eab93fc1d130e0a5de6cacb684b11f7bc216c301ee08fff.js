;(function(){if(Object.hasOwn(K,"MPM02InversoresV1")||Object.hasOwn(window,"MPM02InversoresV1"))throw Error("Expanded namespace occupied: "+"MPM02InversoresV1");})();
(function(root){'use strict';
const TAU=2*Math.PI, tipos=['monofasico','trifasico','retificador'],falhas=['normal','protecao','cargaAberta','chaveAberta'];
const num=(v,d,min,max,k)=>{v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw RangeError(k);return v;};
const pick=(v,d,arr,k)=>{v=v===undefined?d:v;if(!arr.includes(v))throw RangeError(k);return v;};const frac=x=>x-Math.floor(x);
function modelo(o={}){return Object.freeze({tipo:pick(o.tipo,'monofasico',tipos,'tipo'),escala:num(o.escala,8,.01,1000,'escala'),largura:.16,altura:.045,profundidade:.105});}
function portadora(t,f){return 1-4*Math.abs(frac(t*f)-.5);}
function simular(t,f={},d=modelo()){num(t,0,0,1e9,'tempo');const V=num(f.tensao,48,0,1000,'tensao'),hz=num(f.frequencia,50,1,1000,'frequencia'),fc=num(f.portadora,1000,1,1000000,'portadora'),m=num(f.modulacao,.8,0,1,'modulacao'),R=num(f.resCarga,20,.01,1e6,'resCarga'),rd=num(f.resInterna,.2,0,1000,'resInterna'),drop=num(f.quedaDiodo,.7,0,10,'quedaDiodo'),fault=pick(f.falha,'normal',falhas,'falha'),dir=pick(f.sentido,1,[1,-1],'sentido'),theta=TAU*frac(t*hz)*dir,carrier=portadora(t,fc),blocked=fault==='protecao'||fault==='chaveAberta',open=fault==='cargaAberta';
if(d.tipo==='retificador'){const vin=V*Math.SQRT2*Math.sin(theta),emf=Math.max(0,Math.abs(vin)-2*drop),i=blocked||open?0:emf/(R+rd),vo=blocked?0:open?null:i*R,ii=Math.sign(vin)*i,loss=i*i*rd+2*drop*i,pout=i*i*R;return {tipo:d.tipo,tempo:t,falha:fault,tensaoEntrada:vin,tensaoSaida:vo,correnteEntrada:ii,correnteSaida:i,potenciaEntrada:vin*ii,potenciaSaida:pout,perdas:loss,chaves:blocked||open||i===0?[0,0,0,0]:vin>=0?[1,0,0,1]:[0,1,1,0],frequenciaOndulacao:2*hz,portadora:carrier,theta,modeloValido:true};}
const three=d.tipo==='trifasico',refs=three?[0,1,2].map(j=>m*Math.sin(theta-j*TAU/3)):[m*Math.sin(theta),-m*Math.sin(theta)],legs=refs.map(x=>x>=carrier?1:0),poles=legs.map(x=>V*(x-.5)),mean=poles.reduce((a,b)=>a+b,0)/poles.length,emfs=blocked?(three?[0,0,0]:[0]):three?poles.map(x=>x-mean):[poles[0]-poles[1]],curr=emfs.map(x=>open?0:x/(R+rd)),volts=emfs.map((x,j)=>open?x:curr[j]*R),pout=curr.reduce((s,x)=>s+x*x*R,0),loss=curr.reduce((s,x)=>s+x*x*rd,0),pin=pout+loss;
return {tipo:d.tipo,tempo:t,falha:fault,theta,portadora:carrier,referencias:refs,chaves:blocked?legs.flatMap(()=>[0,0]):legs.flatMap(x=>[x,1-x]),tensoes:volts,correntes:curr,tensaoSaida:volts[0],correnteSaida:curr[0],tensaoEntrada:V,correnteEntrada:V>0?pin/V:0,potenciaEntrada:pin,potenciaSaida:pout,perdas:loss,fundamentalIdealRMS:blocked?0:m*V/(Math.SQRT2*(three?2:1)),modeloValido:fc/hz>=10};}
const core={modelo,portadora,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02InversoresV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},pontos={centro:[0,.022,0],camera:[.17,.22,.20]},portas={},geos=new Set(),mats=new Set(),chips=[],markers=[];let last,disposed=false;g.name='M02.056 '+d.tipo;g.scale.setScalar(d.escala);const C={pcb:0x507c63,case:0x729985,metal:0xb4c6ca,copper:0xc99b62,dark:0x354941,black:0x3b535a,cream:0xe0d4ae};const vec=a=>new T.Vector3(...a);
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,pos,metal=0){const ma=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.53}),m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,sz,c,pos,met=0)=>mesh(p,new T.BoxGeometry(...sz),c,pos,met);const cyl=(p,r,h,c,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,.25);
function rod(p,a,b,r,c){const A=vec(a),B=vec(b),v=B.clone().sub(A),m=mesh(p,new T.CylinderGeometry(r,r,v.length(),10),c,A.clone().add(B).multiplyScalar(.5).toArray(),.35);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
const base=part('placa',[0,-.05,0]);box(base,[.16,.002,.105],C.pcb,[0,.001,0]);for(const x of [-.072,.072])for(const z of [-.045,.045])cyl(base,.003,.004,C.metal,[x,.003,z]);
const shell=part('carcaca',[0,.075,0],true);box(shell,[.166,.004,.111],C.case,[0,.044,0]);for(const x of [-.082,.082])box(shell,[.003,.042,.111],C.case,[x,.022,0]);for(const z of [-.054,.054])box(shell,[.16,.042,.003],C.case,[0,.022,z]);
const sink=part('dissipador',[0,.045,-.045]);box(sink,[.086,.004,.024],C.metal,[0,.019,-.021],.65);for(let i=0;i<12;i++)box(sink,[.003,.013,.024],C.metal,[-.04+i*.0073,.027,-.021],.65);
const bus=part('barramentos',[0,-.02,0]);for(const z of [-.042,.041])box(bus,[.12,.0015,.004],C.copper,[0,.003,z],.5);
const cap=part(d.tipo==='retificador'?'capacitorAuxiliar':'capacitor',[0,.035,.04]);cyl(cap,.012,.025,C.black,[-.045,.016,.011]);cyl(cap,.011,.0015,C.metal,[-.045,.029,.011]);for(const z of [.007,.015])box(cap,[.0015,.001,.012],C.dark,[-.045,.030,z]);
const ctrl=part('controlador',[0,.03,.04]);box(ctrl,[.021,.004,.017],C.dark,[.041,.005,.027]);for(let k=0;k<8;k++)for(const z of [.017,.037])box(ctrl,[.0013,.001,.004],C.metal,[.032+k*.0025,.0035,z],.5);
const count=d.tipo==='trifasico'?6:4;
for(let k=0;k<count;k++){const x=-.027+Math.floor(k/2)*.027,z=k%2===0?-.032:-.009;const p=part('chave'+k,[x*.8,.055,k%2===0?-.03:.025]);const chip=box(p,[.017,.008,.014],C.dark,[x,.009,z]);box(p,[.017,.002,.003],C.metal,[x,.014,z-.005],.5);for(let j=0;j<(d.tipo==='retificador'?2:3);j++){const dx=(j-(d.tipo==='retificador'?.5:1))*.004;rod(p,[x+dx,.006,z+.007],[x+dx,.003,z+.013],.0008,C.metal);}chips.push(chip);const tr=part('trilha'+k,[0,-.006,0]);const zbus=k%2===0?-.042:.041;rod(tr,[x,.003,z],[x,.003,zbus],.0012,C.copper);const marker=cyl(tr,.0018,.002,0x83cfe3,[x,.006,z]);markers.push({m:marker,x,z,zbus});}
const names=d.tipo==='retificador'?['AC1','AC2','DC+','DC-']:d.tipo==='trifasico'?['DC+','DC-','U','V','W']:['DC+','DC-','A','B'];for(let i=0;i<names.length;i++){const id=names[i],left=i<2,x=left?-.073:.073,z=left?-.015+i*.03:-.03+(i-2)*.03,p=part('terminal'+id,[left?-.03:.03,.01,0]);box(p,[.016,.015,.019],C.case,[x,.010,z]);cyl(p,.006,.002,C.metal,[x,.019,z]);box(p,[.009,.001,.001],C.dark,[x,.0202,z]);pontos[id]=[x+(left?-.009:.009),.01,z];portas[id]={normal:[left?-1:1,0,0],parte:'terminal'+id};}
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(id=>!meta[id].cover).forEach(id=>iso.add(id));for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);p.traverse(m=>{if(!m.isMesh)return;const a=m.material;a.color.copy(m.userData.base);if(hi.has(id))a.color.lerp(new T.Color(0xf1d69e),.65);a.opacity=meta[id].cover&&view==='transparente'?.16:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;a.emissive.set(0);a.emissiveIntensity=1;});}chips.forEach((m,k)=>{m.material.emissive.set(s.chaves[k]?0x7bcfa0:0);m.material.emissiveIntensity=.55;});markers.forEach(({m,z,zbus},k)=>{m.visible=f.marcadores!==false&&s.chaves[k]===1&&Math.abs(s.correnteEntrada)>1e-9;m.position.z=z+(zbus-z)*frac(t*5+k*.19);});last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {tipo:'eletrica',pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray(),polaridade:id==='DC+'?1:id==='DC-'?-1:0};}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02InversoresV1={...core,versao:'1.0.0',criar,criarMonofasico:o=>criar({...o,tipo:'monofasico'}),criarTrifasico:o=>criar({...o,tipo:'trifasico'}),criarRetificador:o=>criar({...o,tipo:'retificador'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02InversoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02InversoresV1",false);

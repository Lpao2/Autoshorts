;(function(){if(Object.hasOwn(K,"MPM02TransformadoresV1")||Object.hasOwn(window,"MPM02TransformadoresV1"))throw Error("Expanded namespace occupied: "+"MPM02TransformadoresV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(x,d,a,b,n){x=x??d;if(!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}
const defaults={monofasico:{area:.0016,Np:400,Ns:80},toroidal:{area:.0014,Np:400,Ns:80},trifasico:{area:.0025,Np:400,Ns:80}};
function modelo(o={}){const tipo=o.tipo??'monofasico';if(!Object.hasOwn(defaults,tipo))throw RangeError('tipo');const b=defaults[tipo];const np=num(o.espirasPrimario,b.Np,1,1e6,'espirasPrimario'),ns=num(o.espirasSecundario,b.Ns,1,1e6,'espirasSecundario');if(!Number.isInteger(np)||!Number.isInteger(ns))throw RangeError('espiras inteiras');return {tipo,Np:np,Ns:ns,a:np/ns,area:num(o.areaNucleo,b.area,1e-8,10,'areaNucleo'),Rp:num(o.resPrimario,2,.0001,1e6,'resPrimario'),Rs:num(o.resSecundario,.12,.0001,1e6,'resSecundario'),Lm:num(o.indutanciaMag,8,.000001,1e6,'indutanciaMag'),Rc:num(o.resNucleo,4000,.0001,1e12,'resNucleo'),Blim:num(o.limiteFluxo,1.5,.001,10,'limiteFluxo'),fases:tipo==='trifasico'?3:1,escala:num(o.escala,5,.001,1e4,'escala'),L:tipo==='toroidal'?.24:tipo==='trifasico'?.34:.25};}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],scale=(a,k)=>[a[0]*k,a[1]*k],abs=a=>Math.hypot(...a),inv=a=>{const d=a[0]**2+a[1]**2;return [a[0]/d,-a[1]/d]},inst=(a,theta)=>Math.SQRT2*(a[0]*Math.cos(theta)-a[1]*Math.sin(theta));
// Fasores RMS em referência cosseno. Circuito por fase, regime permanente senoidal.
function pose(t,f={},d=modelo()){t=num(t,0,0,1e9,'tempo');const estado=f.estado??'normal';if(!['normal','secundarioAberto','curto','primarioAberto','perdasElevadas','desmontado'].includes(estado))throw RangeError('estado');const V=num(f.tensao,120,0,1e5,'tensao RMS por fase'),hz=num(f.frequencia,60,.01,1e5,'frequencia'),omega=TAU*hz,RL=num(f.resCarga,20,0,1e12,'resCarga'),fase=num(f.fase,0,-1e6,1e6,'fase'),vel=num(f.velocidade,1,0,100,'velocidade'),sentido=num(f.sentido,1,-1,1,'sentido');if(![-1,1].includes(sentido))throw RangeError('sentido');const aberto=estado==='secundarioAberto',semFonte=estado==='primarioAberto'||estado==='desmontado',load=estado==='curto'?0:RL,Rc=d.Rc/(estado==='perdasElevadas'?10:1),Y=[1/Rc+(aberto?0:1/(d.a*d.a*(d.Rs+load))),-1/(omega*d.Lm)],E=semFonte?[0,0]:scale(inv(add([1,0],scale(Y,d.Rp))),V),Ip=mul(E,Y),Is=aberto?[0,0]:scale(E,1/(d.a*(d.Rs+load))),Vs=aberto?scale(E,1/d.a):scale(Is,load),flux=mul(E,[0,-1/(omega*d.Np)]),pIn=(semFonte?0:V)*Ip[0]*d.fases,pCu1=abs(Ip)**2*d.Rp*d.fases,pCu2=abs(Is)**2*d.Rs*d.fases,pFe=abs(E)**2/Rc*d.fases,pOut=abs(Is)**2*load*d.fases,Bp=Math.SQRT2*abs(flux)/d.area,theta=omega*t*vel*sentido+fase;
return {tempo:t,estado,frequencia:hz,tensaoPrimarioRMS:semFonte?0:V,tensaoSecundarioRMS:abs(Vs),correntePrimarioRMS:abs(Ip),correnteSecundarioRMS:abs(Is),relacao:d.a,fluxoPico:Math.SQRT2*abs(flux),densidadeFluxoPico:Bp,alertaSaturacao:Bp>d.Blim,potenciaEntrada:pIn,potenciaSaida:pOut,perdaCobrePrimario:pCu1,perdaCobreSecundario:pCu2,perdaNucleo:pFe,eficiencia:pIn>0?pOut/pIn:0,fatorPotencia:abs(Ip)>0?Ip[0]/abs(Ip):0,tensaoLinhaPrimario:(semFonte?0:V)*(d.fases===3?Math.sqrt(3):1),tensaoLinhaSecundario:abs(Vs)*(d.fases===3?Math.sqrt(3):1),fasores:{E,Ip,Is,Vs,fluxo:flux},fases:Array.from({length:d.fases},(_,j)=>{const a=theta-j*TAU/3;return {tensaoPrimario:semFonte?0:Math.SQRT2*V*Math.cos(a),tensaoSecundario:inst(Vs,a),correntePrimario:inst(Ip,a),correnteSecundario:inst(Is,a),fluxo:inst(flux,a)};})};}
const core={modelo,pose};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02TransformadoresV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),ports={},points={centro:[0,0,0],camera:[.35,.25,.65]},fields=[],dots=[];let last,disposed=false;g.name='M02.046 '+d.tipo;g.scale.setScalar(d.escala);
const steel=0x697e78,green=0x729a85,copper=0xc48d53,bronze=0xd6b376,ins=0xe0d4b0,metal=0xc5d3d6;
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,col,pos=[0,0,0],met=0,opacity=1){const ma=new T.MeshStandardMaterial({color:col,metalness:met,roughness:.51,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();m.userData.opacity=opacity;p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,s,c,pos,met=0,op=1)=>mesh(p,new T.BoxGeometry(...s),c,pos,met,op),vec=x=>new T.Vector3(...x);
function wire(p,pts,r,col){const curve=new T.CatmullRomCurve3(pts.map(vec),false,'centripetal');return mesh(p,new T.TubeGeometry(curve,Math.min(1500,Math.max(16,pts.length*2)),r,8,false),col,[0,0,0],.55);}
function linePath(p,pts,r,col){for(let i=1;i<pts.length;i++){const a=vec(pts[i-1]),b=vec(pts[i]),delta=b.clone().sub(a),m=mesh(p,new T.CylinderGeometry(r,r,delta.length(),10),col,a.clone().add(b).multiplyScalar(.5).toArray(),.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());}}
const base=part('base',[0,-.09,0]),coverF=part('carcacaFrente',[0,0,.14],true),coverB=part('carcacaTras',[0,0,-.14],true),coreP=part('nucleo',[0,.12,0]),mark=part('marcadores'),field=part('campo');const W=d.L,H=d.tipo==='toroidal'?.13:.25,Z=d.tipo==='toroidal'?.27:.16;
box(base,[W+.055,.018,Z+.04],green,[0,-H/2-.018,0]);for(const z of [-Z/2,Z/2]){const p=z>0?coverF:coverB;box(p,[W+.02,H+.02,.006],green,[0,0,z],0,.9);for(const x of [-W/2,W/2])box(p,[.008,H+.02,.02],green,[x,0,z],0);}
function terminal(id,xyz,branch,coilEnd){const p=part('terminal'+id,[0,-.06,0]);box(p,[.014,.019,.016],ins,[xyz[0],xyz[1]+.009,xyz[2]]);mesh(p,new T.CylinderGeometry(.0035,.0035,.016,16),metal,xyz,.65);ports[id]={pos:[xyz[0],xyz[1]-.008,xyz[2]],normal:[0,-1,0],part:'terminal'+id};points[id]=ports[id].pos;linePath(branch,[coilEnd,[coilEnd[0],xyz[1]+.024,coilEnd[2]],[xyz[0],xyz[1]+.024,xyz[2]],[xyz[0],xyz[1]+.008,xyz[2]]],.0015,copper);}
function fieldLoop(pts,phase){const curve=new T.CatmullRomCurve3(pts.map(vec),true,'centripetal');const ms=Array.from({length:24},()=>mesh(field,new T.SphereGeometry(.0024,9,7),0x89dbef));fields.push({curve,ms,phase});}
function coilStraight(id,x,y,len,n,col,r,phase,primary){const p=part(id,[x===0?(primary?-.08:.08):Math.sign(x)*.10,primary?.035:-.035,0]);const N=clamp(Math.round(Math.log10(n+1)*8),6,34),pts=Array.from({length:N*22+1},(_,i)=>{const u=i/(N*22),a=TAU*N*u;return [x+r*Math.cos(a),y-len/2+u*len,r*Math.sin(a)];});wire(p,pts,Math.min(.0018,len/N*.30),col);const m=Array.from({length:8},()=>mesh(mark,new T.SphereGeometry(.0023,9,7),0xa2e8ed));dots.push({pts,ms:m,phase,primary});points[id]=[x,y,0];return {p,ends:[pts[0],pts.at(-1)]};}
if(d.tipo==='toroidal'){const R=.087,r=.027;const ring=mesh(coreP,new T.TorusGeometry(R,r,24,96),steel,[0,0,0],.25);ring.rotation.x=PI/2;
 for(let j=0;j<2;j++){const primary=j===0,id=primary?'primario0':'secundario0',p=part(id,[0,primary?.08:-.08,0]),n=primary?d.Np:d.Ns,N=clamp(Math.round(Math.log10(n+1)*10),8,38),start=j*PI+.14,span=PI-.28;const pts=Array.from({length:24*N+1},(_,i)=>{const u=i/(24*N),a=start+span*u,b=TAU*N*u,rr=R+.030*Math.cos(b);return [rr*Math.cos(a),.030*Math.sin(b),rr*Math.sin(a)];});wire(p,pts,.0016,primary?copper:bronze);points[id]=pts[Math.floor(pts.length/2)];const m=Array.from({length:8},()=>mesh(mark,new T.SphereGeometry(.0023,9,7),0xa2e8ed));dots.push({pts,ms:m,phase:0,primary});for(let k=0;k<2;k++)terminal((primary?'P':'S')+(k+1),[(k?1:-1)*.082,-H/2-.035,primary?.10:-.10],p,pts[k?pts.length-1:0]);}
 fieldLoop(Array.from({length:16},(_,i)=>[R*Math.cos(i*TAU/16),.031,R*Math.sin(i*TAU/16)]),0);
}else{const xs=d.fases===3?[-.112,0,.112]:[-.083,.083],leg=.035,dep=.034,barY=.105;for(const x of xs)box(coreP,[leg,2*barY,dep],steel,[x,0,0],.25);for(const y of [-barY,barY])box(coreP,[xs.at(-1)-xs[0]+leg,leg,dep],steel,[0,y,0],.25);for(let k=0;k<8;k++)for(const y of [-barY,barY])box(coreP,[xs.at(-1)-xs[0]+leg,.001,.0007],0x93a19a,[0,y-leg*.45+k*leg*.9/7,dep/2+.0004]);
 for(let j=0;j<d.fases;j++){const a=coilStraight('primario'+j,xs[j],d.fases===3?.044:0,d.fases===3?.077:.148,d.Np,copper,.029,j,true),b=coilStraight('secundario'+j,d.fases===3?xs[j]:xs[1],d.fases===3?-.044:0,d.fases===3?.077:.148,d.Ns,bronze,.029,j,false);for(let k=0;k<2;k++){const x=d.fases===3?xs[j]+(k?1:-1)*.018:(k?1:-1)*.044;terminal('P'+(j*2+k+1),[x,-H/2-.035,.055],a.p,a.ends[k]);terminal('S'+(j*2+k+1),[x,-H/2-.035,-.055],b.p,b.ends[k]);}}
 if(d.fases===1)fieldLoop([[xs[0],-.085,.023],[xs[0],.085,.023],[xs[1],.085,.023],[xs[1],-.085,.023]],0);else{fieldLoop([[xs[0],-.085,.023],[xs[0],.085,.023],[0,.085,.023],[0,-.085,.023]],0);fieldLoop([[0,-.085,.023],[0,.085,.023],[xs[1+1],.085,.023],[xs[2],-.085,.023]],2);}}
function ponto(id){if(!Object.hasOwn(points,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(vec(points[id]));}
function porta(id){if(!Object.hasOwn(ports,id))throw RangeError('porta');g.updateWorldMatrix(true,true);const p=ports[id],m=pecas[p.part].matrixWorld;return {tipo:'eletrica',pos:vec(p.pos).applyMatrix4(m).toArray(),normal:vec(p.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),toSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=toSet(f.destaque),iso=toSet(f.isolar);if(v==='isolado'&&!iso.size)Object.keys(pecas).filter(x=>x==='nucleo'||x.startsWith('primario')||x.startsWith('secundario')).forEach(x=>iso.add(x));for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const z=f[key]?.[id];if(z!==undefined){if(!Array.isArray(z)||z.length!==3||!z.every(Number.isFinite))throw RangeError(key);target.set(target.x+z[0],target.y+z[1],target.z+z[2]);}}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='carcacaFrente')&&!(id==='campo'&&(!f.campo||ex>0||st.fluxoPico===0))&&!(id==='marcadores'&&(!f.marcadores||ex>0));p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf2c481),.55);ma.opacity=v==='transparente'&&meta[id].cover?.15:m.userData.opacity;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}const mod=x=>((x%1)+1)%1;for(const {curve,ms,phase} of fields){const fl=st.fases[phase].fluxo,ratio=fl/Math.max(st.fluxoPico,1e-20);ms.forEach((m,j)=>{m.position.copy(curve.getPoint(mod(j/ms.length+ratio*.07)));m.scale.setScalar(.35+.65*Math.abs(ratio));m.visible=Math.abs(ratio)>1e-6;});}for(const {pts,ms,phase,primary} of dots){const i=st.fases[phase][primary?'correntePrimario':'correnteSecundario'],ip=Math.SQRT2*st[primary?'correntePrimarioRMS':'correnteSecundarioRMS'],ratio=i/Math.max(ip,1e-20);ms.forEach((m,j)=>{m.position.set(...pts[Math.min(pts.length-1,Math.floor(mod(j/ms.length+ratio*.06)*(pts.length-1)))]);m.visible=Math.abs(ratio)>1e-6;});}last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos:points,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02TransformadoresV1={...core,versao:'1.0.0',criar,criarMonofasico:o=>criar({...o,tipo:'monofasico'}),criarToroidal:o=>criar({...o,tipo:'toroidal'}),criarTrifasico:o=>criar({...o,tipo:'trifasico'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02TransformadoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02TransformadoresV1",false);

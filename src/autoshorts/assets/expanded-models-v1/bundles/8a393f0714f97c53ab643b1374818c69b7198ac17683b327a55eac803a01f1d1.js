;(function(){if(Object.hasOwn(K,"MPM02MicrocontroladoresV1")||Object.hasOwn(window,"MPM02MicrocontroladoresV1"))throw Error("Expanded namespace occupied: "+"MPM02MicrocontroladoresV1");})();
(function(root){'use strict';
const tipos=['dip','qfp','placa'],vistas=['montado','corte','transparente','isolado'],falhas=['normal','reset','clockParado','gpioAberto','subtensao'];
const mod=(n,m)=>((n%m)+m)%m;
function num(v,d,a,b,n){v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n);return v;}
function choice(v,d,a,n){v=v??d;if(!a.includes(v))throw RangeError(n);return v;}
function modelo(o={}){const tipo=choice(o.tipo,'dip',tipos,'tipo'),bits=num(o.bitsADC,10,8,12,'bitsADC');if(!Number.isInteger(bits))throw RangeError('bitsADC');const vref=num(o.vref,3.3,.5,5.5,'vref');return {tipo,bitsADC:bits,vref,clock:num(o.clock,8,0.1,1000000,'clock'),escala:num(o.escala,tipo==='placa'?12:32,.1,300,'escala'),largura:tipo==='placa'?.052:tipo==='dip'?.010:.016,profundidade:tipo==='placa'?.028:tipo==='dip'?.021:.016,pinos:tipo==='dip'?14:32};}
function adc(v,vref=3.3,bits=10){num(v,0,-100,100,'entrada');num(vref,3.3,.5,5.5,'vref');num(bits,10,8,12,'bits');if(!Number.isInteger(bits))throw RangeError('bits');const max=2**bits-1;return Math.min(max,Math.max(0,Math.round(v/vref*max)));}
function pwm(t,f,d){num(t,0,0,1e9,'tempo');num(f,10,.01,1e6,'frequenciaPWM');num(d,.5,0,1,'duty');return d===1||d>0&&mod(t*f,1)<d?1:0;}
function simular(t,f={},d=modelo()){t=num(t,0,0,1e7,'tempo');const speed=num(f.velocidade,1,0,100,'velocidade'),u=t*speed,modo=choice(f.modo,'adc',['adc','pwm','piscar'],'modo'),falha=choice(f.falha,'normal',falhas,'falha'),alimentacao=num(f.alimentacao,d.vref,0,6,'alimentacao'),entrada=num(f.analogico,1.8,-100,100,'analogico'),limiar=num(f.limiar,.5,0,1,'limiar'),duty=num(f.duty,.5,0,1,'duty'),freq=num(f.frequenciaPWM,2,.01,1e6,'frequenciaPWM'),reset=falha==='reset'||falha==='subtensao'||alimentacao<d.vref*.8,parado=falha==='clockParado',c=reset||parado?0:Math.floor(u*d.clock),ciclo=Math.floor(c/4),etapa=c%4,max=2**d.bitsADC-1;
// Entrada constante durante um ensaio; snapshot de firmware de quatro etapas, não emulador ISA.
const amostra=reset||parado?0:adc(entrada,d.vref,d.bitsADC),ram=reset||parado?0:etapa>=1||ciclo>0?amostra:0,cmp=reset||parado?false:(etapa>=2||ciclo>0)&&amostra>=Math.round(limiar*max),commit=!reset&&!parado&&(ciclo>0||etapa===3),pwmEnable=commit&&modo==='pwm',gpio=commit?(modo==='adc'?(cmp?1:0):modo==='pwm'?pwm(u,freq,duty):Math.floor(u*2)%2):0,aberto=falha==='gpioAberto',highZ=reset||aberto||!commit;
return {tempo:t,tempoSimulado:u,tipo:d.tipo,modo,falha,alimentacao,clock:d.clock,ciclo,instrucao:reset?'RESET':parado?'CLOCK_STOP':['ADC','STORE','CMP','OUT'][etapa],pc:etapa,adc:amostra,ram,comparador:cmp,commit,pwmAtivo:pwmEnable,duty,dutyEfetivo:pwmEnable?duty:0,gpioLogico:gpio,gpioFisico:highZ?null:gpio,tenGPIO:highZ?null:gpio*alimentacao,altaImpedancia:highZ,reset,clockParado:parado,atividade:reset?['reset']:parado?[]:[['adc'],['ram'],['cpu'],['gpio','timer']][etapa]};}
function pinLayout(d){const arr=[];let id=1;if(d.tipo==='dip'){for(const side of [-1,1])for(let j=0;j<7;j++){const z=(side===-1?j-3:3-j)*.00254;arr.push({id:'P'+id++,x:side*.0065,z,side,axis:'x'});}}else{for(let s=0;s<4;s++)for(let j=0;j<8;j++){const a=(j-3.5)*.0015,k=.008;const q=[[ -k,a],[a,k],[k,-a],[-a,-k]][s];arr.push({id:'P'+id++,x:q[0],z:q[1],side:s<2?-1:1,axis:s%2===0?'x':'z'});}}return arr;}
const core={modelo,adc,pwm,simular,pinLayout};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02MicrocontroladoresV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),portas={},pontos={centro:[0,0,0],camera:[.04,.045,.04]},act={},pins=pinLayout(d);let last,disposed=false;g.name='M02.051 '+d.tipo;g.scale.setScalar(d.escala);const c={shell:0x3d554b,metal:0xb7c8cb,gold:0xd1a56b,die:0x799caa,board:0x56866d,cream:0xe2d9bb};const y=d.tipo==='placa'?.002:0,h=d.tipo==='dip'?.004:.0025,w=d.tipo==='dip'?.008:.012,z=d.tipo==='dip'?.020:.012;
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,color,pos=[0,0,0],metal=0){const ma=new T.MeshStandardMaterial({color,metalness:metal,roughness:.52});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,s,col,pos,m=0)=>mesh(p,new T.BoxGeometry(...s),col,pos,m),cyl=(p,r,h,col,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,24),col,pos,.5),vec=x=>new T.Vector3(...x);
function rod(p,a,b,r,col){const A=vec(a),B=vec(b),v=B.clone().sub(A);if(v.length()<1e-10)return;const m=mesh(p,new T.CylinderGeometry(r,r,v.length(),10),col,A.clone().add(B).multiplyScalar(.5).toArray(),.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
const base=part('base',[0,-.009,0]);box(base,[w,.0008,z],c.shell,[0,y-.0004,0]);const cover=part('carcaca',[0,.025,0],true);box(cover,[w,h,z],c.shell,[0,y+h/2,0]);const orientation=part('marcaPino1',[0,.025,0],true);cyl(orientation,.0006,.00015,c.cream,[-w*.35,y+h+.000075,-z*.4]);
const die=part('silicio',[0,.008,0]);box(die,[w*.67,.00038,z*.6],c.die,[0,y+.00035,0]);const blocks=[['cpu',-.0015,-.002,0x81af98],['flash',.0015,-.002,0xaab9cb],['ram',-.0015,.001,0xcea879],['adc',.0015,.001,0x8dacc8],['timer',-.0015,.004,0x93b9a4],['gpio',.0015,.004,0xcdbb80],['reset',0,-.0045,0xc28872]];for(const [id,x,bz,col] of blocks){const p=part(id,[x*3,.013,bz*2]);const zz=bz*(z/.020);act[id]=box(p,[.0023,.0002,.0017*(z/.020)],col,[x,y+.00064,zz]);}
const wb=part('wireBonds',[0,.004,0]);for(const pin of pins){const {id,x,z:zz,axis}=pin,p=part(id,[x*1.1,-.007,zz*1.1]),sx=axis==='x'?Math.sign(x)*w/2:x*.72,sz=axis==='z'?Math.sign(zz)*z/2:zz*.72;const outer=[x,y-.00065,zz];rod(p,[sx,y+.0001,sz],[x,y+.0001,zz],.00034,c.metal);if(d.tipo==='dip')rod(p,[x,y+.0001,zz],[x,y-.004,zz],.00032,c.metal);else {box(p,[axis==='x'?.0017:.00065,.00035,axis==='z'?.0017:.00065],c.metal,outer,.7);rod(p,[x,y+.0001,zz],outer,.00023,c.metal);if(d.tipo==='placa')rod(p,outer,[x,.0001,zz],.00023,c.metal);}const start=[sx*.62,y+.00056,sz*.59],end=[sx,y+.00008,sz];const path=new T.QuadraticBezierCurve3(vec(start),vec([(start[0]+end[0])/2,y+.002,(start[2]+end[2])/2]),vec(end));mesh(wb,new T.TubeGeometry(path,12,.000065,6,false),c.gold,[0,0,0],.7);const pos=d.tipo==='dip'?[x,y-.004,zz]:d.tipo==='placa'?[x,.0001,zz]:outer;portas[id]={pos,normal:[0,-1,0],part:id};pontos[id]=pos;}
if(d.tipo==='placa'){const pcb=part('pcb',[0,-.023,0]);box(pcb,[.052,.0016,.028],c.board,[0,-.0008,0]);for(const k of [-1,1]){const p=part(k<0?'headerA':'headerB',[0,-.012,k*.012]);for(let j=0;j<12;j++){const x=(j-5.5)*.0038;box(p,[.0027,.002,.0027],c.shell,[x,.001,k*.012]);cyl(p,.00045,.005,c.gold,[x,.0025,k*.012]);} }const usb=part('usb',[-.028,0,0]);box(usb,[.009,.004,.008],c.metal,[-.023,.002,0],.6);box(usb,[.0003,.0025,.006],0x38413e,[-.0276,.002,0]);const reg=part('regulador',[.025,.01,0]);box(reg,[.004,.0015,.004],c.shell,[.016,.001,0]);const led=part('led',[.019,.012,-.009]);act.led=box(led,[.002,.001,.002],0x8fc99e,[.020,.001,-.007]);const tracks=part('trilhas',[0,-.002,0]);for(let i=0;i<8;i++){const x=(i-3.5)*.0015;rod(tracks,[x,.00012,.008],[x*4,.00012,.012],.00014,c.gold);rod(tracks,[x,.00012,-.008],[x*4,.00012,-.012],.00014,c.gold);}}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(vec(pontos[id]));}function porta(id){const a=portas[id];if(!a)throw RangeError('porta');g.updateWorldMatrix(true,true);const m=pecas[a.part].matrixWorld;return {tipo:'eletrica',pos:vec(a.pos).applyMatrix4(m).toArray(),normal:vec(a.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,d),vista=choice(f.vista,'montado',vistas,'vista'),ex=num(f.explodir,0,0,1,'explodir'),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=set(f.destaque),iso=set(f.isolar);if(vista==='isolado'&&!iso.size)for(const k of ['silicio','cpu','ram','flash','adc','timer','gpio','reset'])iso.add(k);for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [k,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[k]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(k);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(vista==='corte'&&meta[id].cover);p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf5d197),.65);ma.emissive.setHex(0);ma.emissiveIntensity=1;if(f.marcadores&&st.atividade.includes(id)||id==='led'&&st.gpioFisico===1){ma.emissive.setHex(0x73c9a2);ma.emissiveIntensity=.8;}ma.opacity=meta[id].cover&&vista==='transparente'?.16:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02MicrocontroladoresV1={...core,versao:'1.0.0',criar,criarDIP:o=>criar({...o,tipo:'dip'}),criarQFP:o=>criar({...o,tipo:'qfp'}),criarPlaca:o=>criar({...o,tipo:'placa'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02MicrocontroladoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02MicrocontroladoresV1",false);

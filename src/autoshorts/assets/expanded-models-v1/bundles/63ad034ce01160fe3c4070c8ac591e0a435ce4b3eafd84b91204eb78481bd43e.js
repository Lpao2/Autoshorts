;(function(){if(Object.hasOwn(K,"MPM02TurboV1")||Object.hasOwn(window,"MPM02TurboV1"))throw Error("Expanded namespace occupied: "+"MPM02TurboV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,types=['wastegate','fixo'],faults=['normal','semEscape','wastegateAberta','wastegateFechada','vazamento','travado'];
function num(x,d,l,h,n){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<l||x>h)throw RangeError(n);return x;}
function pick(x,d,a,n){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(n);return x;}
function modelo(o={}){const tipo=pick(o.tipo,'wastegate',types,'tipo');return {tipo,escala:num(o.escala,1,.01,100,'escala'),raio:num(o.raio,.065,.035,.2,'raio'),inercia:num(o.inercia,3e-5,1e-6,.01,'inercia'),cargaCompressor:num(o.cargaCompressor,4e-5,1e-6,.004,'cargaCompressor'),atrito:num(o.atrito,1e-5,1e-6,.004,'atrito'),torqueMax:num(o.torqueMax,.45,.001,5,'torqueMax'),vazaoRef:num(o.vazaoRef,.12,.001,5,'vazaoRef'),omegaRef:9000,cp:1005,gamma:1.4};}
function simular(t,f={},d=modelo()){
 t=Math.max(0,num(t,0,-1e7,1e7,'tempo'));const falha=pick(f.falha,'normal',faults,'falha'),comando=num(f.escape,.8,0,1,'escape'),wg=num(f.wastegate,.2,0,1,'wastegate'),dir=pick(f.direcao,1,[-1,1],'direcao visual'),speed=num(f.velocidadeVisual,0.001,0,1,'velocidadeVisual'),w0=num(f.rpmInicial,0,0,200000,'rpmInicial')*TAU/60,T1=num(f.temperaturaEntrada,298.15,200,400,'temperaturaEntrada'),p1=num(f.pressaoEntrada,101325,20000,150000,'pressaoEntrada'),eta=num(f.eficienciaCompressor,.72,.3,1,'eficienciaCompressor');
 const bypass=d.tipo==='fixo'?0:falha==='wastegateAberta'?1:falha==='wastegateFechada'?0:wg,drive=falha==='semEscape'?0:d.torqueMax*comando*(1-bypass),B=d.cargaCompressor+d.atrito,tau=d.inercia/B,inf=drive/B,q=-Math.expm1(-t/tau),blocked=falha==='travado',w=blocked?0:w0+(inf-w0)*q,theta=blocked?0:inf*t+(w0-inf)*tau*q,acc=blocked?0:(drive-B*w)/d.inercia,pc=d.cargaCompressor*w*w,pf=d.atrito*w*w,pt=drive*w,de=d.inercia*w*acc,md=d.vazaoRef*w/d.omegaRef,dt=md>0?pc/(md*d.cp):0,T2=T1+dt,rp=(1+eta*dt/T1)**(d.gamma/(d.gamma-1)),boost=p1*(rp-1),boostEntregue=boost*(falha==='vazamento'?.25:1);
 return {tipo:d.tipo,falha,t,escape:comando,wastegate:bypass,rpm:w*60/TAU,omega:w,omegaFinal:blocked?0:inf,tau,theta:dir*speed*theta,thetaFisico:theta,aceleracao:acc,torqueEscape:drive,torqueReacao:blocked?drive:0,potenciaTurbina:pt,potenciaCompressor:pc,perdaAtrito:pf,variacaoEnergia:de,energiaCin : .5*d.inercia*w*w,vazao:md,temperaturaEntrada:T1,temperaturaSaida:T2,razaoPressao:rp,pressaoCompressor:p1+boost,pressaoSaida:p1+boostEntregue,boost:boostEntregue,pressaoEntrada:p1};
}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02TurboV1)return;
function criar(o={}){const d=modelo(o),R=d.raio,g=new T.Group(),pecas={},meta={},pontos={centro:[0,0,0],camera:[4*R,5*R,9*R]},portas={},geos=new Set(),mats=new Set();g.name='M02.062 '+d.tipo;g.scale.setScalar(d.escala);let last,disposed=false;const C={green:0x739a84,steel:0xb8cbd0,gray:0x526b65,brass:0xc6a06c,hot:0xdb9b68,cold:0x83bed2,base:0x476b59},vec=p=>new T.Vector3(...p);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false,rotor=false){const p=new T.Group();p.name=id;pecas[id]=p;meta[id]={base,ex,cover,rotor};g.add(p);return p;}
function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,metalness:.32,roughness:.47,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();m.castShadow=m.receiveShadow=true;p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,s,c,pos)=>mesh(p,new T.BoxGeometry(...s),c,pos);function cyl(p,r1,r2,h,c,pos,start=0,len=TAU,open=false){const m=mesh(p,new T.CylinderGeometry(r1,r2,h,40,1,open,start,len),c,pos);m.rotation.z=-PI/2;return m;}
function ring(p,r,ri,h,c,pos){const s=new T.Shape();s.absarc(0,0,r,0,TAU,false);const hole=new T.Path();hole.absarc(0,0,ri,0,TAU,true);s.holes.push(hole);const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:32});geo.translate(0,0,-h/2);const m=mesh(p,geo,c,pos);m.rotation.y=PI/2;return m;}
function tube(p,pts,r,c){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)),36,r,12,false),c);}
const base=part('base',[0,-1.55*R,0],[0,-R,0]);box(base,[5.8*R,.20*R,3.3*R],C.base,[0,0,0]);box(base,[.85*R,.9*R,1.35*R],C.green,[0,.5*R,0]);
const shaft=part('eixo',[0,0,0],[0,0,-1.4*R],false,true);cyl(shaft,.095*R,.095*R,3.35*R,C.steel,[0,0,0]);
const center=part('corpoCentral',[0,0,0],[0,-1.1*R,0],true);ring(center,.53*R,.22*R,.95*R,C.green,[0,0,0]);for(const x of [-.34,.34])ring(center,.62*R,.22*R,.10*R,C.gray,[x*R,0,0]);
for(const [id,x] of [['mancalC',-.28],['mancalT',.28]]){const p=part(id,[x*R,0,0],[0,-.9*R,0]);ring(p,.21*R,.10*R,.15*R,C.brass,[0,0,0]);}
function impeller(id,x,hot){const p=part(id,[x*R,0,0],[Math.sign(x)*1.2*R,0,0],false,true),c=hot?C.brass:C.steel;cyl(p,.83*R,.83*R,.13*R,c,[0,0,0]);cyl(p,.18*R,.30*R,.4*R,c,[(hot?-.06:.06)*R,0,0]);for(let i=0;i<12;i++){const b=new T.Group();b.rotation.x=i*TAU/12;p.add(b);const m=box(b,[.23*R,.58*R,.085*R],c,[(hot?-.13:.13)*R,.49*R,.05*R]);m.rotation.x=hot?-.34:.34;}}
impeller('rotorCompressor',-1.02,false);impeller('rotorTurbina',1.02,true);
for(const [id,x,hot] of [['compressor',-1.02,false],['turbina',1.02,true]]){const c=hot?C.brass:C.green;for(const front of [true,false]){const p=part(id+(front?'Frontal':'Traseira'),[x*R,0,0],[0,0,(front?1:-1)*1.55*R],front);const m=mesh(p,new T.TorusGeometry(.91*R,.25*R,16,48,PI),c);m.rotation.set(0,PI/2,0);m.rotateZ(front?PI/2:-PI/2);cyl(p,1.12*R,1.12*R,.48*R,c,[0,0,0],front?-PI/2:PI/2,PI,true);}const p=part(id+'Flange',[x*R,0,0],[Math.sign(x)*.9*R,0,0]);ring(p,.83*R,.46*R,.12*R,c,[(hot?.38:-.38)*R,0,0]);}
for(const [id,x,sign,c] of [['entradaAr',-1.75,-1,C.steel],['saidaEscape',1.75,1,C.brass]]){const p=part(id,[x*R,0,0],[sign*R,0,0]);ring(p,.55*R,.41*R,.56*R,c,[0,0,0]);pontos[id]=[sign*.28*R,0,0];portas[id]={parte:id,normal:[sign,0,0],tipo:'fluido'};}
for(const [id,x,c,sign] of [['saidaAr',-1.02,C.green,1],['entradaEscape',1.02,C.brass,-1]]){const p=part(id,[x*R,0,0],[0,1.4*R,0]);tube(p,[[0,.77*R,0],[0,1.12*R,.2*sign*R],[0,1.45*R,.56*sign*R]],.24*R,c);const m=ring(p,.32*R,.22*R,.11*R,c,[0,1.45*R,.56*sign*R]);const n=vec([0,.33,.36*sign]).normalize();m.quaternion.setFromUnitVectors(vec([0,0,1]),n);pontos[id]=vec([0,1.45*R,.56*sign*R]).addScaledVector(n,.055*R).toArray();portas[id]={parte:id,normal:n.toArray(),tipo:'fluido'};}
let gate,rod;if(d.tipo==='wastegate'){const p=part('desvio',[1.02*R,0,0],[0,-R,0]);tube(p,[[0,.90*R,-.15*R],[.55*R,.75*R,-.25*R],[.8*R,.3*R,-.05*R],[.65*R,0,0]],.13*R,C.brass);gate=part('wastegate',[1.57*R,.75*R,-.25*R],[0,1.2*R,0]);cyl(gate,.13*R,.13*R,.045*R,C.steel,[0,0,0]);const a=part('atuador',[.6*R,1.46*R,-.63*R],[0,1.1*R,0]);cyl(a,.23*R,.23*R,.35*R,C.gray,[0,0,0]);rod=part('hasteWastegate',[.9*R,1.25*R,-.55*R],[0,1.1*R,0]);cyl(rod,.045*R,.045*R,.75*R,C.steel,[0,0,0]);}
const flow=part('fluxo');for(let j=0;j<20;j++){const m=mesh(flow,new T.SphereGeometry(.033*R,10,8),j<10?C.cold:C.hot,[0,0,0]);m.userData.idx=j;}
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),e=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(k=>!meta[k].cover).forEach(k=>iso.add(k));for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.base).addScaledVector(vec(m.ex),e);p.rotation.set(m.rotor?s.theta:0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&m.cover);p.traverse(z=>{if(!z.isMesh)return;const a=z.material;a.color.copy(z.userData.base);if(hi.has(id))a.color.lerp(new T.Color(0xf5d190),.65);a.opacity=view==='transparente'&&m.cover?.18:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;});}if(gate){gate.rotation.z=s.wastegate*PI/2;rod.position.x+=s.wastegate*.12*R;}
flow.visible=flow.visible&&f.marcadores!==false&&view!=='montado'&&e<.05&&(s.vazao>0||s.torqueEscape>0);for(const m of flow.children){const j=m.userData.idx,z=((j%10/10+t*.55)%1+1)%1,hot=j>=10;if(hot){m.visible=s.falha!=='semEscape'&&(s.torqueEscape>0||s.escape*s.wastegate>0);m.position.set((1.02+.75*z)*R,(1.5*(1-z))*R,-.45*(1-z)*R);}else{m.visible=s.vazao>0;m.position.set((-1.95+.93*Math.min(1,z*2))*R,Math.max(0,2*z-1)*1.4*R,Math.max(0,2*z-1)*.56*R);}}
for(const [id,p] of Object.entries(pecas))for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02TurboV1={...core,versao:'1.0.0',criar,criarWastegate:o=>criar({...o,tipo:'wastegate'}),criarFixo:o=>criar({...o,tipo:'fixo'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02TurboV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02TurboV1",false);

;(function(){if(Object.hasOwn(K,"MPM02TurbinaGasV1")||Object.hasOwn(window,"MPM02TurbinaGasV1"))throw Error("Expanded namespace occupied: "+"MPM02TurbinaGasV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,types=['axial','radial'],faults=['normal','semCombustao','compressorDegradado','turbinaDegradada','travado'];
function num(x,d,l,h,n){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<l||x>h)throw RangeError(n);return x;}
function pick(x,d,arr,n){x=x===undefined?d:x;if(!arr.includes(x))throw RangeError(n);return x;}
function modelo(o={}){const tipo=pick(o.tipo,'axial',types,'tipo');return {tipo,escala:num(o.escala,1,.01,100,'escala'),raio:num(o.raio,tipo==='axial'?.24:.17,.08,.6,'raio'),cp:num(o.cp,1005,500,2000,'cp'),gamma:num(o.gamma,1.4,1.05,1.67,'gamma')};}
function simular(t,f={},d=modelo()){
 num(t,0,-1e7,1e7,'tempo');const falha=pick(f.falha,'normal',faults,'falha'),rpm=num(f.rpm,300,0,100000,'rpm'),dir=pick(f.direcao,1,[-1,1],'direcao'),T1=num(f.temperaturaEntrada,288.15,200,400,'temperaturaEntrada'),p1=num(f.pressaoEntrada,101325,10000,200000,'pressaoEntrada'),rp=num(f.razaoPressao,d.tipo==='axial'?8:4,1,30,'razaoPressao'),etaC=num(f.eficienciaCompressor,.84,.35,1,'eficienciaCompressor')*(falha==='compressorDegradado'?.7:1),etaT=num(f.eficienciaTurbina,.88,.35,1,'eficienciaTurbina')*(falha==='turbinaDegradada'?.7:1),loss=num(f.perdaPressao,.04,0,.2,'perdaPressao'),etaM=num(f.eficienciaMecanica,.97,.5,1,'eficienciaMecanica'),target=num(f.temperaturaTurbina,1250,400,1900,'temperaturaTurbina'),mass=num(f.vazao,d.tipo==='axial'?6:1.2,0,100,'vazao');
 const running=rpm>0&&falha!=='travado',mdot=running?mass:0,n=running?dir*rpm:0,theta=TAU*n*t/60,ratio=running?rp:1,exp=(d.gamma-1)/d.gamma,p2=p1*ratio,T2=T1*(1+(ratio**exp-1)/etaC),p3=running?Math.max(p1,p2*(1-loss)):p1,p4=p1,T3=running&&falha!=='semCombustao'?Math.max(T2,target):T2,T4=T3*(1-etaT*(1-(p4/p3)**exp)),wc=d.cp*(T2-T1),wt=d.cp*(T3-T4),qin=d.cp*(T3-T2),qout=d.cp*(T4-T1),Pc=mdot*wc,Pt=mdot*wt,Qin=mdot*qin,Qout=mdot*qout,Pmech=Pt*(1-etaM),Pnet=Pt-Pc-Pmech;
 return {tipo:d.tipo,falha,rpm:n,theta,vazao:mdot,razaoPressao:ratio,estacoes:[{T:T1,p:p1},{T:T2,p:p2},{T:T3,p:p3},{T:T4,p:p4}],potenciaCompressor:Pc,potenciaTurbina:Pt,calorEntrada:Qin,calorRejeitado:Qout,perdaMecanica:Pmech,potenciaLiquida:Pnet,torque:n?Pnet/(n*TAU/60):0,rendimento:Qin>0&&Pnet>=0?Pnet/Qin:null,motorExterno:Pnet<0,combustao:running&&mdot>0&&Qin>0};
}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02TurbinaGasV1)return;
function criar(o={}){const d=modelo(o),R=d.raio,g=new T.Group(),pecas={},meta={},pontos={centro:[0,0,0],camera:[3*R,5*R,10*R]},portas={},geos=new Set(),mats=new Set();g.name='M02.061 '+d.tipo;g.scale.setScalar(d.escala);let last,disposed=false;const C={green:0x739b86,steel:0xb9cdd1,gray:0x536e65,brass:0xc8a06b,hot:0xe5a46d,cold:0x83bfd4,base:0x476b59},vec=p=>new T.Vector3(...p);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false,rotor=false){const p=new T.Group();p.name=id;pecas[id]=p;meta[id]={base,ex,cover,rotor};g.add(p);return p;}
function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,metalness:.3,roughness:.48,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();m.castShadow=m.receiveShadow=true;p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,s,c,pos)=>mesh(p,new T.BoxGeometry(...s),c,pos);function cyl(p,r1,r2,h,c,pos,start=0,len=TAU,open=false){const m=mesh(p,new T.CylinderGeometry(r1,r2,h,48,1,open,start,len),c,pos);m.rotation.z=-PI/2;return m;}
function ring(p,r,ri,h,c,pos){const shape=new T.Shape();shape.absarc(0,0,r,0,TAU,false);const hole=new T.Path();hole.absarc(0,0,ri,0,TAU,true);shape.holes.push(hole);const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:32});geo.translate(0,0,-h/2);const m=mesh(p,geo,c,pos);m.rotation.y=PI/2;return m;}
const axial=d.tipo==='axial',xs=axial?[-2.45,-1.95,-1.45]:[-2.1],ts=axial?[1.15,1.65]:[1.45];const base=part('base',[0,-1.5*R,0],[0,-R,0]);box(base,[7.5*R,.24*R,2.7*R],C.base,[0,0,0]);for(const x of [-2.3,2.3])box(base,[.65*R,.8*R,1.6*R],C.green,[x*R,.45*R,0]);
const shaft=part('eixo',[0,0,0],[0,0,-1.4*R],false,true);cyl(shaft,.13*R,.13*R,7.15*R,C.steel,[0,0,0]);
for(const [id,x] of [['mancalEntrada',-3.1],['mancalSaida',2.9]]){const p=part(id,[x*R,0,0],[0,-.8*R,0]);ring(p,.39*R,.14*R,.26*R,C.gray,[0,0,0]);}
function stage(id,x,rad,hot,rotor,count){const p=part(id,[x*R,0,0],[0,rotor?1.35*R:-1.25*R,0],false,rotor);if(rotor)cyl(p,.31*R,.31*R,.16*R,hot?C.brass:C.steel,[0,0,0]);else ring(p,rad*R,.88*rad*R,.14*R,C.gray,[0,0,0]);for(let i=0;i<count;i++){const a=i*TAU/count,b=new T.Group();b.rotation.x=a;p.add(b);const h=(rad-.35)*R,m=box(b,[(axial?.20:.31)*R,h,.10*R],hot?C.brass:C.steel,[0,(.35*R+h/2),0]);m.rotation.y=rotor?.42:-.38; if(rotor&&!axial)m.rotation.x=.25;}return p;}
xs.forEach((x,i)=>{stage('compressor'+i,x,axial?.83+i*.035:1.05,false,true,axial?17:13);if(axial)stage('estatorC'+i,x+.23,.87+i*.035,false,false,18);});ts.forEach((x,i)=>{stage('estatorT'+i,x-.25,.85,true,false,15);stage('turbina'+i,x,.85-i*.04,true,true,axial?16:12);});
const chamber=part('camara',[0,0,0],[0,1.3*R,0]);for(const x of [-.65,.65])ring(chamber,.82*R,.40*R,.08*R,C.brass,[x*R,0,0]);for(let i=0;i<8;i++){const a=i*TAU/8;const m=box(chamber,[1.35*R,.10*R,.13*R],C.steel,[0,.78*R*Math.cos(a),.78*R*Math.sin(a)]);m.rotation.x=a;}
const inject=part('injetor',[0,R,0],[0,1.3*R,0]);const im=mesh(inject,new T.CylinderGeometry(.09*R,.09*R,.65*R,20),C.brass,[0,0,0]);
const flame=part('combustao',[0,0,0],[0,0,0]);for(let i=0;i<8;i++){const a=i*TAU/8;cyl(flame,.12*R,.18*R,.95*R,C.hot,[0,.55*R*Math.cos(a),.55*R*Math.sin(a)]);}
for(const [id,x,len,rad] of [['carcacaCompressor',-2,1.85,axial?1.0:1.18],['carcacaCombustao',0,1.5,1.0],['carcacaTurbina',1.45,1.55,.98]])for(const front of [true,false]){const p=part(id+(front?'Frontal':'Traseira'),[x*R,0,0],[0,0,(front?1:-1)*1.4*R],front);cyl(p,rad*R,rad*R,len*R,C.green,[0,0,0],front?-PI/2:PI/2,PI,true);}
for(const [id,x,sign] of [['entradaAr',-3.25,-1],['escapeGas',2.65,1]]){const p=part(id,[x*R,0,0],[sign*R,0,0]);ring(p,.96*R,.77*R,.22*R,C.gray,[0,0,0]);pontos[id]=[sign*.11*R,0,0];portas[id]={parte:id,normal:[sign,0,0],tipo:'fluido'};}
if(!axial){const p=part('difusorRadial',[-2.1*R,0,0],[0,1.2*R,0],true);ring(p,1.17*R,1.07*R,.30*R,C.brass,[0,0,0]);const duct=part('coletorRadial',[-1.55*R,1.0*R,0],[0,1.3*R,0],true);cyl(duct,.20*R,.20*R,1.25*R,C.green,[0,0,0]);}
pontos.entradaCombustivel=[0,.325*R,0];portas.entradaCombustivel={parte:'injetor',normal:[0,1,0],tipo:'fluido'};pontos.eixoSaida=[3.575*R,0,0];portas.eixoSaida={parte:'eixo',normal:[1,0,0],tipo:'mecanica'};
const flow=part('fluxo');for(let j=0;j<22;j++){const m=mesh(flow,new T.SphereGeometry(.025*R,10,8),C.cold,[0,0,0]);m.userData.idx=j;}
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),e=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(k=>!meta[k].cover).forEach(k=>iso.add(k));for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.base).addScaledVector(vec(m.ex),e);p.rotation.set(m.rotor?s.theta:0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&m.cover);p.traverse(z=>{if(!z.isMesh)return;const a=z.material;a.color.copy(z.userData.base);if(hi.has(id))a.color.lerp(new T.Color(0xf5d190),.65);a.opacity=view==='transparente'&&m.cover?.18:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;});}
flame.visible=flame.visible&&s.combustao&&view!=='montado'&&e<.05;flow.visible=flow.visible&&f.marcadores!==false&&s.vazao>0&&view!=='montado'&&e<.05;for(const m of flow.children){const z=((m.userData.idx/22+t*.65)%1+1)%1,a=m.userData.idx*2.4;m.position.set((-3.1+6*z)*R,.58*R*Math.cos(a),.58*R*Math.sin(a));m.material.color.set(z<.4?C.cold:z<.65&&s.combustao?C.hot:C.steel);}
for(const [id,p] of Object.entries(pecas))for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02TurbinaGasV1={...core,versao:'1.0.0',criar,criarAxial:o=>criar({...o,tipo:'axial'}),criarRadial:o=>criar({...o,tipo:'radial'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02TurbinaGasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02TurbinaGasV1",false);

;(function(){if(Object.hasOwn(K,"MPM02CompressoresV1")||Object.hasOwn(window,"MPM02CompressoresV1"))throw Error("Expanded namespace occupied: "+"MPM02CompressoresV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,mod=(x,m)=>((x%m)+m)%m,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function num(x,d,lo,hi,k){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<lo||x>hi)throw RangeError(k);return x;}
function modelo(o={}){const tipo=o.tipo??'pistao';if(!['pistao','parafusos'].includes(tipo))throw RangeError('tipo');const D=num(o.diametro,.08,.035,.25,'diametro'),R=D/2,S=num(o.curso,D*.8,D*.3,D*1.5,'curso'),r=S/2,L=num(o.biela,4*r,2.8*r,8*r,'biela'),area=PI*R*R,Vd=area*S,C=num(o.folga,.08,.025,.3,'folga'),Vc=C*Vd,base=2.2*D,top=base+L+r+D*.075+Vc/area,rm=.48*D,rf=.43*D,dist=rm+rf+.018*D,len=2.7*D;
return {tipo,D,R,S,r,L,area,Vd,Vc,C,base,top,rm,rf,dist,len,deslocamento:num(o.deslocamento,Vd,1e-7,.05,'deslocamento'),razaoVolume:num(o.razaoVolume,3.4,1.2,8,'razaoVolume'),portas:tipo==='pistao'?{entrada:{pos:[-D*.8,top+D*.19,0],normal:[-1,0,0],diametro:D*.22},saida:{pos:[D*.8,top+D*.19,0],normal:[1,0,0],diametro:D*.22}}:{entrada:{pos:[-len*.35,base+R*1.6,0],normal:[0,1,0],diametro:D*.28},saida:{pos:[len*.35,base+R*1.6,0],normal:[0,1,0],diametro:D*.28}}};}
function pose(t,o={},d=modelo(o)){t=num(t,0,0,1e8,'tempo');const estado=o.estado??'normal';if(!['normal','travado','vazamento','descargaBloqueada','desmontado'].includes(estado))throw RangeError('estado');const rpm=num(o.rpm,600,0,12000,'rpm'),rate=num(o.velocidade,1,0,100,'velocidade'),n=estado==='travado'||estado==='desmontado'?0:rpm*rate,pin=num(o.pressaoEntrada,101325,1e3,2e6,'pressaoEntrada'),pout=num(o.pressaoSaida,6*pin,pin,2e7,'pressaoSaida'),gamma=num(o.expoente,1.3,1,1.67,'expoente'),Tin=num(o.temperatura,293.15,150,500,'temperatura'),eff=num(o.eficiencia,.85,0,1,'eficiencia')*(estado==='vazamento'?.55:1),angle=TAU*n*t/60+num(o.fase,0,-1e8,1e8,'fase'),a=mod(angle,TAU),crank=[d.r*Math.sin(a),d.base+d.r*Math.cos(a),0],y=crank[1]+Math.sqrt(d.L*d.L-crank[0]*crank[0]),x=d.base+d.L+d.r-y,Vmax=d.Vc+d.Vd,ratio=pout/pin;
let V,p,entrada,saida,etapa,FAD,etaVol,T;
if(d.tipo==='pistao'){V=d.Vc+d.area*x;const pBDC=Math.max(pin,pout*(d.Vc/Vmax)**gamma);const expand=a<PI;const pFree=expand?pout*(d.Vc/V)**gamma:pBDC*(Vmax/V)**gamma;p=expand?Math.max(pin,pFree):Math.min(pout,pFree);entrada=expand&&pFree<=pin&&n>0;saida=!expand&&pFree>=pout&&n>0;etapa=entrada?'admissao':saida?'descarga':expand?'reexpansao':'compressao';etaVol=clamp((Vmax-d.Vc*ratio**(1/gamma))/d.Vd,0,1);FAD=d.Vd*etaVol*n/60*eff;T=Tin*(p/pin)**((gamma-1)/gamma);}
else{const u=mod(angle*4/TAU,1);V=d.deslocamento/4*(1-u*(1-1/d.razaoVolume));p=pin*(d.deslocamento/4/V)**gamma;entrada=u<.1&&n>0;saida=u>.9&&n>0;etapa=entrada?'admissao':saida?'descarga':'compressao';etaVol=1;FAD=d.deslocamento*n/60*eff;T=Tin*(p/pin)**((gamma-1)/gamma);}
if(!n){entrada=false;saida=false;etapa='parado';}const alivio=estado==='descargaBloqueada'&&n>0;return {estado,rpmEfetiva:n,angulo:angle,anguloSecundario:-angle*4/6,crank,y,x,V,p,entrada,saida,etapa,etaVol,vazaoLivre:FAD,vazaoUtil:alivio?0:FAD,vazaoAlivio:alivio?FAD:0,temperaturaEstimada:T,pressaoEntrada:pin,pressaoSaida:pout,pressaoInternaDescarga:d.tipo==='parafusos'?pin*d.razaoVolume**gamma:pout};}
// Perfis helicoidais didáticos com envelopes separados; não são perfis conjugados de rotores industriais.
function rotorData(d,lobes=4,N=72,M=72){const R=lobes===4?d.rm:d.rf,twist=(lobes===4?1:-4/6)*TAU*1.15,vertices=[],indices=[];for(let j=0;j<=M;j++){let u=j/M;for(let i=0;i<N;i++){let a=TAU*i/N,rr=R*(.78+.22*Math.cos(lobes*(a-twist*u)));vertices.push((u-.5)*d.len,rr*Math.cos(a),rr*Math.sin(a));}}for(let j=0;j<M;j++)for(let i=0;i<N;i++){let a=j*N+i,b=j*N+(i+1)%N,c=b+N,e=a+N;indices.push(a,b,e,b,c,e);}for(const j of [0,M]){const p=vertices.length/3;vertices.push((j/M-.5)*d.len,0,0);for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;indices.push(...(j===0?[p,b,a]:[p,a,b]));}}return {vertices,indices};}
const core={modelo,pose,rotorData};if(typeof module==='object'&&module.exports)module.exports=core;if(!root||!root.THREE)return;const T=root.THREE,K=root.K;if(!K)throw Error('K ausente');if(K.MPM02CompressoresV1)return;
function criar(o={}){const d=modelo(o),{D,R,S,r,L,base,top,rm,rf,dist,len}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.029 '+d.tipo;g.scale.setScalar(num(o.escala,1,.01,100,'escala'));const C={verde:0x689482,aco:0xb9cdd4,bronze:0xcaa56d,escuro:0x405951,ar:0x64c5df,quente:0xe5ab5c,madeira:0xa58a72,borracha:0x33474c};
function part(id,ex=[0,0,0],cover=false){let a=new T.Group();a.name=id;g.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(a,geo,col,p=[0,0,0],rot=[0,0,0],fluid=false){let mat=new T.MeshStandardMaterial({color:C[col],roughness:.4,metalness:fluid?0:.3,side:T.DoubleSide,transparent:fluid,opacity:fluid?.32:1,depthWrite:!fluid});let m=new T.Mesh(geo,mat);m.position.fromArray(p);m.rotation.set(...rot);m.userData.base=mat.color.clone();m.userData.fluid=fluid;a.add(m);geos.add(geo);mats.add(mat);return m;}
const cyl=(a,R,h,p,c='aco',rot=[0,0,0],fluid=false)=>mesh(a,new T.CylinderGeometry(R,R,h,64),c,p,rot,fluid),box=(a,w,h,z,p,c)=>mesh(a,new T.BoxGeometry(w,h,z),c,p),ann=(a,ri,ro,h,p,c='aco',rot=[0,0,0])=>mesh(a,new T.LatheGeometry([[ri,-h/2],[ro,-h/2],[ro,h/2],[ri,h/2],[ri,-h/2]].map(v=>new T.Vector2(...v)),64),c,p,rot);
const zrot=[PI/2,0,0],xrot=[0,0,-PI/2],support=part('base',[0,-D*.3,0]),cover=part('carcacaFrontal',[0,0,D*1.8],true),back=part('carcacaTraseira',[0,0,-D*.7],true),ports=part('bocais',[0,D*.6,0]),motor=part('motor',[-D,0,0]);box(support,D*4.4,D*.18,D*2.7,[0,D*.09,0],'madeira');let camCenter,fluid,crank,piston,rod,vIn,vOut,male,female,particles=[];
if(d.tipo==='pistao'){const pH=D*.15,bot=base+L-r-pH/2-D*.07,H=top-bot,Y=bot+H/2;camCenter=[0,(base+top)/2,0];box(support,D*1.45,base-D*.2,D*.65,[0,base/2, -D*.35],'verde');
for(const [a,start] of [[cover,-PI/2],[back,PI/2]]){for(const rr of [R,R+D*.09])mesh(a,new T.CylinderGeometry(rr,rr,H,64,1,true,start,PI),'verde',[0,Y,0]);for(let k=0;k<6;k++){let yy=bot+(k+.5)*H/6;mesh(a,new T.CylinderGeometry(R+D*.16,R+D*.16,D*.035,64,1,true,start,PI),'verde',[0,yy,0]);}}
const head=part('cabecote',[0,D*.95,0]);ann(head,R*.24,R+D*.14,D*.12,[0,top+D*.06,0],'verde');box(head,D*1.36,D*.14,D*.8,[0,top+D*.18,-D*.15],'verde');
crank=part('virabrequim',[0,0,D*.8]);cyl(crank,D*.53,D*.13,[0,0,0],'aco',zrot);cyl(crank,D*.10,D*.5,[0,0,0],'bronze',zrot);cyl(crank,D*.12,D*.22,[0,r,0],'bronze',zrot);box(crank,D*.3,r*.9,D*.13,[0,-r*.45,0],'escuro');
rod=part('biela',[0,0,D*.6]);ann(rod,D*.105,D*.17,D*.12,[0,0,0],'aco',zrot);ann(rod,D*.075,D*.13,D*.1,[0,L,0],'aco',zrot);box(rod,D*.13,L-D*.26,D*.085,[0,L/2,0],'aco');
piston=part('pistao',[0,0,D*.9]);cyl(piston,R*.985,pH,[0,0,0]);for(const s of [-.24,.24])ann(piston,R*.88,R,pH*.12,[0,s*pH,0],'borracha');cyl(piston,D*.075,D*.72,[0,0,0],'bronze',zrot);
const fluidPart=part('camara');fluid=cyl(fluidPart,R*.975,1,[0,0,0],'ar',[0,0,0],true);
for(const [id,x] of [['valvulaEntrada',-D*.25],['valvulaSaida',D*.25]]){const a=part(id,[0,D*.7,D*.35]);ann(a,D*.09,D*.14,D*.035,[x,top+D*.055,0],'bronze');const m=cyl(a,D*.11,D*.025,[x,top+D*.08,0]);if(x<0)vIn=m;else vOut=m;}
cyl(motor,D*.38,D*.8,[0,base,-D*.65],'verde',zrot);cyl(motor,D*.11,D*.4,[0,base,-D*.2],'aco',zrot);
for(const [key,pp] of Object.entries(d.portas)){const x=pp.pos[0];ann(ports,D*.11,D*.15,D*.45,[Math.sign(x)*D*.575,pp.pos[1],0],'aco',xrot);}
}else{camCenter=[0,base,0];const cy=base,z0=-dist/2,z1=dist/2;box(support,D*3.4,base-D*.16,D*1.7,[0,(base-D*.16)/2,0],'verde');const housingLength=len+D*.2;
for(const [a,start] of [[cover,-PI/2],[back,PI/2]])for(const [z,rad] of [[z0,rm],[z1,rf]]){mesh(a,new T.CylinderGeometry(rad+D*.06,rad+D*.06,housingLength,64,1,true,start,PI),'verde',[0,cy,z],xrot);}
const caps=part('tampas',[D*.8,0,0]);for(const x of [-housingLength/2,housingLength/2])for(const z of [z0,z1])ann(caps,D*.12,D*.55,D*.09,[x,cy,z],'aco',xrot);
for(const [id,z,lobes,col] of [['rotorMacho',z0,4,'bronze'],['rotorFemea',z1,6,'aco']]){const a=part(id,[0,D*.7,z<0?-D*.55:D*.55]);const data=rotorData(d,lobes),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.vertices,3));geo.setIndex(data.indices);geo.computeVertexNormals();mesh(a,geo,col);cyl(a,D*.12,len+D*.55,[0,0,0],'aco',xrot);if(lobes===4)male=a;else female=a;}
cyl(motor,D*.42,D*.9,[-len*.5-D*.65,cy,z0],'verde',xrot);for(const pp of Object.values(d.portas))ann(ports,D*.14,D*.18,D*.29,[pp.pos[0],pp.pos[1]-D*.145,0],'aco');const flow=part('ar');for(let i=0;i<32;i++)particles.push(mesh(flow,new T.SphereGeometry(D*.035,9,6),'ar'));}
const marker=part('marcadores');for(const p of Object.values(d.portas))mesh(marker,new T.ConeGeometry(D*.055,D*.14,12),'quente',p.pos,p.normal[0]?[0,0,-p.normal[0]*PI/2]:[0,0,0]);const pontos={centro:camCenter,camera:[D*2,camCenter[1]+D*2,D*6],...Object.fromEntries(Object.entries(d.portas).map(([k,v])=>[k,v.pos]))};let last,disposed=false;
function ponto(id){let v=pontos[id];if(id==='pistao'&&piston)v=[0,last.y,0];if(!v)throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...v));}
function porta(id){const p=d.portas[id];if(!p)throw RangeError('porta');g.updateWorldMatrix(true,false);let scale=g.getWorldScale(new T.Vector3());if(Math.min(...scale.toArray())<=0||Math.max(...scale.toArray())-Math.min(...scale.toArray())>1e-6)throw Error('escala uniforme positiva');return {...p,pos:ponto(id).toArray(),normal:new T.Vector3(...p.normal).transformDirection(g.matrixWorld).toArray(),diametro:p.diametro*scale.x,externo:p.diametro*1.3*scale.x};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,{...o,...f},d);const view=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(view))throw RangeError('vista');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const [id,a] of Object.entries(pecas)){a.position.set(...meta[id].ex).multiplyScalar(ex);a.rotation.set(0,0,0);a.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&id==='carcacaFrontal')&&(id!=='marcadores'||!!f.marcadores||iso.has(id))&&(!['camara','ar'].includes(id)||ex===0);a.traverse(m=>{if(!m.isMesh)return;let mat=m.material;mat.color.copy(m.userData.base);if(hi.has(id))mat.color.lerp(new T.Color(C.quente),.65);mat.opacity=m.userData.fluid?.32:view==='transparente'&&meta[id].cover?.16:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}
if(piston){crank.position.y+=base;crank.rotation.z=-last.angulo;rod.position.add(new T.Vector3(...last.crank));rod.rotation.z=Math.atan2(last.crank[0],last.y-last.crank[1]);piston.position.y+=last.y;const topP=last.y+D*.075;fluid.scale.y=Math.max(.00001,top-topP);fluid.position.y=(top+topP)/2;fluid.material.color.lerpColors(new T.Color(C.ar),new T.Color(C.quente),clamp(Math.log(last.p/last.pressaoEntrada)/Math.log(Math.max(1.01,last.pressaoSaida/last.pressaoEntrada)),0,1));vIn.position.y=top+D*.08+(last.entrada?D*.05:0);vOut.position.y=top+D*.08+(last.saida?D*.05:0);}else{male.position.add(new T.Vector3(0,base,-dist/2));female.position.add(new T.Vector3(0,base,dist/2));male.rotation.x=last.angulo;female.rotation.x=last.anguloSecundario;for(let i=0;i<particles.length;i++){const u=mod(i/particles.length+last.angulo/TAU*.4,1);particles[i].position.set((u-.5)*len,base+(Math.sin(i*2.4)*.13+.58)*D,(i%2?1:-1)*dist*.4);particles[i].visible=last.rpmEfetiva>0;}}
for(const [id,off] of Object.entries(f.offsets??{})){if(!pecas[id]||!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset');pecas[id].position.add(new T.Vector3(...off));}return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(v=>v.dispose());mats.forEach(v=>v.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02CompressoresV1={...core,criar,criarPistao:o=>criar({...o,tipo:'pistao'}),criarParafusos:o=>criar({...o,tipo:'parafusos'})};
})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02CompressoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CompressoresV1",false);

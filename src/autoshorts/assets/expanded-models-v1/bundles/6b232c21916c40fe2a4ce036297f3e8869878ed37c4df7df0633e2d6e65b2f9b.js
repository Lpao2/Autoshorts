;(function(){if(Object.hasOwn(K,"MPM02ValvulasV1")||Object.hasOwn(window,"MPM02ValvulasV1"))throw Error("Expanded namespace occupied: "+"MPM02ValvulasV1");})();
/* M02.023 — válvulas modulares, SI, eixo X, Y vertical, Three.js r160. */
(function(root){'use strict';
const TAU=2*Math.PI,types=['esfera','gaveta','retencao','alivio'],states=['normal','travado','vazamento','desmontado'];
function num(v,d,a,b,n){v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n+' inválido');return v;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function modelo(o={}){const tipo=o.tipo??'esfera';if(!types.includes(tipo))throw RangeError('tipo inválido');const D=num(o.diametro,.05,.012,.3,'diâmetro'),r=D/2,e=num(o.parede,.12*r,.035*r,.4*r,'parede'),L=8*r,A=Math.PI*r*r,curso=.55*r,pressaoAbertura=num(o.pressaoAbertura,tipo==='alivio'?250000:15000,0,2e7,'pressão de abertura'),k=num(o.rigidez,8000,1,1e8,'rigidez');return {tipo,D,r,e,L,A,curso,k,pressaoAbertura,portas:{entrada:{pos:[0,0,0],normal:[-1,0,0],diametro:D,externo:D+2*e},saida:{pos:[L,0,0],normal:[1,0,0],diametro:D,externo:D+2*e}}};}
function segmento(r,h){h=clamp(h,0,2*r);const a=r-h;return r*r*Math.acos(clamp(a/r,-1,1))-a*Math.sqrt(Math.max(0,r*r-a*a));}
function pose(t,o={},d=modelo(o)){if(!Number.isFinite(t))throw RangeError('tempo inválido');const estado=o.estado??'normal';if(!states.includes(estado))throw RangeError('estado inválido');const freq=num(o.frequencia,.25,0,10,'frequência'),dir=num(o.direcao,1,-1,1,'direção');if(Math.abs(dir)!==1)throw RangeError('direção ±1');const dp=num(o.deltaP,40000,-2e7,2e7,'deltaP'),rho=num(o.densidade,1000,1,20000,'densidade'),cd=num(o.cd,.65,0,1,'Cd');const manual=d.tipo==='esfera'||d.tipo==='gaveta';let u=manual?num(o.abertura,.5-.5*Math.cos(TAU*freq*t*dir),0,1,'abertura'):clamp((dp-d.pressaoAbertura)*d.A/d.k/d.curso,0,1);if(estado==='travado')u=num(o.aberturaTravada,0,0,1,'abertura travada');if(estado==='desmontado')u=0;
 const angulo=(1-u)*Math.PI/2,levantamento=u*(d.tipo==='gaveta'?2*d.r:d.curso);let area=d.tipo==='esfera'?d.A*Math.cos(angulo)**2:d.tipo==='gaveta'?segmento(d.r,levantamento):Math.min(d.A,TAU*d.r*levantamento);if(u===0)area=0;if(estado==='vazamento')area=Math.max(area,d.A*.015);if(estado==='desmontado')area=0;const q=(!manual&&dp<=0&&estado!=='vazamento')?0:Math.sign(dp)*cd*area*Math.sqrt(2*Math.abs(dp)/rho);return {tipo:d.tipo,estado,abertura:u,angulo,levantamento,area,fracaoArea:area/d.A,deltaP:dp,vazao:q,velocidade:q/d.A,forcaPressao:dp*d.A,forcaMola:d.pressaoAbertura*d.A+d.k*levantamento};}
const api={modelo,pose,segmento};if(typeof module==='object'&&module.exports)module.exports=api;if(!root||!root.K||!root.THREE)return;const T=root.THREE,K=root.K;if(K.MPM02ValvulasV1)return;
function criar(o={}){const d=modelo(o),{r,e,L,tipo}=d,c=L/2,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.023 '+tipo;g.scale.setScalar(num(o.escala,1,.01,100,'escala'));
 const C={verde:0x648d7c,aco:0xb8c9cf,bronze:0xc7a46c,borracha:0x354951,ambar:0xeab35b,azul:0x48b8d8};
 function part(id,expl=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={expl,cover};return p;}
 function mesh(p,geo,col,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:C[col],metalness:col==='borracha'?0:.45,roughness:.47});const m=new T.Mesh(geo,mat);m.position.fromArray(pos);m.castShadow=true;m.receiveShadow=true;p.add(m);m.userData.baseColor=mat.color.clone();geos.add(geo);mats.add(mat);return m;}
 function lathe(p,profile,col,pos,axis='x'){const m=mesh(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),64),col,pos);if(axis==='x')m.rotation.z=-Math.PI/2;return m;}
 function ring(p,a,b,len,col,pos,axis='x'){return lathe(p,[[a,-len/2],[b,-len/2],[b,len/2],[a,len/2],[a,-len/2]],col,pos,axis);}
 function cyl(p,rad,len,col,pos,axis='x'){const m=mesh(p,new T.CylinderGeometry(rad,rad,len,48),col,pos);if(axis==='x')m.rotation.z=-Math.PI/2;return m;}
 function box(p,x,y,z,col,pos){return mesh(p,new T.BoxGeometry(x,y,z),col,pos);}
 for(const sign of [-1,1]){const end=sign<0?0:L, id=sign<0?'entrada':'saida',p=part(id,[sign*r,0,0]);ring(p,r,r+e,1.9*r,'verde',[end-sign*.95*r,0,0]);ring(p,r,1.43*r,.26*r,'aco',[end-sign*.13*r,0,0]);for(let i=0;i<6;i++){const a=i*TAU/6;cyl(p,.075*r,.09*r,'bronze',[end-sign*.29*r,1.22*r*Math.cos(a),1.22*r*Math.sin(a)]);}}
 const corpo=part('corpo',[0,-r,0],true);
 if(tipo==='gaveta'){ // chamber walls outside the open bore; top open for moving gate
  for(const s of [-1,1])box(corpo,4.2*r,3.2*r,e,'verde',[c,.35*r,s*(r+e/2)]);
  box(corpo,4.2*r,e,2*(r+e),'verde',[c,-1.25*r,0]);
  for(const s of [-1,1]){const p=part(s<0?'sedeEntrada':'sedeSaida',[s*.55*r,0,0]);ring(p,r,1.22*r,.21*r,'bronze',[c+s*.3*r,0,0]);}
  const obt=part('gaveta',[0,1.2*r,0]);box(obt,.28*r,2.2*r,2.18*r,'aco',[c,.1*r,0]);
  const haste=part('haste',[0,1.9*r,0]);cyl(haste,.12*r,2.4*r,'aco',[c,2.12*r,0],'y');
  const tampa=part('castelo',[0,2.2*r,0],true);ring(tampa,.16*r,.4*r,.65*r,'verde',[c,3.5*r,0],'y');for(const s of [-1,1])box(tampa,.22*r,3*r,.22*r,'verde',[c+s*1.65*r,2.7*r,0]);
  const v=part('volante',[0,2.8*r,0]);ring(v,.65*r,.83*r,.16*r,'bronze',[0,0,0],'y');ring(v,.13*r,.24*r,.17*r,'bronze',[0,0,0],'y');for(let i=0;i<3;i++){const a=i*TAU/3,m=box(v,.48*r,.11*r,.12*r,'bronze',[.45*r*Math.cos(a),0,-.45*r*Math.sin(a)]);m.rotation.y=a;}v.userData.origin=[c,4*r,0];
 }else if(tipo==='esfera'){
  const R=1.45*r;lathe(corpo,[[r,-2.1*r],[r+e,-2.1*r],[1.65*r,-1.25*r],[1.65*r,1.25*r],[r+e,2.1*r],[r,2.1*r],[r,1.25*r],[1.51*r,.9*r],[1.51*r,-.9*r],[r,-1.25*r],[r,-2.1*r]],'verde',[c,0,0]);
  const obt=part('esfera',[0,1.5*r,0]);const h=Math.sqrt(R*R-r*r),prof=[];for(let i=0;i<=64;i++){const y=-h+2*h*i/64;prof.push([Math.sqrt(R*R-y*y),y]);}prof.push([r,-h]);lathe(obt,prof,'aco',[0,0,0]);obt.userData.origin=[c,0,0];
  for(const s of [-1,1]){const p=part(s<0?'sedeEntrada':'sedeSaida',[s*.7*r,0,0]);ring(p,r,1.38*r,.13*r,'borracha',[c+s*(h+.065*r),0,0]);}
  const stem=part('haste',[0,1.8*r,0]);cyl(stem,.16*r,1.1*r,'aco',[0,1.65*r,0],'y');stem.userData.origin=[c,0,0];const man=part('alavanca',[0,2.3*r,0]);box(man,2.7*r,.19*r,.32*r,'bronze',[1.18*r,2.26*r,0]);man.userData.origin=[c,0,0];
 }else{
  ring(corpo,1.35*r,1.35*r+e,4.2*r,'verde',[c,0,0]);const sede=part('sede',[ -r,0,0]);ring(sede,r,1.35*r,.20*r,'bronze',[c-1.1*r,0,0]);const p=part('obturador',[0,1.3*r,0]);cyl(p,1.065*r,.21*r,'aco',[c-.895*r,0,0]);cyl(p,.15*r,1.4*r,'aco',[c-.15*r,0,0]);const guia=part('guia',[r,0,0]);ring(guia,.18*r,.46*r,.24*r,'bronze',[c+1.25*r,0,0]);for(let i=0;i<3;i++){const a=i*TAU/3,m=box(guia,.18*r,.92*r,.12*r,'aco',[c+1.25*r,.89*r*Math.cos(a),.89*r*Math.sin(a)]);m.rotation.x=a;}
  const mola=part('mola',[0,1.8*r,0]); // tube geometry updated in place using fixed topology
  const N=160,M=8,arr=new Float32Array((N+1)*M*3),idx=[];for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;idx.push(a,a+M,b,b,a+M,b+M);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(arr,3));geo.setIndex(idx);const sm=mesh(mola,geo,'bronze');sm.frustumCulled=false;
  mola.userData.update=(lift)=>{const x0=c-.77*r+lift,x1=c+1.10*r;for(let i=0;i<=N;i++){const u=i/N,a=u*TAU*5;for(let j=0;j<M;j++){const b=j*TAU/M,k=(i*M+j)*3,rr=.62*r+.047*r*Math.cos(b);arr[k]=x0+(x1-x0)*u+.047*r*Math.sin(b);arr[k+1]=rr*Math.cos(a);arr[k+2]=rr*Math.sin(a);}}geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();};
 }
 const marks=part('marcadores');for(const x of [0,L]){cyl(marks,.035*r,.55*r,'ambar',[x-.12*r,1.9*r,0]);const tip=mesh(marks,new T.ConeGeometry(.12*r,.25*r,16),'ambar',[x+.28*r,1.9*r,0]);tip.rotation.z=-Math.PI/2;}
 const pontos={entrada:[0,0,0],saida:[L,0,0],centro:[c,0,0],camera:[c,4*r,7*r],atuador:[c,3*r,0]};let last,disposed=false;
 function ponto(id){if(!pontos[id])throw RangeError('ponto inválido');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
 function porta(id){const p=d.portas[id];if(!p)throw RangeError('porta inválida');g.updateWorldMatrix(true,false);const s=g.getWorldScale(new T.Vector3());if(Math.max(s.x,s.y,s.z)-Math.min(s.x,s.y,s.z)>1e-6||s.x<=0)throw Error('escala uniforme positiva requerida');return {...p,pos:ponto(id).toArray(),normal:new T.Vector3(...p.normal).transformDirection(g.matrixWorld).toArray(),diametro:p.diametro*s.x,externo:p.externo*s.x};}
 function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,{...o,...f},d);const v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista inválida');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),iso=sel(f.isolar),hi=sel(f.destaque);for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.fromArray(p.userData.origin??[0,0,0]);p.position.add(new T.Vector3(...m.expl).multiplyScalar(ex));p.rotation.set(0,0,0);if(tipo==='esfera'&&['esfera','haste','alavanca'].includes(id))p.rotation.y=last.angulo;if(tipo==='gaveta'){if(id==='gaveta'||id==='haste')p.position.y+=last.levantamento;if(id==='volante')p.rotation.y=last.abertura*TAU*3;}if(id==='obturador')p.position.x+=last.levantamento;if(id==='mola')p.userData.update(last.levantamento);const off=f.offsets?.[id];if(off!==undefined){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset inválido');p.position.add(new T.Vector3(...off));}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&m.cover)&&(id!=='marcadores'||f.marcadores||iso.has(id));p.traverse(x=>{if(!x.isMesh||!x.userData.baseColor)return;const mat=x.material;mat.color.copy(x.userData.baseColor);if(hi.has(id))mat.color.lerp(new T.Color(C.ambar),.55);mat.opacity=v==='transparente'&&m.cover?.22:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}return last;}
 function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const a of geos)a.dispose();for(const a of mats)a.dispose();g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,porta,atualizar,estado:()=>last,descartar};}
Object.assign(api,{criar,criarEsfera:o=>criar({...o,tipo:'esfera'}),criarGaveta:o=>criar({...o,tipo:'gaveta'}),criarRetencao:o=>criar({...o,tipo:'retencao'}),criarAlivio:o=>criar({...o,tipo:'alivio'})});K.MPM02ValvulasV1=api;
})(typeof window==='undefined'?null:window);

;
;(function(){if(typeof K["MPM02ValvulasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02ValvulasV1",false);

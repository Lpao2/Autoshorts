;(function(){if(Object.hasOwn(K,"MPM02FiosV1")||Object.hasOwn(window,"MPM02FiosV1"))throw Error("Expanded namespace occupied: "+"MPM02FiosV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,m)=>((x%m)+m)%m;
const types=['rigido','flexivel','bipolar','olhal','borne'];
function num(x,d,a,b,k){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function modelo(o={}){const tipo=o.tipo??'flexivel';if(!types.includes(tipo))throw RangeError('tipo');const L=num(o.comprimento,.20,.04,3,'comprimento'),A=num(o.secao,2.5e-6,.25e-6,25e-6,'secao'),material=o.material??'cobre';if(!['cobre','aluminio'].includes(material))throw RangeError('material');const n=tipo==='flexivel'?7:1,r=Math.sqrt(A/PI),rr=r/Math.sqrt(n),env=n===7?3*rr:r,parede=num(o.parede,.0012,.0003,.006,'parede'),strip=num(o.decape,Math.min(.014,L*.20),.002,L*.23,'decape');return {tipo,L,A,n,r,rr,env,parede,strip,ro:env+parede,material,curva:num(o.curva,tipo==='flexivel'?1.1:0,-2.5,2.5,'curva'),escala:num(o.escala,15,.1,100,'escala'),resContato:num(o.resContato,.004,0,10,'resContato'),cor:num(o.cor,0x547f70,0,0xffffff,'cor')};}
// Arc parameter s is physical arc length measured from the middle; transverse basis stays orthonormal.
function eixo(d,s,dy=0,dz=0){const a=d.curva*s/d.L,k=d.curva/d.L;return [Math.abs(k)<1e-9?s:Math.sin(a)/k-dy*Math.sin(a),Math.abs(k)<1e-9?dy:(1-Math.cos(a))/k+dy*Math.cos(a),dz];}
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e9,'tempo');const estado=f.estado??'normal';if(!['normal','aberto','mauContato','curto','desmontado','travado'].includes(estado))throw RangeError('estado');let ins=num(f.insercao,1,0,1,'insercao');if(estado==='desmontado')ins=0;if(estado==='travado')ins=num(f.insercaoTravada,.5,0,1,'insercaoTravada');const temperatura=num(f.temperatura,20,-40,150,'temperatura'),rho20=d.material==='cobre'?1.724e-8:2.82e-8,alpha=d.material==='cobre'?.00393:.00403,rho=rho20*(1+alpha*(temperatura-20)),Rfio=rho*d.L/d.A,contatos=d.tipo==='bipolar'?2:['olhal','borne'].includes(d.tipo)?1:0,Rcontato=contatos*d.resContato*(estado==='mauContato'?40:1),R=Rfio+Rcontato;const cerrado=estado!=='aberto'&&estado!=='desmontado'&&(contatos===0||ins>=.95),V=num(f.tensao,12,-1000,1000,'tensao'),Rs=num(f.resFonte,.2,.0001,1e6,'resFonte'),Rl=estado==='curto'?0:num(f.resCarga,6,0,1e9,'resCarga'),I=cerrado?V/(Rs+Rl+R):0;return {estado,tempo:t,insercao:ins,continuidade:cerrado,temperatura,rho,Rfio,Rcontato,resComponente:R,resCircuito:cerrado?Rs+Rl+R:null,corrente:I,tensaoFonte:V,quedaTensao:I*R,potenciaFio:I*I*Rfio,potenciaContato:I*I*Rcontato,potenciaCarga:I*I*Rl,potenciaFonteInterna:I*I*Rs,potenciaFonte:V*I,sentido:Math.sign(I),velMarcador:num(f.velMarcador,.10,0,10,'velMarcador')};}
function marcador(d,p,i){const s=(mod(i*.61803398875+p.tempo*p.velMarcador*p.sentido/d.L,1)-.5)*d.L;return {pos:eixo(d,s),visible:p.continuidade&&p.corrente!==0};}
function anel(ri,ro,L,N=48){if(!(ri>0&&ro>ri&&L>0&&Number.isInteger(N)&&N>=3))throw RangeError('anel');const positions=[],indices=[];for(let i=0;i<N;i++){const a=TAU*i/N;for(const [r,z] of [[ro,-L/2],[ro,L/2],[ri,L/2],[ri,-L/2]])positions.push(r*Math.cos(a),r*Math.sin(a),z);}for(let i=0;i<N;i++)for(let j=0;j<4;j++){const a=4*i+j,b=4*((i+1)%N)+j,c=4*((i+1)%N)+(j+1)%4,e=4*i+(j+1)%4;indices.push(a,b,e,b,c,e);}return {positions,indices};}
const core={modelo,eixo,pose,marcador,anel};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('Carregue THREE e K primeiro');if(K.MPM02FiosV1)return;
function criar(o={}){const d=modelo(o),{L,ro,rr,env,strip}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.036 '+d.tipo;g.scale.setScalar(d.escala);const C={isolante:d.cor,cobre:d.material==='cobre'?0xc58d54:0xb7c8ce,metal:0xa6b9c1,bronze:0xc4a16b,plastico:0x507c6f,escuro:0x344e4c,realce:0xffbc62,fluxo:0x78d7ed};
function part(id,ex=[0,0,0],cover=false){const a=new T.Group();a.name=id;g.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(a,geo,col,p=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color:C[col],roughness:.63,metalness:['cobre','metal','bronze'].includes(col)?.55:0,transparent:op<1,opacity:op,depthWrite:op===1});const m=new T.Mesh(geo,mat);m.position.set(...p);m.userData.base=mat.color.clone();m.userData.opacity=op;a.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(a,s,p,c)=>mesh(a,new T.BoxGeometry(...s),c,p);function cylinder(a,r,len,p,c,axis='x'){const m=mesh(a,new T.CylinderGeometry(r,r,len,32),c,p);if(axis==='x')m.rotation.z=-PI/2;else if(axis==='z')m.rotation.x=PI/2;return m;}
function ring(a,ri,r,len,p,c,axis='x'){const v=anel(ri,r,len),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v.positions,3));geo.setIndex(v.indices);geo.computeVertexNormals();const m=mesh(a,geo,c,p);if(axis==='x')m.rotation.y=PI/2;else if(axis==='y')m.rotation.x=-PI/2;return m;}
function tube(a,s0,s1,r,c,dy=0,dz=0){class Curva extends T.Curve{getPoint(t,target=new T.Vector3()){return target.set(...eixo(d,s0+(s1-s0)*t,dy,dz));}}return mesh(a,new T.TubeGeometry(new Curva(),64,r,12,false),c);}
const wire=d.tipo==='rigido'||d.tipo==='flexivel';let moving=null,cal=null,pin=null;const marks=part('marcadores'),dots=[],broken=part('falha');
if(wire){const cover=part('isolante',[0,ro*4,0],true); // Hollow insulation: swept annular cross sections with sealed rims, front/back halves.
function sheath(a,start,span){const pos=[],ix=[],N=64,M=24;for(let i=0;i<=N;i++){const s=-L/2+strip+(L-2*strip)*i/N;for(let j=0;j<=M;j++){const phi=start+span*j/M;for(const r of [env*1.02,ro])pos.push(...eixo(d,s,r*Math.cos(phi),r*Math.sin(phi)));}}const id=(i,j,k)=>(i*(M+1)+j)*2+k;function quad(a,b,c,d){ix.push(a,b,c,a,c,d);}for(let i=0;i<N;i++)for(let j=0;j<M;j++){quad(id(i,j,1),id(i,j+1,1),id(i+1,j+1,1),id(i+1,j,1));quad(id(i,j,0),id(i+1,j,0),id(i+1,j+1,0),id(i,j+1,0));}for(let j=0;j<M;j++){quad(id(0,j,0),id(0,j+1,0),id(0,j+1,1),id(0,j,1));quad(id(N,j,0),id(N,j,1),id(N,j+1,1),id(N,j+1,0));}for(let i=0;i<N;i++){quad(id(i,0,0),id(i,0,1),id(i+1,0,1),id(i+1,0,0));quad(id(i,M,0),id(i+1,M,0),id(i+1,M,1),id(i,M,1));}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();const m=mesh(a,geo,'isolante');m.material.side=T.DoubleSide;}
const back=part('isolanteTras',[0,-ro*3,0],false);sheath(cover,0,PI);sheath(back,PI,PI);for(let i=0;i<d.n;i++){const a=part('condutor'+(i+1),[0,(i-3)*rr*2,rr*4]),phi=(i-1)*TAU/6,r=i===0?0:2*rr; tube(a,-L/2,L/2,rr,'cobre',r*Math.cos(phi),r*Math.sin(phi));}const m=mesh(broken,new T.SphereGeometry(ro*.85,12,8),'realce',eixo(d,0));m.userData.failure=true;
}else{const u=Math.max(ro,.0035),b=part('corpo',[0,5*u,0],true),contact=part('contatos',[0,0,-3*u]),base=part('base',[0,-4*u,0]),moving=part('encaixe',[6*u,0,0]);cal=moving;const gap=6*u; if(d.tipo==='bipolar'){for(const z of [-2*u,2*u]){ring(b,u*1.12,u*1.8,7*u,[0,0,z],'plastico');ring(contact,u*.61,u,5*u,[0,0,z],'bronze');cylinder(moving,u*.55,5*u,[3.1*u,0,z],'metal');}box(base,[7*u,3*u,9*u],[0,-2.7*u,0],'plastico');box(moving,[3*u,5*u,9*u],[6.8*u,0,0],'plastico');}
else if(d.tipo==='olhal'){ring(contact,1.15*u,2.7*u,u,[0,0,0],'bronze','y');box(contact,[4*u,u,2.5*u],[-3.8*u,0,0],'bronze');ring(contact,.75*u,1.2*u,4*u,[-6*u,0,0],'bronze');cylinder(base,u,3*u,[0,-1.9*u,0],'metal','y');cylinder(moving,2*u,u,[0,1.1*u,0],'metal','y');cylinder(moving,.8*u,2*u,[0,0,0],'metal','y');}
else{box(b,[10*u,6*u,2*u],[0,0,-2.7*u],'plastico');box(b,[10*u,2*u,6*u],[0,-2*u,0],'plastico');box(base,[10*u,u,7*u],[0,-3.5*u,0],'escuro');ring(contact,1.2*u,2*u,7*u,[0,0,0],'bronze');cylinder(contact,u,5*u,[-4*u,0,0],'cobre');cylinder(moving,.8*u,3*u,[0,2*u,0],'metal','y');cylinder(moving,1.6*u,.8*u,[0,3.8*u,0],'metal','y');box(moving,[2.4*u,.5*u,.25*u],[0,4.25*u,0],'escuro');}pin={u,gap};mesh(broken,new T.SphereGeometry(u,12,8),'realce',[0,0,0]);}
const dotGeo=new T.SphereGeometry(Math.max(rr*.55,.0003),10,8);for(let i=0;i<32;i++)dots.push(mesh(marks,dotGeo,'fluxo'));
const ports=wire?{A:{pos:eixo(d,-L/2),normal:[-Math.cos(-d.curva/2),-Math.sin(-d.curva/2),0]},B:{pos:eixo(d,L/2),normal:[Math.cos(d.curva/2),Math.sin(d.curva/2),0]}}:d.tipo==='bipolar'?Object.fromEntries([0,1].flatMap(i=>[`A${i+1}`,`B${i+1}`].map((id,j)=>[id,{pos:[(j?9:-3.5)*pin.u,0,(i?2:-2)*pin.u],normal:[j?1:-1,0,0]}]))):{A:{pos:[-8*pin.u,0,0],normal:[-1,0,0]},B:{pos:[0,2*pin.u,0],normal:[0,1,0]}};
const pontos={centro:[0,0,0],camera:[0,L*.7,L],...Object.fromEntries(Object.entries(ports).map(([k,v])=>[k,v.pos]))};let last,disposed=false;
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){if(!Object.hasOwn(ports,id))throw RangeError('porta');g.updateWorldMatrix(true,false);const p=ports[id],p0=new T.Vector3(...p.pos);if(d.tipo==='bipolar'&&id.startsWith('B'))p0.add(cal.position);return {tipo:'eletrica',secao:d.A,pos:p0.applyMatrix4(g.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(g.matrixWorld).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,f,d);const view=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(view))throw RangeError('vista');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const [id,a] of Object.entries(pecas)){a.position.set(...meta[id].ex).multiplyScalar(ex);a.rotation.set(0,0,0);if(a===cal){if(d.tipo==='bipolar')a.position.x+=(1-last.insercao)*pin.gap;else a.position.y+=(1-last.insercao)*pin.u*3;}for(const [key,target] of [['offsets',a.position],['rotacoes',a.rotation]]){const v=f[key]?.[id];if(v!==undefined){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);if(key==='offsets')target.add(new T.Vector3(...v));else target.set(...v);}}a.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover)&&!(id==='marcadores'&&(!f.marcadores||ex>0))&&!(id==='falha'&&!['aberto','mauContato','curto'].includes(last.estado));a.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(C.realce),.7);ma.opacity=view==='transparente'&&meta[id].cover?.18:m.userData.opacity;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}dots.forEach((m,i)=>{const p=marcador(d,last,i);if(wire)m.position.set(...p.pos);else {m.position.set((mod(i*.618+t*last.velMarcador*last.sentido*(d.tipo==='bipolar'&&i%2?-1:1)/(12*pin.u),1)-.5)*9*pin.u,0,d.tipo==='bipolar'?(i%2?2:-2)*pin.u:0);}m.visible=p.visible;});return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02FiosV1={...core,criar,criarRigido:o=>criar({...o,tipo:'rigido'}),criarFlexivel:o=>criar({...o,tipo:'flexivel'}),criarBipolar:o=>criar({...o,tipo:'bipolar'}),criarOlhal:o=>criar({...o,tipo:'olhal'}),criarBorne:o=>criar({...o,tipo:'borne'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02FiosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02FiosV1",false);

;(function(){if(Object.hasOwn(K,"MPM02IndutoresV1")||Object.hasOwn(window,"MPM02IndutoresV1"))throw Error("Expanded namespace occupied: "+"MPM02IndutoresV1");})();
(function(root){'use strict';
const PI=Math.PI, TAU=2*PI, mod=(x,m)=>((x%m)+m)%m;
const tipos=['ar','ferrite','toroidal','ajustavel'];
function num(v,d,min,max,k){v=v??d;if(!Number.isFinite(v)||v<min||v>max)throw RangeError(k);return v;}
function modelo(o={}){const tipo=o.tipo??'ferrite';if(!tipos.includes(tipo))throw RangeError('tipo');const [L0,R0,N0,D,H,nv]=({ar:[100e-6,.45,45,.014,.023,16],ferrite:[10e-3,2,160,.015,.025,20],toroidal:[1e-3,.6,75,.025,.012,18],ajustavel:[2e-3,1.2,100,.015,.025,18]})[tipo];const L=num(o.indutancia,L0,1e-9,100,'indutancia');return {tipo,L,Lmin:num(o.indutanciaMin,L*.15,1e-10,L,'indutanciaMin'),R:num(o.resBobina,R0,1e-5,1e7,'resBobina'),N:num(o.espiras,N0,1,1e6,'espiras'),Nvisual:nv,D,H,In:num(o.correnteNominal,.5,1e-6,1e6,'correnteNominal'),escala:num(o.escala,48,.01,10000,'escala')};}
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e12,'tempo');const estado=f.estado??'normal',modo=f.modo??'energizar';if(!['normal','aberto','curto','espirasCurto','desmontado'].includes(estado)||!['energizar','descarga'].includes(modo))throw RangeError('estado/modo');const ajuste=num(f.ajuste,.7,0,1,'ajuste'),base=d.tipo==='ajustavel'?d.Lmin+(d.L-d.Lmin)*ajuste:d.L,L=base*(estado==='espirasCurto'?.35:1),Rw=d.R*(estado==='espirasCurto'?.65:1),Rs=num(f.resFonte,10,1e-6,1e12,'resFonte'),V=modo==='descarga'?0:num(f.tensao,5,-1e4,1e4,'tensao'),I0=num(f.correnteInicial,modo==='descarga'?.25:0,-1e6,1e6,'correnteInicial'),R=Rs+Rw,tau=L/R,inf=V/R,open=['aberto','desmontado'].includes(estado),short=estado==='curto',i=open||short?0:I0+(inf-I0)*(-Math.expm1(-t/tau)),di=open||short?0:(V-R*i)/L,vl=L*di,io=open?0:short?V/Rs:i,vt=open?V:short?0:vl+Rw*i;return {tempo:t,estado,modo,ajuste,indutancia:L,resBobina:Rw,tau,corrente:i,correnteFonte:io,derivadaCorrente:di,tensaoIndutiva:vl,tensaoTerminal:vt,energia:.5*L*i*i,fluxoConcatenado:L*i,fluxoMedio:L*i/d.N,potenciaFonte:V*io,potenciaResFonte:Rs*io*io,potenciaBobina:Rw*i*i,potenciaCampo:vl*i,sobrecorrente:Math.abs(i)>d.In,sentido:Math.sign(i),campoRelativo:Math.min(1,Math.abs(i)/d.In)};}
function equivalente(ls,modo='serie'){if(!Array.isArray(ls)||!ls.length||!ls.every(l=>Number.isFinite(l)&&l>0)||!['serie','paralelo'].includes(modo))throw RangeError('associação');return modo==='serie'?ls.reduce((a,b)=>a+b,0):1/ls.reduce((a,b)=>a+1/b,0);}
function impedancia(L,R,f){L=num(L,0,0,100,'L');R=num(R,0,0,1e12,'R');f=num(f,0,0,1e12,'f');const X=TAU*f*L;return {real:R,imaginaria:X,modulo:Math.hypot(R,X),fase:Math.atan2(X,R)};}
// Enrolamento contínuo; Nvisual é deliberadamente diferente do N elétrico.
function fioPontos(d){const {D,H,Nvisual:n,tipo}=d,pts=[];const count=n*40;for(let j=0;j<=count;j++){const u=j/count,a=TAU*n*u;if(tipo==='toroidal'){const p=.18+(TAU-.36)*u,rad=D*.34+D*.145*Math.cos(a);pts.push([rad*Math.cos(p),D*.145*Math.sin(a),rad*Math.sin(p)]);}else{pts.push([H*(u-.5)*.78,D*.34*Math.cos(a),D*.34*Math.sin(a)]);}}return pts;}
function campoPonto(d,k,u){const a=TAU*mod(u,1),D=d.D,H=d.H;if(d.tipo==='toroidal'){const r=D*(.30+.04*k);return [r*Math.cos(a),0,r*Math.sin(a)];}const phi=k*PI/3,rr=D*.68;return [H*.67*Math.cos(a),rr*Math.sin(a)*Math.cos(phi),rr*Math.sin(a)*Math.sin(phi)];}
const core={modelo,pose,equivalente,impedancia,fioPontos,campoPonto};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02IndutoresV1)return;
const colors={cobre:0xc98e59,metal:0xb9ced5,ferrite:0x475551,verde:0x739c88,isolante:0xd8c8a0,fluxo:0x7acde2,alerta:0xd47757,realce:0xf2bb6e};
function criar(o={}){const d=modelo(o),{D,H,tipo}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.040 '+tipo;g.scale.setScalar(d.escala);
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:colors[c],roughness:.55,metalness:['metal','cobre'].includes(c)?.65:.05,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,a,pos,c)=>mesh(p,new T.BoxGeometry(...a),c,pos);function cx(p,r,h,pos,c){const m=mesh(p,new T.CylinderGeometry(r,r,h,48),c,pos);m.rotation.z=-PI/2;return m;}
function shell(p,r,h,th,start,arc,c){const profile=[[r,-h/2],[r,h/2],[r-th,h/2],[r-th,-h/2],[r,-h/2]];const m=mesh(p,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),48,start,arc),c);m.rotation.z=-PI/2;return m;}
function tube(p,pts,r,c){const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));return mesh(p,new T.TubeGeometry(curve,Math.max(16,pts.length-1),r,8,false),c);}
const bob=part('bobina',[0,0,D*.9]),nuc=part('nucleo',[-H*.8,0,0]),sup=part('suporte',[0,-D*.6,0]),front=part('carcacaFrente',[0,0,D*1.5],true),back=part('carcacaTras',[0,0,-D*1.2],true),ta=part('terminalA',[-D*.6,-D*.5,0]),tb=part('terminalB',[D*.6,-D*.5,0]),field=part('campo'),dots=part('marcadores'),fault=part('falha');
const path=fioPontos(d),wire=D*(tipo==='toroidal'?.013:.018);tube(bob,path,wire,'cobre');let ends;
if(tipo==='toroidal'){const tor=mesh(nuc,new T.TorusGeometry(D*.34,D*.115,24,96),'ferrite');tor.rotation.x=PI/2;box(sup,[D*1.02,D*.09,D*1.02],[0,-D*.20,0],'isolante');ends=[[D*.48,-D*.35,D*.21],[D*.48,-D*.35,-D*.21]];}
else{if(tipo!=='ar')cx(nuc,D*.25,tipo==='ajustavel'?H*.8:H*.94,[0,0,0],'ferrite');else shell(nuc,D*.26,H*.81,D*.025,0,TAU,'isolante');for(const s of [-1,1]){const m=shell(s<0?sup:sup,D*.43,H*.05,D*.15,0,TAU,'isolante');m.position.x=s*H*.43;}shell(front,D*.48,H,D*.035,-PI/2,PI,'verde');shell(back,D*.48,H,D*.035,PI/2,PI,'verde');ends=[[-H*.45,-D*.65,0],[H*.45,-D*.65,0]];}
for(const [p,start,end] of [[ta,path[0],ends[0]],[tb,path.at(-1),ends[1]]]){tube(p,[start,[start[0],-D*.13,start[2]],[end[0],-D*.22,end[2]],end],wire*1.1,'metal');}
for(let k=0;k<(tipo==='toroidal'?3:6);k++){const pts=Array.from({length:97},(_,i)=>campoPonto(d,k,i/96));const line=tube(field,pts,D*.005,'fluxo');line.material.transparent=true;line.material.opacity=.48;line.material.depthWrite=false;}
const markers=Array.from({length:18},()=>mesh(dots,new T.SphereGeometry(D*.025,10,8),'fluxo'));const warn=mesh(fault,new T.SphereGeometry(D*.10,16,12),'alerta',[0,D*.64,0]);
const portas={A:{pos:ends[0],normal:[0,-1,0]},B:{pos:ends[1],normal:[0,-1,0]}},pontos={centro:[0,0,0],A:ends[0],B:ends[1],camera:[D*2,H*1.6,D*3]};let last,disposed=false;
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}function porta(id){if(!Object.hasOwn(portas,id))throw RangeError('porta');const p=portas[id],obj=id==='A'?ta:tb;g.updateWorldMatrix(true,true);return {tipo:'eletrica',polaridade:null,pos:new T.Vector3(...p.pos).applyMatrix4(obj.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(obj.matrixWorld).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar),showField=!!f.campo&&st.campoRelativo>0&&ex===0;for(const [id,obj] of Object.entries(pecas)){obj.position.set(...meta[id].ex).multiplyScalar(ex);obj.rotation.set(0,0,0);if(id==='nucleo'&&tipo==='ajustavel')obj.position.x-=H*.75*(1-st.ajuste);for(const [key,target] of [['offsets',obj.position],['rotacoes',obj.rotation]]){const val=f[key]?.[id];if(val!==undefined){if(!Array.isArray(val)||val.length!==3||!val.every(Number.isFinite))throw RangeError(key);target.set(target.x+val[0],target.y+val[1],target.z+val[2]);}}obj.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='carcacaFrente')&&!(id==='campo'&&!showField)&&!(id==='marcadores'&&(!showField||!f.marcadores))&&!(id==='falha'&&!st.sobrecorrente&&st.estado==='normal');obj.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(colors.realce),.65);ma.opacity=id==='campo'?.18+.4*st.campoRelativo:v==='transparente'&&meta[id].cover?.18:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}const speed=num(f.velocidadeMarcadores,1,0,100,'velocidadeMarcadores');markers.forEach((m,i)=>{const k=i%(tipo==='toroidal'?3:6),u=i/18+t*speed*st.sentido*.35;m.position.set(...campoPonto(d,k,u));m.scale.setScalar(.55+.65*st.campoRelativo);});warn.scale.setScalar(1+.12*Math.sin(t*5));last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02IndutoresV1={...core,versao:'1.0.0',criar,criarAr:o=>criar({...o,tipo:'ar'}),criarFerrite:o=>criar({...o,tipo:'ferrite'}),criarToroidal:o=>criar({...o,tipo:'toroidal'}),criarAjustavel:o=>criar({...o,tipo:'ajustavel'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02IndutoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02IndutoresV1",false);

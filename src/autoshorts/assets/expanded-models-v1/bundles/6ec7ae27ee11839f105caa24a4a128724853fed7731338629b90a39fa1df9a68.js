;(function(){if(Object.hasOwn(K,"MPM02CatracasV1")||Object.hasOwn(window,"MPM02CatracasV1"))throw Error("Expanded namespace occupied: "+"MPM02CatracasV1");})();
/* M02.013 | Catraca e linguetas, cinemática prescrita, SI. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,RAD=PI/180,mod=(x,n)=>((x%n)+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>x*x*(3-2*x);
function num(x,d,a,b,k){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function enumv(x,d,a,k){x=x??d;if(!a.includes(x))throw RangeError(k);return x;}
function dimensoes(o={}){let z=num(o.dentes,18,12,40,'dentes');if(!Number.isInteger(z)||z%2)throw RangeError('dentes deve ser inteiro par');let R=num(o.raio,.06,.025,.2,'raio'),p=TAU/z,depth=R*Math.min(.17,.52*p),r=R-depth;
return Object.freeze({dentes:z,R,r,passo:p,passoGraus:p/RAD,espessura:num(o.espessura,R*.24,R*.13,R*.40,'espessura'),ciclosMin:num(o.ciclosMin,18,0,120,'ciclosMin'),escala:num(o.escala,1,.01,100,'escala'),pivo:[R*.86,r+R*.47],raioEixo:R*.16,folga:R*.005});}
function perfil(d){let a=[];for(let j=0;j<d.dentes;j++){const t=PI/2+j*d.passo;for(const [r,theta] of [[d.r,t],[d.R,t]])a.push([r*Math.cos(theta),r*Math.sin(theta)]);}return a;}
// Chord from outer vertex to next root, exact polar intersection.
function raioContorno(d,theta){let a=mod(theta-PI/2,d.passo);if(a<1e-11||d.passo-a<1e-11)return d.r;return d.R*d.r*Math.sin(d.passo)/(d.r*Math.sin(d.passo-a)+d.R*Math.sin(a));}
function rot(p,a){return [p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];}
function ponta(d,lift){const p=d.pivo,v=rot([-p[0],d.r-p[1]],-lift);return [p[0]+v[0],p[1]+v[1]];}
function margem(d,theta,point){return Math.hypot(...point)-raioContorno(d,Math.atan2(point[1],point[0])-theta);}
function contato(d,theta){theta=mod(theta,d.passo);if(theta<1e-10||d.passo-theta<1e-10)return {elevacao:0,ponta:ponta(d,0)};let lo=0,hi=.72;if(margem(d,theta,ponta(d,lo))>=0)return {elevacao:0,ponta:ponta(d,0)}; // find first exit, including tooth drop
for(let i=1;i<=96;i++){const u=.72*i/96;if(margem(d,theta,ponta(d,u))>=0){hi=u;lo=.72*(i-1)/96;break;}}
for(let i=0;i<45;i++){const mid=(lo+hi)/2;if(margem(d,theta,ponta(d,mid))>=0)hi=mid;else lo=mid;}
return {elevacao:hi,ponta:ponta(d,hi)};}
function cinematica(t,d,f={}){t=num(t,0,-1e7,1e7,'tempo');const modo=enumv(f.modo,'alavanca',['alavanca','rodaLivre'],'modo'),estado=enumv(f.estado,'normal',['normal','travado','liberado'],'estado'),dir=enumv(f.direcao,1,[1,-1],'direcao'),vel=num(f.ciclosMin,d.ciclosMin,0,120,'ciclosMin'),c=f.ciclo==null?t*vel/60:num(f.ciclo,0,-1e7,1e7,'ciclo');let n=Math.floor(c),u=c-n,theta=0,lever=0,etapa='',bloqueio=false;
if(estado==='travado'){theta=num(f.indiceTravado,0,-1e6,1e6,'indiceTravado');if(!Number.isInteger(theta))throw RangeError('indiceTravado inteiro');theta*=d.passo;etapa='travado';bloqueio=true;}
else if(estado==='liberado'){theta=dir*c*d.passo;etapa='liberado';}
else if(dir===-1){theta=num(f.indiceTravado,0,-1e6,1e6,'indiceTravado');if(!Number.isInteger(theta))throw RangeError('indiceTravado inteiro');theta*=d.passo;etapa='bloqueio inverso';bloqueio=true;}
else if(modo==='rodaLivre'){theta=c*d.passo;etapa='roda livre';}
else if(u<.5){lever=d.passo*smooth(2*u);theta=n*d.passo+lever;etapa='avanço';}
else{lever=d.passo*(1-smooth(2*u-1));theta=(n+1)*d.passo;etapa='retorno';}
const holding=estado==='liberado'?{elevacao:.55,ponta:ponta(d,.55)}:contato(d,theta),drive=(estado==='liberado'||modo==='rodaLivre')?{elevacao:.55,ponta:ponta(d,.55)}:contato(d,theta-lever);
return {theta,angulo:theta/RAD,alavanca:lever,anguloAlavanca:lever/RAD,ciclo:c,etapa,bloqueio,modo,estado,retencao:holding,acionamento:drive,torqueSimulado:false};}
function perfilLingueta(d){const R=d.R,p=d.pivo,tip=[-p[0],d.r-p[1]];return [tip,[tip[0]+.02*R,tip[1]+.23*R],[-.30*R,.17*R],[-.11*R,.15*R],[.12*R,.14*R],[.17*R,0],[.10*R,-.15*R],[-.12*R,-.15*R],[tip[0]+.10*R,tip[1]+.20*R]];}
const IDS=['roda','eixo','linguetaRetencao','linguetaAcionamento','alavanca','suporte','tampa','marcadores'];
function criar(o={},only=null){const T=root.THREE;if(!T)throw Error('THREE ausente');const d=dimensoes(o),R=d.R,r=d.r,h=d.espessura,p=d.pivo,g=new T.Group();g.name='M02.013 '+(only||'catraca');g.scale.setScalar(d.escala);const pecas={},mats={},geos=new Set(),owned=new Set(),C={aco:0xb4c4c8,verde:0x648e7c,escuro:0x344c50,bronze:0xb98a50,ambar:0xe5b35e,borracha:0x35413e,...o.cores};const selection=only==='roda'?['roda','eixo']:only==='lingueta'?['linguetaRetencao']:IDS;
for(const id of selection){const q=new T.Group();q.name=id;g.add(q);pecas[id]=q;mats[id]=[];}
function mat(id,color,metal=.45){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:.42,emissive:0});mats[id].push(m);owned.add(m);return m;}
function mesh(id,geo,m,x=0,y=0,z=0,parent=pecas[id]){geos.add(geo);const q=new T.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;parent.add(q);return q;}
function shape(pts){const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;}
function hole(s,x,y,a){const q=new T.Path();q.absarc(x,y,a,0,TAU,true);s.holes.push(q);}
function ext(id,s,w,m,x=0,y=0,z=0,bevel=0,parent=pecas[id]){const geo=new T.ExtrudeGeometry(s,{depth:w-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:24});geo.translate(0,0,-(w-2*bevel)/2);return mesh(id,geo,m,x,y,z,parent);}
function ring(id,outer,inner,w,m,x=0,y=0,z=0,parent=pecas[id]){const s=new T.Shape();s.absarc(0,0,outer,0,TAU,false);hole(s,0,0,inner);return ext(id,s,w,m,x,y,z,0,parent);}
function cyl(id,a,w,m,x=0,y=0,z=0,seg=40,parent=pecas[id]){const q=mesh(id,new T.CylinderGeometry(a,a,w,seg),m,x,y,z,parent);q.rotation.x=PI/2;return q;}
function box(id,a,b,c,m,x,y,z){return mesh(id,new T.BoxGeometry(a,b,c),m,x,y,z);}
if(pecas.roda){const m=mat('roda',C.aco,.62),hub=mat('roda',C.verde);const s=shape(perfil(d));hole(s,0,0,d.raioEixo*1.02);for(let i=0;i<6;i++){const a=i*TAU/6;hole(s,R*.47*Math.cos(a),R*.47*Math.sin(a),R*.105);}ext('roda',s,h,m);for(const z of [-1,1])ring('roda',R*.29,d.raioEixo*1.02,h*.29,hub,0,0,z*h*.64);cyl('roda',R*.035,h*.06,mat('roda',C.ambar,.2),0,R*.68,h*.53);}
if(pecas.eixo){const m=mat('eixo',C.aco,.67);cyl('eixo',d.raioEixo,h*3.5,m);for(const z of [-1,1])cyl('eixo',d.raioEixo*1.24,h*.13,m,0,0,z*h*1.5);}
// Pawl profile relative to hinge, narrow nose at the contact point; body runs outward.
const tip=[-p[0],r-p[1]],pawlPoints=perfilLingueta(d);
function pawl(id){const m=mat(id,id==='linguetaRetencao'?C.bronze:C.verde,.50),steel=mat(id,C.aco,.65);const s=shape(pawlPoints);hole(s,0,0,R*.065);ext(id,s,h*.86,m);ring(id,R*.145,R*.065,h*.14,steel,0,0,h*.49);}
if(pecas.linguetaRetencao)pawl('linguetaRetencao');if(pecas.linguetaAcionamento)pawl('linguetaAcionamento');
if(pecas.alavanca){const m=mat('alavanca',C.verde),dark=mat('alavanca',C.borracha,.05),steel=mat('alavanca',C.aco,.62);const [x,y]=[-p[0],-p[1]],l=Math.hypot(x,y),a=Math.atan2(y,x),local=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];const s=shape([[-.24*R,-.24*R],[l+.19*R,-.24*R],[l+.19*R,.24*R],[-.24*R,.24*R]].map(v=>local(...v)));hole(s,0,0,d.raioEixo*1.05);hole(s,x,y,R*.066);ext('alavanca',s,h*.35,m,0,0,h*1.10);ring('alavanca',R*.25,d.raioEixo*1.05,h*.32,steel,0,0,h*1.34);cyl('alavanca',R*.062,h*2.1,steel,x,y,h*.3);const grip=box('alavanca',R*.72,R*.23,h*.72,dark,...local(l+R*.40,0),h*1.1);grip.rotation.z=a;}
if(pecas.suporte){const m=mat('suporte',C.verde),dark=mat('suporte',C.escuro),steel=mat('suporte',C.aco,.65);const y=-2.15*R;box('suporte',3.7*R,.20*R,1.7*R,m,0,y,-h*.8);box('suporte',.39*R,2.02*R,.32*R,dark,0,-1.065*R,-h*1.9);ring('suporte',.35*R,d.raioEixo*1.03,h*.55,m,0,0,-h*1.6);box('suporte',.25*R,3.40*R,.24*R,m,p[0]+.25*R,-.38*R,-h*1.9);box('suporte',.48*R,.24*R,.26*R,m,p[0]+.12*R,p[1],-h*1.9);cyl('suporte',.064*R,h*2.2,steel,p[0],p[1],-h*.75);for(const x of [-1.55*R,1.55*R])for(const z of [-.55*R,.55*R]){const b=cyl('suporte',R*.085,R*.07,steel,x,y+.135*R,z-h*.8,6);b.rotation.x=0;}}
if(pecas.tampa){const m=mat('tampa',0x99c5bd,.1);const s=new T.Shape();s.absarc(0,0,R*1.14,0,TAU,false);hole(s,0,0,R*.30);ext('tampa',s,h*.13,m,0,0,h*1.68);}
if(pecas.marcadores){const m=new T.LineBasicMaterial({color:C.ambar,depthTest:false});owned.add(m);const gg=new T.BufferGeometry().setFromPoints(Array.from({length:97},(_,i)=>new T.Vector3(r*Math.cos(i*TAU/96),r*Math.sin(i*TAU/96),h*1.9)));geos.add(gg);const l=new T.Line(gg,m);l.renderOrder=8;pecas.marcadores.add(l);}
let last,points={},disposed=false;const arr=v=>v==null?[]:Array.isArray(v)?v:[v];
function atualizar(t,f={}){if(disposed)throw Error('objeto descartado');const s=cinematica(t,d,f),ex=num(f.explodir,0,0,1,'explodir'),vista=enumv(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),iso=arr(f.isolar),hi=arr(f.destaque);for(const id of [...iso,...hi])if(!pecas[id])throw RangeError('peça desconhecida: '+id);const set=(id,x,y,z,a=0)=>{if(pecas[id]){pecas[id].position.set(x,y,z);pecas[id].rotation.set(0,0,a);}};
if(only==='roda'){set('roda',0,0,0,s.theta);set('eixo',0,0,R*ex,s.theta);points={centro:[0,0,0]};}
else if(only==='lingueta'){set('linguetaRetencao',0,0,0,-s.retencao.elevacao);const v=rot(tip,-s.retencao.elevacao);points={pivo:[0,0,0],ponta:[...v,0]};}
else{const a=s.alavanca+PI,dp=rot(p,a),dt=rot(s.acionamento.ponta,a);set('roda',0,0,-R*.18*ex,s.theta);set('eixo',0,0,-R*1.2*ex,s.theta);set('linguetaRetencao',...p,R*.65*ex,-s.retencao.elevacao);set('linguetaAcionamento',...dp,R*.95*ex,a-s.acionamento.elevacao);set('alavanca',0,0,R*1.35*ex,s.alavanca);set('tampa',0,0,R*2.1*ex);points={centro:[0,0,-R*.18*ex],pivoRetencao:[...p,R*.65*ex],pontaRetencao:[...s.retencao.ponta,R*.65*ex],pivoAcionamento:[...dp,R*.95*ex],pontaAcionamento:[...dt,R*.95*ex],apoio:[0,-2.25*R,-h*.8]};}
for(const [id,q] of Object.entries(pecas)){q.visible=(id!=='tampa'||vista==='montado'||vista==='transparente')&&(id!=='marcadores'||(f.marcadores&&ex===0))&&(!(vista==='isolado'&&!iso.length)||!['suporte','tampa'].includes(id))&&(!iso.length||iso.includes(id));for(const m of mats[id]){const tr=id==='tampa';m.transparent=tr;m.opacity=tr?(vista==='transparente'?.13:.34):1;m.depthWrite=!tr;m.emissive.setHex(hi.includes(id)?0xe6ae58:0);m.emissiveIntensity=hi.includes(id)?.35:0;}}
last=s;return s;}
function ponto(id){if(!points[id])throw RangeError('ponto: '+id);g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());owned.forEach(x=>x.dispose());}atualizar(0);return {g,pecas,dimensoes:d,atualizar,ponto,descartar,get estado(){return last;},get pontos(){return Object.fromEntries(Object.entries(points).map(([k,v])=>[k,[...v]]));}};}
const api={dimensoes,perfil,perfilLingueta,raioContorno,ponta,margem,contato,cinematica,criar:o=>criar(o),criarConjunto:o=>criar(o),criarRoda:o=>criar(o,'roda'),criarLingueta:o=>criar(o,'lingueta')};if(typeof module==='object'&&module.exports)module.exports=api;else{if(!root.K||!root.THREE)throw Error('carregue K e THREE primeiro');if('MPM02CatracasV1'in root.K)throw Error('namespace ocupado');root.K.MPM02CatracasV1=api;}
})(typeof window==='undefined'?globalThis:window);

;
;(function(){if(typeof K["MPM02CatracasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CatracasV1",false);

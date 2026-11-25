;(function(){if(Object.hasOwn(K,"MPM02DrenagemV1")||Object.hasOwn(window,"MPM02DrenagemV1"))throw Error("Expanded namespace occupied: "+"MPM02DrenagemV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,m)=>((x%m)+m)%m;
function num(x,d,a,b,k){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
const defaults={canaleta:{n:.015,entrada:.02},bocaLobo:{n:.013,entrada:.008},dreno:{n:.018,entrada:.003}};
function modelo(o={}){const tipo=o.tipo??'canaleta';if(!Object.hasOwn(defaults,tipo))throw RangeError('tipo');const p=defaults[tipo],L=num(o.comprimento,1.0,.4,4,'comprimento'),b=num(o.largura,.16,.06,.40,'largura'),h=num(o.profundidade,.12,.04,.30,'profundidade'),D=num(o.diametro,.10,.04,.25,'diametro');return {tipo,L,b,h,D,escala:num(o.escala,1,.1,20,'escala'),declive:num(o.declive,.01,0,.10,'declive'),rugosidade:num(o.rugosidade,p.n,.008,.15,'rugosidade'),limiteCaptacao:num(o.limiteCaptacao,p.entrada,0,10,'captacao'),areaContribuinte:num(o.areaContribuinte,120,.01,1e6,'area'),coefEscoamento:num(o.coefEscoamento,.85,0,1,'coeficiente'),areaAcumulo:num(o.areaAcumulo,8,.01,1e6,'areaAcumulo'),alturaMaxima:num(o.alturaMaxima,.06,.001,2,'alturaMaxima')};}
function manning(A,P,S,n){if(![A,P,S,n].every(Number.isFinite)||A<0||P<=0||S<0||n<=0)throw RangeError('Manning');return A*(A/P)**(2/3)*Math.sqrt(S)/n;}
function capacidade(d,bloqueio=0){bloqueio=num(bloqueio,0,0,1,'bloqueio');const A=d.tipo==='canaleta'?d.b*d.h:PI*d.D**2/4,P=d.tipo==='canaleta'?d.b+2*d.h:PI*d.D,nom=manning(A,P,d.declive,d.rugosidade);return {area:A,perimetro:P,raioHidraulico:A/P,capacidadeConduto:nom,capacidadeCaptacao:d.limiteCaptacao,capacidade:Math.min(nom,d.limiteCaptacao)*(1-bloqueio)};}
// Constant rain, lumped storage; constant service capacity when water is available.
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e8,'tempo');const estado=f.estado??'normal';if(!['normal','obstruido','desmontado','limpeza'].includes(estado))throw RangeError('estado');const chuva=num(f.chuva,70,0,10000,'chuva'),bloqueio=estado==='obstruido'||estado==='desmontado'?1:estado==='limpeza'?0:num(f.bloqueio,0,0,1,'bloqueio');const c=capacidade(d,bloqueio),vmax=d.areaAcumulo*d.alturaMaxima,v0=num(f.volumeInicial,0,0,vmax,'volumeInicial'),qin=chuva/3600000*d.areaContribuinte*d.coefEscoamento,net=qin-c.capacidade,raw=v0+net*t,V=clamp(raw,0,vmax),overflow=net>0?Math.max(0,raw-vmax):0,drained=Math.max(0,v0+qin*t-V-overflow);const qout=V>0?c.capacidade:Math.min(qin,c.capacidade),qoverflow=V>=vmax?Math.max(0,net):0;return {...c,estado,tempo:t,bloqueio,chuva,vazaoEntrada:qin,vazaoSaida:qout,vazaoExtravasada:qoverflow,volumeInicial:v0,volumeEntrada:qin*t,volumeDrenado:drained,volumeExtravasado:overflow,volumeAcumulado:V,alturaAgua:V/d.areaAcumulo,fracao:V/vmax,velocidade:qout/c.area,capacidadeArmazenamento:vmax};}
// Slotted tube sector, closed end and cut faces, local X axis.
function setor(ri,ro,L,start=0,ang=TAU,N=48){if(!(ri>0&&ro>ri&&L>0&&Number.isFinite(start)&&ang>0&&ang<=TAU&&Number.isInteger(N)&&N>=3))throw RangeError('setor');const full=Math.abs(ang-TAU)<1e-9,positions=[],indices=[],m=full?N:N+1;for(let i=0;i<m;i++){const a=start+i*ang/N;for(const [x,r] of [[-L/2,ri],[-L/2,ro],[L/2,ro],[L/2,ri]])positions.push(x,r*Math.sin(a),r*Math.cos(a));}for(let i=0;i<N;i++){const j=(i+1)%m;for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=j*4+(k+1)%4,e=j*4+k;indices.push(a,c,b,a,e,c);}}if(!full){indices.push(0,1,2,0,2,3);const a=(m-1)*4;indices.push(a,a+2,a+1,a,a+3,a+2);}for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];return {positions,indices};}
function marcador(d,s,i,t){const f=mod(i*.61803398875+t*s.velocidade/d.L,1),x=(f-.5)*d.L;if(d.tipo==='canaleta')return {pos:[x,-d.h*.55,(mod(i*.75487766,1)-.5)*d.b*.78],visible:s.vazaoSaida>0};const a=i*2.3999632,r=d.D*.34*Math.sqrt(mod(i*.6180339+.11,1));return {pos:[x,-d.h-d.D*.65+r*Math.sin(a),r*Math.cos(a)],visible:s.vazaoSaida>0};}
const core={modelo,manning,capacidade,pose,setor,marcador};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('Carregue THREE e K primeiro');if(K.MPM02DrenagemV1)return;
function criar(o={}){const d=modelo(o),{L,b,h,D}=d,g=new T.Group(),frame=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.035 '+d.tipo;g.scale.setScalar(d.escala);g.add(frame);frame.rotation.z=-Math.atan(d.declive);const C={concreto:0xb6b6a8,solo:0x99816a,aco:0x8ca4ad,verde:0x719981,asfalto:0x5b6867,agua:0x59bce2,cascalho:0xa39a87,lama:0x956742,realce:0xffba65};const w=Math.max(b,D)*.95,t=Math.min(.025,b*.14),roof=0,py=-h-D*.65;
function part(id,ex=[0,0,0],cover=false){const a=new T.Group();a.name=id;frame.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(a,geo,col,p=[0,0,0],opacity=1){const mat=new T.MeshStandardMaterial({color:C[col],roughness:.65,metalness:col==='aco'?.30:0,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...p);m.userData.base=mat.color.clone();m.userData.opacity=opacity;a.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(a,s,p,c,op=1)=>mesh(a,new T.BoxGeometry(...s),c,p,op);function seg(a,ri,ro,len,p,c,start=0,ang=TAU){const v=setor(ri,ro,len,start,ang),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v.positions,3));geo.setIndex(v.indices);geo.computeVertexNormals();return mesh(a,geo,c,p);}
const terreno=part('terreno',[0,-h*.6,0]),frente=part('carcacaFrente',[0,0,w*.8],true),tras=part('carcacaTras',[0,0,-w*.8],true),base=part('base',[0,-h*.4,0]),grelha=part('grelha',[0,h*.8,0]),conduto=part('conduto',[0,0,-w*.5]),agua=part('agua'),detritos=part('detritos'),marcas=part('marcadores');
const H=d.tipo==='canaleta'?h+t:h+D*1.25;box(terreno,[L,H,t*2],[0,-H/2,-w-t*2],'solo');box(frente,[L,H,t*2],[0,-H/2,w+t*2],'solo');
for(const side of [-1,1]){const a=side>0?frente:tras;box(a,[L,t,w-b/2],[0,-t/2,side*(w+b/2)/2],'asfalto');}
if(d.tipo==='canaleta'){box(base,[L,t,b+2*t],[0,-h-t/2,0],'concreto');for(const side of [-1,1])box(side>0?frente:tras,[L,h,t],[0,-h/2,side*(b+t)/2],'concreto');}
else {const r=D/2;seg(conduto,r,r+t*.65,L,[0,py,0],'verde',PI/2,PI);seg(frente,r,r+t*.65,L,[0,py,0],'verde',-PI/2,PI);box(base,[L,t,2*w],[0,py-r-t,0],'concreto');
if(d.tipo==='bocaLobo'){const len=L*.30;for(const side of [-1,1])box(side>0?frente:tras,[len,h,t],[-L*.16,-h/2,side*(b+t)/2],'concreto');for(const side of [-1,1])box(tras,[t,h,b],[-L*.16+side*len/2,-h/2,0],'concreto');}
else {const geo=new T.IcosahedronGeometry(t*.55,0);for(let i=0;i<180;i++){const x=L*(mod(i*.61803398875,1)-.5),z=(mod(i*.75487766,1)-.5)*w*1.75,y=py+D*.54+mod(i*.3247179,1)*h*.62;mesh(i%3===0?frente:tras,geo,'cascalho',[x,y,z]);} // perforations represented by recessed dark marks, not through bores
for(let i=0;i<12;i++){for(const side of [-1,1]){const m=mesh(side===1?frente:conduto,new T.CircleGeometry(t*.24,12),'asfalto',[-L*.45+i*L*.0818,py+r*.72,side*(r+t*.65)*.72]);m.rotation.x=side===1?-PI/4:-3*PI/4;}}}}
if(d.tipo!=='dreno'){const len=d.tipo==='canaleta'?L:L*.30,xc=d.tipo==='canaleta'?0:-L*.16;for(const s of [-1,1])box(grelha,[len,t*.4,t*.6],[xc,roof+t*.2,s*(b/2-t*.3)],'aco');for(let i=0;i<=Math.floor(len/(t*2.4));i++){const n=Math.floor(len/(t*2.4));box(grelha,[t*.5,t*.4,b],[xc-len/2+(i+.5)*len/(n+1),roof+t*.2,0],'aco');}}
const pool=box(agua,[L*.92,1,2*w*.88],[0,0,0],'agua',.48);const marksGeo=new T.SphereGeometry(Math.min(b,D)*.036,8,6),dots=Array.from({length:48},()=>mesh(marcas,marksGeo,'agua',[0,0,0],.9));const debrisGeo=new T.IcosahedronGeometry(t*.47,0),debris=Array.from({length:40},(_,i)=>mesh(detritos,debrisGeo,'lama',[L*(mod(i*.618,1)-.5),t*.4,(mod(i*.755,1)-.5)*b*.83]));
const ports=d.tipo==='canaleta'?{}:{saida:{pos:[L/2,py,0],normal:[1,0,0],diametro:D,externo:D+t*1.3}},pontos={centro:[0,-h*.45,0],captacao:[d.tipo==='bocaLobo'?-L*.16:0,0,0],saida:[L/2,d.tipo==='canaleta'?-h*.5:py,0],camera:[L*.9,h*3,L*1.5]};let last,disposed=false;
function ponto(id){if(!pontos[id])throw RangeError('ponto');frame.updateWorldMatrix(true,false);return frame.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){const p=ports[id];if(!p)throw RangeError('porta');frame.updateWorldMatrix(true,false);const sc=frame.getWorldScale(new T.Vector3());if(Math.max(sc.x,sc.y,sc.z)-Math.min(sc.x,sc.y,sc.z)>1e-6)throw Error('escala não uniforme');return {...p,pos:new T.Vector3(...p.pos).applyMatrix4(frame.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(frame.matrixWorld).toArray(),diametro:p.diametro*sc.x,externo:p.externo*sc.x};}
function atualizar(ts,f={}){if(disposed)throw Error('descartado');last=pose(ts,f,d);const view=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(view))throw RangeError('vista');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const [id,a] of Object.entries(pecas)){a.position.set(...meta[id].ex).multiplyScalar(ex);a.rotation.set(0,0,0);for(const [field,target] of [['offsets',a.position],['rotacoes',a.rotation]]){const v=f[field]?.[id];if(v!==undefined){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(field);if(field==='offsets')target.add(new T.Vector3(...v));else target.set(...v);}}a.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&(id==='carcacaFrente'||id==='grelha'))&&!(id==='marcadores'&&(!f.marcadores||ex>0));a.traverse(m=>{if(!m.isMesh)return;const mat=m.material;mat.color.copy(m.userData.base);if(hi.has(id))mat.color.lerp(new T.Color(C.realce),.7);mat.opacity=view==='transparente'&&meta[id].cover?.16:m.userData.opacity;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}const y=last.alturaAgua;pool.visible=y>0;pool.scale.y=Math.max(y,1e-8);pool.position.y=y/2+t*.4;debris.forEach((m,i)=>m.visible=i<Math.round(last.bloqueio*debris.length));dots.forEach((m,i)=>{const p=marcador(d,last,i,ts);m.position.set(...p.pos);m.visible=p.visible;});return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02DrenagemV1={...core,criar,criarCanaleta:o=>criar({...o,tipo:'canaleta'}),criarBocaLobo:o=>criar({...o,tipo:'bocaLobo'}),criarDreno:o=>criar({...o,tipo:'dreno'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02DrenagemV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02DrenagemV1",false);

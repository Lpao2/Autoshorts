;(function(){if(Object.hasOwn(K,"MPM02AtuadoresPneumaticosV1")||Object.hasOwn(window,"MPM02AtuadoresPneumaticosV1"))throw Error("Expanded namespace occupied: "+"MPM02AtuadoresPneumaticosV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(x,d,min,max,id){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw RangeError(id);return x;}
function modelo(o={}){const tipo=o.tipo??'dupla';if(!['simples','dupla','rotativo'].includes(tipo))throw RangeError('tipo');const D=num(o.diametro,.063,.025,.25,'diametro'),R=D/2,r=num(o.diametroHaste,D*.4,D*.15,D*.7,'haste')/2,w=D*.09,rot=tipo==='rotativo',S=rot?num(o.anguloCurso,120,20,160,'anguloCurso')*PI/180:num(o.curso,.12,.02,.7,'curso'),p=D*.16,dead=D*.22,ret=tipo==='simples'?D*.65:dead,L=rot?D*.48:S+p+dead+ret,Y=R+w+D*.4,cap=D*.16,areaA=rot?(R*R-r*r)*L/2:PI*R*R,areaB=rot?areaA:PI*(R*R-r*r),a0=PI/6,half=PI/36,fix=PI/18,Va0=rot?areaA*(a0-half-fix):areaA*dead,Vb0=rot?areaB*(TAU-fix-a0-S-half):areaB*ret,rp=D*.095;
const portas=rot?{A:{pos:[(R+w+D*.25)*Math.cos(.28),Y+(R+w+D*.25)*Math.sin(.28),0],normal:[Math.cos(.28),Math.sin(.28),0]},B:{pos:[(R+w+D*.25)*Math.cos(-.28),Y+(R+w+D*.25)*Math.sin(-.28),0],normal:[Math.cos(-.28),Math.sin(-.28),0]}}:{A:{pos:[dead*.5,Y+R+w+D*.25,0],normal:[0,1,0]},...(tipo==='dupla'?{B:{pos:[L-ret*.5,Y+R+w+D*.25,0],normal:[0,1,0]}}:{})};for(const a of Object.values(portas)){a.diametro=rp*2;a.externo=2*(rp+w*.7);}
return{tipo,D,R,r,w,S,p,dead,ret,L,Y,cap,areaA,areaB,Va0,Vb0,a0,half,fix,rp,portas,pre:num(o.preCarga,35,0,1e5,'preCarga'),k:num(o.rigidez,450,0,1e7,'rigidez')};}
// Pressões absolutas no modelo do gás; pressão de alimentação manométrica na API.
function pose(t,o={},d=modelo(o)){t=num(t,0,0,1e8,'tempo');const estado=o.estado??'normal',comando=o.comando??'estender';if(!['normal','travado','vazamento','desmontado'].includes(estado)||!['estender','recolher','neutro','selado'].includes(comando))throw RangeError('estado/comando');const rot=d.tipo==='rotativo',simple=d.tipo==='simples',atm=num(o.pressaoAmbiente,101325,1e4,2e5,'atmosfera'),sup=atm+num(o.pressao,600000,0,2e7,'pressao'),qN=num(o.vazaoNormal,.002,0,1,'vazaoNormal'),T=num(o.temperatura,293.15,200,450,'temperatura'),Tref=293.15,pref=101325,eta=estado==='vazamento'?num(o.eficiencia,.45,0,1,'eficiencia'):1,dir=comando==='estender'?1:comando==='recolher'?-1:0,init=num(o.posicaoInicial,dir<0?1:0,0,1,'posicaoInicial')*d.S,load=num(o.carga,0,0,1e8,'carga'),scale=num(o.velocidade,1,0,100,'velocidade'),manual=o.posicao!==undefined;
let pA=dir>0?sup:atm,pB=!simple&&dir<0?sup:atm,TA=T,TB=T;const pp=pA-atm,pb=pB-atm,area=dir<0&&!simple?d.areaB:d.areaA;
// Vazão normal (20 °C, 101325 Pa) -> vazão na câmara, ideal isotérmico. Retorno simples: escape a pressão ambiente, limite de vazão prescrito.
const qLocal=qN*pref/(simple&&dir<0?atm:sup)*T/Tref*eta;
const drive=dir>0?pp*d.areaA-(simple?d.pre+d.k*init:0):dir<0?(simple?d.pre+d.k*init:pb*d.areaB):0;
let target=dir>0?d.S:0;
if(simple&&d.k>0){if(dir>0)target=clamp((pp*d.areaA-d.pre-load)/d.k,init,d.S);if(dir<0)target=clamp((load-d.pre)/d.k,0,init);}
const active=dir!==0&&estado!=='travado'&&estado!=='desmontado'&&!manual&&drive>load;
const rate=active?dir*qLocal/area:0;let x=manual?num(o.posicao,0,0,1,'posicao')*d.S:clamp(init+rate*t*scale,Math.min(init,target),Math.max(init,target));
const v=active&&x!==target?rate*scale:0,VA=d.Va0+d.areaA*x,VB=d.Vb0+d.areaB*(d.S-x);
if(comando==='selado'){const e=num(o.expoente,1.2,1,1.4,'expoente'),p0=num(o.pressaoInicialAbsoluta,sup,1e3,2e7,'pressaoInicialAbsoluta');pA=p0*((d.Va0+d.areaA*init)/VA)**e;pB=simple?atm:p0*((d.Vb0+d.areaB*(d.S-init))/VB)**e;TA=T*((d.Va0+d.areaA*init)/VA)**(e-1);TB=simple?T:T*((d.Vb0+d.areaB*(d.S-init))/VB)**(e-1);}
const spring=simple?d.pre+d.k*x:0,effort=(pA-atm)*d.areaA-(pB-atm)*d.areaB-spring;
return{tipo:d.tipo,estado,comando,x,fracao:x/d.S,velocidade:v,unidade:rot?'rad':'m',pressaoA:pA,pressaoB:pB,pressaoAmbiente:atm,volumeA:VA,volumeB:simple?0:VB,forca:rot?null:effort,torque:rot?effort:null,forcaMola:spring,temperaturaA:TA,temperaturaB:TB,massaArA:pA*VA/(287.05*TA),massaArB:simple?0:pB*VB/(287.05*TB),vazaoNormal:qN,vazaoLocal:qLocal,vazaoA:d.areaA*v,vazaoB:simple?0:-d.areaB*v,potenciaMecanica:effort*v,fimCurso:x===0||x===d.S,emMovimento:v!==0};}
function molaPontos(x,d,N=144){const from=d.dead+x+d.p,to=d.L,rm=(d.R+d.r)/2,wire=Math.min((d.R-d.r)*.13,d.ret/35);return Array.from({length:N+1},(_,i)=>{const u=i/N,a=u*12*PI;return[from+wire+(to-from-2*wire)*u,d.Y+rm*Math.cos(a),rm*Math.sin(a)];});}
const core={modelo,pose,molaPontos};if(typeof module==='object'&&module.exports)module.exports=core;if(!root||!root.THREE)return;const T=root.THREE,K=root.K;if(!K)throw Error('K ausente');if(K.MPM02AtuadoresPneumaticosV1)return;
function criar(o={}){const d=modelo(o),{tipo,D,R,r,w,S,L,Y,cap,p,dead,rp}=d,rot=tipo==='rotativo',simple=tipo==='simples',g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.030 '+tipo;g.scale.setScalar(num(o.escala,1,.01,100,'escala'));const C={verde:0x638e7c,aco:0xb8cbd2,bronze:0xc5a16b,escuro:0x354e53,arA:0x59b9df,arB:0xe8b368,madeira:0xa78b71,realce:0xffcf75};
function part(id,ex=[0,0,0],cover=false){const a=new T.Group();a.name=id;g.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(a,geo,col,pos=[0,0,0],rotation=[0,0,0],fluid=false){const mat=new T.MeshStandardMaterial({color:C[col],roughness:fluid?.3:.45,metalness:fluid?0:.28,transparent:fluid,opacity:fluid?.24:1,depthWrite:!fluid,side:T.DoubleSide}),m=new T.Mesh(geo,mat);m.position.fromArray(pos);m.rotation.set(...rotation);m.userData.base=mat.color.clone();m.userData.fluid=fluid;a.add(m);geos.add(geo);mats.add(mat);return m;}
function sector(ri,ro,len,a=0,b=TAU){const s=new T.Shape(),N=Math.max(12,Math.ceil((b-a)/TAU*96));for(let i=0;i<=N;i++){const q=a+(b-a)*i/N;const x=ro*Math.cos(q),y=ro*Math.sin(q);if(i===0)s.moveTo(x,y);else s.lineTo(x,y);}for(let i=N;i>=0;i--){const q=a+(b-a)*i/N;s.lineTo(ri*Math.cos(q),ri*Math.sin(q));}s.closePath();return new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:32}).translate(0,0,-len/2);}
const cx=[0,0,-PI/2],cz=[PI/2,0,0],xx=[0,PI/2,0];
function cyl(a,rad,len,pos,col='aco',rr=cx,fluid=false){return mesh(a,new T.CylinderGeometry(rad,rad,len,64),col,pos,rr,fluid);}
function ann(a,ri,ro,len,pos,col='aco',rr=cx,fluid=false){const pts=[[ri,-len/2],[ro,-len/2],[ro,len/2],[ri,len/2],[ri,-len/2]].map(v=>new T.Vector2(...v));return mesh(a,new T.LatheGeometry(pts,64),col,pos,rr,fluid);}
function box(a,x,y,z,pos,col){return mesh(a,new T.BoxGeometry(x,y,z),col,pos);}
const front=part('carcacaFrontal',[0,0,D*.9],true),rear=part('carcacaTraseira',[0,0,-D*.6],true),endA=part('tampaA',rot?[0,0,-D]:[-D,0,0]),endB=part('tampaB',rot?[0,0,D]:[D,0,0],rot),mov=part(rot?'palheta':'pistao',[0,D*.7,0]),shaft=part(rot?'eixo':'haste',rot?[0,0,D*1.4]:[D*1.4,0,0]),chA=part('camaraA'),chB=part('camaraB'),ports=part('bocais',[0,D*.8,0]),base=part('suporte',[0,-D*.4,0]),marks=part('marcadores'),leak=part('vazamento');let fa,fb,springMesh,oldX=NaN;const drops=[];
if(rot){for(const [a,start] of [[front,0],[rear,PI]])mesh(a,sector(R,R+w,L,start,start+PI),'verde',[0,Y,0]);ann(endA,r,R+w*1.3,cap,[0,Y,-(L+cap)/2],'verde',cz);ann(endB,r,R+w*1.3,cap,[0,Y,(L+cap)/2],'verde',cz);const sep=part('separador',[0,D*.65,0]);mesh(sep,sector(r,R,L,-d.fix,d.fix),'bronze',[0,Y,0]);mesh(mov,sector(r,R*.995,L*.98,-d.half,d.half),'aco');cyl(shaft,r,L+cap*2+D*.8,[0,0,D*.25],'aco',cz);box(shaft,D*.47,D*.1,D*.1,[D*.2,0,L*.5+cap+D*.45],'bronze');fa=mesh(chA,sector(r,R*.995,L*.96,d.fix,d.a0-d.half),'arA',[0,Y,0],[0,0,0],true);fb=mesh(chB,sector(r,R*.995,L*.96,d.a0+d.half,TAU-d.fix),'arB',[0,Y,0],[0,0,0],true);box(base,D*1.55,D*.12,D*1.5,[0,D*.06,0],'madeira');box(base,D*.9,Y-R-w-D*.12,L*.8,[0,(Y-R-w+D*.12)/2,0],'escuro');}
else{for(const [a,start] of [[front,PI/2],[rear,-PI/2]])mesh(a,sector(R,R+w,L,start,start+PI),'verde',[L/2,Y,0],xx);cyl(endA,R+w*1.4,cap,[-cap/2,Y,0],'verde');ann(endB,r,R+w*1.4,cap,[L+cap/2,Y,0],'verde');ann(endB,r,r+w*.6,cap*.9,[L+cap/2,Y,0],'bronze');cyl(mov,R*.992,p,[0,0,0]);for(const s of [-1,1])ann(mov,R-w*.3,R*.998,p*.14,[s*p*.32,0,0],'escuro');const rodLen=L+cap+D*.5;cyl(shaft,r,rodLen,[rodLen/2-p*.5,0,0]);ann(shaft,r*.55,r*1.55,r*1.1,[rodLen-p*.5+r*.6,0,0],'aco',[0,0,0]);fa=cyl(chA,R*.995,1,[0,Y,0],'arA',cx,true);fb=ann(chB,r*1.003,R*.995,1,[0,Y,0],'arB',cx,true);if(simple){const sp=part('mola',[0,D*.85,0]);springMesh=mesh(sp,new T.TubeGeometry(new T.CatmullRomCurve3(molaPontos(0,d).map(v=>new T.Vector3(...v))),144,Math.min((R-r)*.13,d.ret/35),8,false),'bronze');}box(base,L+D*.7,D*.12,D*1.6,[L/2,D*.06,0],'madeira');for(const x of [L*.18,L*.82])box(base,D*.22,Y-R-w-D*.12,D*.9,[x,(Y-R-w+D*.12)/2,0],'escuro');}
for(const a of Object.values(d.portas)){const normal=new T.Vector3(...a.normal),pos=new T.Vector3(...a.pos).addScaledVector(normal,-D*.125);const b=ann(ports,rp,rp+w*.7,D*.25,pos.toArray(),'bronze',[0,0,0]);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);const tip=mesh(marks,new T.ConeGeometry(rp*.7,rp*2,12),'realce',new T.Vector3(...a.pos).addScaledVector(normal,rp*1.4).toArray());tip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);}
for(let i=0;i<10;i++)drops.push(mesh(leak,new T.SphereGeometry(D*.035,12,8),'arA',[0,Y,0],[0,0,0],true));
const pontos={centro:rot?[0,Y,0]:[L/2,Y,0],movel:[0,Y,0],camera:[L*.5,Y+D,L*2+D],...Object.fromEntries(Object.entries(d.portas).map(([k,v])=>[k,v.pos]))};let last,disposed=false;
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,false);if(id==='movel')return (rot?mov:shaft).getWorldPosition(new T.Vector3());return g.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){const a=d.portas[id];if(!a)throw RangeError('porta');g.updateWorldMatrix(true,false);const s=g.getWorldScale(new T.Vector3());if(Math.min(s.x,s.y,s.z)<=0||Math.max(s.x,s.y,s.z)-Math.min(s.x,s.y,s.z)>1e-6)throw Error('escala uniforme exigida');return{...a,pos:ponto(id).toArray(),normal:new T.Vector3(...a.normal).transformDirection(g.matrixWorld).toArray(),diametro:a.diametro*s.x,externo:a.externo*s.x};}
function replace(m,geo){geos.delete(m.geometry);m.geometry.dispose();m.geometry=geo;geos.add(geo);}
function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,{...o,...f},d);const view=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(view))throw RangeError('vista');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),select=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),iso=select(f.isolar),hi=select(f.destaque),x=last.x;
for(const [id,a] of Object.entries(pecas)){a.position.set(...meta[id].ex).multiplyScalar(ex);a.rotation.set(0,0,0);if(a===mov||a===shaft){if(rot){a.position.y+=Y;a.rotation.z=d.a0+x;}else{a.position.x+=dead+x+p/2;a.position.y+=Y;}}const off=f.offsets?.[id];if(off!==undefined){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset');a.position.add(new T.Vector3(...off));}a.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&(rot?id==='tampaB':id==='carcacaFrontal'))&&(!['camaraA','camaraB'].includes(id)||ex===0&&(id!=='camaraB'||!simple))&&(id!=='marcadores'||!!f.marcadores||iso.has(id))&&(id!=='vazamento'||last.estado==='vazamento'&&ex===0);a.traverse(m=>{if(!m.isMesh)return;const mat=m.material;mat.color.copy(m.userData.base);if(hi.has(id))mat.color.lerp(new T.Color(C.realce),.6);mat.opacity=m.userData.fluid?.24:view==='transparente'&&meta[id].cover?.16:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}
if(rot&&x!==oldX){replace(fa,sector(r,R*.995,L*.96,d.fix,d.a0+x-d.half));replace(fb,sector(r,R*.995,L*.96,d.a0+x+d.half,TAU-d.fix));}else if(!rot){fa.scale.y=dead+x;fa.position.x=(dead+x)/2;fb.scale.y=L-dead-x-p;fb.position.x=(L+dead+x+p)/2;if(springMesh&&x!==oldX)replace(springMesh,new T.TubeGeometry(new T.CatmullRomCurve3(molaPontos(x,d).map(v=>new T.Vector3(...v))),144,Math.min((R-r)*.13,d.ret/35),8,false));}oldX=x;
for(let i=0;i<drops.length;i++){const u=(i/drops.length+t*1.5)%1;drops[i].position.set((rot?R:L)+u*D*.6,Y+u*D*.5,u*D*.3);}return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(v=>v.dispose());mats.forEach(v=>v.dispose());g.clear();}atualizar(0);return{g,pecas,dimensoes:d,pontos,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02AtuadoresPneumaticosV1={...core,criar,criarSimples:o=>criar({...o,tipo:'simples'}),criarDupla:o=>criar({...o,tipo:'dupla'}),criarRotativo:o=>criar({...o,tipo:'rotativo'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02AtuadoresPneumaticosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02AtuadoresPneumaticosV1",false);

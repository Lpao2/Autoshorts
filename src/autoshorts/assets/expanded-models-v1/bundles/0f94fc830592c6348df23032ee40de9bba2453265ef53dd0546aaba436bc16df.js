;(function(){if(Object.hasOwn(K,"MPM02MacacosPrensasV1")||Object.hasOwn(window,"MPM02MacacosPrensasV1"))throw Error("Expanded namespace occupied: "+"MPM02MacacosPrensasV1");})();
(function(root){'use strict';
const PI=Math.PI,clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
function n(v,d,l,h,k){v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<l||v>h)throw RangeError(k);return v;}
function modelo(o={}){const tipo=o.tipo??'macaco';if(!['macaco','prensa'].includes(tipo))throw RangeError('tipo');const D=n(o.diametro,tipo==='macaco'?.05:.08,.025,.15,'diametro'),r=D/2,dp=n(o.diametroBomba,D*.24,D*.12,D*.4,'diametroBomba'),sp=n(o.cursoBomba,dp*1.3,dp*.5,dp*2,'cursoBomba'),S=n(o.curso,D*1.6,D*.5,D*2.5,'curso'),A=PI*r*r,Ap=PI*(dp/2)**2,R=n(o.relacaoAlavanca,8,3,15,'relacaoAlavanca'),dead=D*.25,head=D*.16,L=S+dead+head+D*.22,wall=D*.09,py=D*.18,br=D*.72,leverShort=Math.max(dp*1.5,sp*1.05),reservatorio=A*S*1.5,pressaoAlivio=n(o.pressaoAlivio,2e7,1e5,8e7,'pressaoAlivio');return{tipo,D,r,dp,sp,S,A,Ap,R,dead,head,L,wall,py,br,leverShort,reservatorio,pressaoAlivio,Vd:Ap*sp};}
// Displacement integral for a downstroke over first half of each cycle.
function bombeios(c){const k=Math.floor(c),f=c-k;return k+Math.min(1,2*f);}
function ciclosParaVolume(v){const k=Math.floor(v);return v<=0?0:k+(v-k)/2-(v===k?.5:0);}
function pose(t,o={},d=modelo(o)){t=n(t,0,0,1e7,'tempo');const comando=o.comando??'bombear',estado=o.estado??'normal';if(!['bombear','manter','retornar'].includes(comando)||!['normal','travado','vazamento','desmontado'].includes(estado))throw RangeError('estado/comando');const x0=n(o.posicaoInicial,comando==='retornar'?1:0,0,1,'posicaoInicial')*d.S,f=n(o.forcaManual,180,0,1e5,'forcaManual'),carga=n(o.carga,6000,0,1e8,'carga'),hz=n(o.frequencia,1,0,10,'frequencia'),eta=n(o.eficiencia,.95,.05,1,'eficiencia')*(estado==='vazamento'?.45:1),qr=n(o.vazaoRetorno,d.Vd*3,0,.1,'vazaoRetorno'),pMax=f*d.R/d.Ap,pCarga=carga/d.A,pAl=d.pressaoAlivio,Vef=d.Vd*eta,locked=estado==='travado'||estado==='desmontado',canMove=!locked&&pMax>=pCarga&&pCarga<pAl,canRelief=pMax>=pAl;let x=x0,phase=0,pressure=0,displaced=0,reliefVolume=0,lost=0,returned=0,flow=0,reliefFlow=0,strokeFlow=0,stalled=false;
if(comando==='bombear'&&hz>0&&estado!=='desmontado'){
 let c=t*hz;const needed=canMove?(d.S-x0)*d.A:0,cap=needed/Vef;
 if(!canRelief&&(!canMove||bombeios(c)>=cap)){c=Math.min(c,ciclosParaVolume(cap));stalled=t*hz>=c&&(!canMove||bombeios(t*hz)>=cap);}
 c=Math.max(0,c);phase=c%1;const v=bombeios(c)*Vef;displaced=Math.min(needed,v);x=x0+displaced/d.A;reliefVolume=Math.max(0,v-displaced);lost=bombeios(c)*d.Vd-v;
 const stop=x>=d.S-1e-12||locked||!canMove;pressure=stop?(canRelief?pAl:Math.min(pMax,pAl)):pCarga;
 strokeFlow=!stalled&&phase<.5?2*hz*d.Vd:0;flow=!stop?strokeFlow*eta:0;reliefFlow=stop&&canRelief?strokeFlow*eta:0;
}else if(comando==='retornar'&&!locked&&carga>0){returned=Math.min(d.A*x0,qr*t);x=x0-returned/d.A;flow=x>1e-12?-qr:0;pressure=x>0?pCarga:0;}
else if(comando==='manter'){pressure=x>0?Math.min(pCarga,pAl):0;}
if(o.posicao!==undefined){x=n(o.posicao,0,0,1,'posicao')*d.S;flow=strokeFlow=reliefFlow=0;}
const piston=(phase<.5?2*phase:2*(1-phase))*d.sp,volumeCamara=d.A*(d.dead+x),reservatorio=d.reservatorio-d.A*x,outputCapacity=Math.min(pMax,pAl)*d.A;
return{tipo:d.tipo,comando,estado,x,fracao:x/d.S,pressao:pressure,pressaoCarga:pCarga,pressaoMaxima:pMax,forcaDisponivel:outputCapacity,forcaHidraulica:pressure*d.A,ganhoIdeal:d.R*d.A/d.Ap,volumeCamara,reservatorio,volumeTransferido:displaced,volumeAlivio:reliefVolume,volumeRecirculado:lost,volumeRetornado:returned,vazaoAtuador:flow,vazaoAlivio:reliefFlow,vazaoBomba:strokeFlow,velocidade:flow/d.A,potenciaHidraulica:pressure*flow,phase,piston,admissao:comando==='bombear'&&hz>0&&!stalled&&phase>=.5&&estado!=='desmontado',descarga:strokeFlow>0,alivio:reliefFlow>0,retorno:flow<0,travado:stalled||locked,fimCurso:x>=d.S-1e-12,inspecao:o.posicao!==undefined};}
const core={modelo,pose,bombeios};if(typeof module==='object'&&module.exports)module.exports=core;if(!root||!root.THREE)return;const T=root.THREE,K=root.K;if(!K)throw Error('K ausente');if(K.MPM02MacacosPrensasV1)return;
function criar(o={}){const d=modelo(o),{D,r,dp,sp,S,L,wall,dead,head,br,py,leverShort}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.031 '+d.tipo;g.scale.setScalar(n(o.escala,1,.01,100,'escala'));const press=d.tipo==='prensa',Y=press?L+S+D*1.8:D*.25,sign=press?-1:1,C={verde:0x638c7a,aco:0xb6ccd3,bronze:0xc4a16a,escuro:0x364e52,oleo:0x55b4d2,retorno:0xdaa85e,madeira:0xa28a74,realce:0xffcd73};
function part(id,ex=[0,0,0],cover=false){const a=new T.Group();a.name=id;g.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(a,geo,col,pos=[0,0,0],fluid=false){const mat=new T.MeshStandardMaterial({color:C[col],metalness:fluid?0:.27,roughness:fluid?.29:.49,transparent:fluid,opacity:fluid?.34:1,depthWrite:!fluid,side:T.DoubleSide}),m=new T.Mesh(geo,mat);m.position.fromArray(pos);m.userData.base=mat.color.clone();m.userData.fluid=fluid;a.add(m);geos.add(geo);mats.add(mat);return m;}
function box(a,s,pos,col){return mesh(a,new T.BoxGeometry(...s),col,pos);}
function cyl(a,R,h,pos,col='aco',fluid=false){return mesh(a,new T.CylinderGeometry(R,R,h,48),col,pos,fluid);}
function ann(a,ri,ro,h,pos,col='verde',start=0,span=2*PI,fluid=false){return mesh(a,new T.LatheGeometry([[ri,-h/2],[ro,-h/2],[ro,h/2],[ri,h/2],[ri,-h/2]].map(v=>new T.Vector2(...v)),64,start,span),col,pos,fluid);}
function pipe(a,pts,rad,col){const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal');mesh(a,new T.TubeGeometry(curve,40,rad,10,false),col);return curve;}
function orient(a,x=0){a.position.set(0,Y+sign*x,0);a.rotation.z=press?PI:0;}
const base=part('estrutura',[0,-D*.7,0]);box(base,[D*4.9,D*.24,D*2.1],[D*.32,D*.12,0],'verde');if(press){const top=Y+D*.3;for(const k of [-1,1])box(base,[D*.24,top,D*.36],[k*D*1.5,top/2,0],'verde');box(base,[D*3.25,D*.36,D*.75],[0,top+D*.1,0],'verde');box(base,[D*2.8,D*.27,D*1.1],[0,D*.5,0],'aco');}
const back=part('carcacaTraseira',[0,0,-D*.7],true),front=part('carcacaFrontal',[0,0,D*.85],true);for(const [a,start] of [[front,-PI/2],[back,PI/2]]){orient(a);ann(a,r,r+wall,L,[0,L/2,0],'verde',start,PI);}
const caps=part('tampas',[0,sign*D*.65,0]);orient(caps);cyl(caps,r+wall,D*.17,[0,-D*.085,0],'verde');ann(caps,r*.55,r+wall*1.2,D*.2,[0,L+D*.1,0],'verde');ann(caps,r*.55,r*.64,D*.18,[0,L+D*.11,0],'bronze');
const piston=part('pistao',[0,0,D*.6]);orient(piston);cyl(piston,r*.99,head,[0,dead+head/2,0]);ann(piston,r-wall*.2,r*.995,head*.23,[0,dead+head*.3,0],'escuro');
const rod=part('haste',[0,sign*D*1.2,0]);orient(rod);const rodLen=L-dead-head+D*.45;cyl(rod,r*.55,rodLen,[0,dead+head+rodLen/2,0]);cyl(rod,r*1.05,D*.13,[0,dead+head+rodLen+D*.065,0],'aco');
const chamber=part('camara');orient(chamber);const oil=cyl(chamber,r*.985,1,[0,0,0],'oleo',true);
const load=part('carga',[0,sign*D*1.6,0]);orient(load);box(load,[D*1.23,D*.34,D*1.1],[0,dead+head+rodLen+D*.30,0],'bronze');
const bx=D*1.9,by=D*.45,bh=sp+dp*.8,bpr=dp/2,px=bx-leverShort;
const pump=part('bomba',[D*.5,0,D*.5],true);ann(pump,bpr,bpr+wall*.6,bh,[bx,by+bh/2,0],'verde',0,PI*2);cyl(pump,bpr+wall*.6,dp*.22,[bx,by-dp*.11,0],'verde');
const plunger=part('emboloBomba',[D*.5,D*.5,0]);cyl(plunger,bpr*.975,dp*.35,[bx,by+bh-dp*.25,0]);cyl(plunger,bpr*.48,sp+dp*.9,[bx,by+bh+sp*.5,0]);
const lever=part('alavanca',[0,0,D*.7]);const pivotY=by+bh+sp+dp*.4;lever.position.set(px,pivotY,0);const length=leverShort*d.R;box(lever,[length,dp*.23,dp*.48],[length/2,0,0],'bronze');box(lever,[dp*2.2,dp*.35,dp*.62],[length-dp*.7,0,0],'escuro');
const fulcrum=part('fulcro',[0,0,-D*.45]);box(fulcrum,[dp*.55,pivotY-D*.22,dp*.8],[px,(pivotY+D*.22)/2,0],'verde');const pin=cyl(fulcrum,dp*.25,dp*.95,[px,pivotY,0]);pin.rotation.x=PI/2;
const res=part('reservatorio',[0,0,-D*.8],true),rx=D*.87,rr=D*.31,rh=d.reservatorio/(PI*rr*rr);ann(res,rr,rr+wall*.55,rh,[rx,py+rh/2,-D*.7],'verde');cyl(res,rr+wall*.55,D*.1,[rx,py-D*.05,-D*.7],'verde');const resOil=part('oleoReservatorio'),fluid=cyl(resOil,rr*.98,1,[rx,0,-D*.7],'oleo',true);
const input=part('linhaAdmissao'),output=part('linhaDescarga'),returnLine=part('linhaRetorno'),paths={};const end=[0,Y+sign*dead*.45,0],pumpEnd=[bx,by,0],tank=[rx,py+rh*.12,-D*.7];paths.admissao=pipe(input,[tank,[rx,D*.32,0],pumpEnd],dp*.15,'oleo');paths.descarga=pipe(output,[pumpEnd,[bx,D*.32,D*.5],[D*.6,D*.32,D*.5],[D*.6,end[1],D*.24],end],dp*.16,'oleo');paths.retorno=pipe(returnLine,[end,[0,end[1],-D*.62],[D*.4,py+rh*.18,-D*.7],tank],dp*.13,'retorno');
const valves=part('valvulas',[0,0,D*.65]),valveBalls={};for(const [id,curve] of Object.entries(paths)){const p=curve.getPoint(.48);const cap=cyl(valves,dp*.45,dp*.64,p.toArray(),'bronze');cap.rotation.z=PI/2;const ball=mesh(valves,new T.SphereGeometry(dp*.16,16,12),'aco',p.clone().add(new T.Vector3(0,dp*.4,0)).toArray());valveBalls[id]={ball,p};}
const marks=part('marcadores'),dots={};for(const [id,curve] of Object.entries(paths)){dots[id]=Array.from({length:12},()=>mesh(marks,new T.SphereGeometry(dp*.09,10,8),'realce'));}
const pontos={centro:[D*.3,press?Y*.55:L*.65,0],bomba:[bx,by+bh*.5,0],reservatorio:[rx,py+rh*.5,-D*.7],saida:[0,Y+sign*(L+D*.5),0],camera:[D*3,D*3,D*5]};let last,disposed=false;
function ponto(id){if(!pontos[id]&&id!=='movel')throw RangeError('ponto');g.updateWorldMatrix(true,false);return id==='movel'?rod.localToWorld(new T.Vector3(0,dead+head+rodLen,0)):g.localToWorld(new T.Vector3(...pontos[id]));}
function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,{...o,...f},d);const view=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(view))throw RangeError('vista');const ex=n(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=v=>new Set(typeof v==='string'?[v]:Array.isArray(v)?v:[]),iso=sel(f.isolar),hi=sel(f.destaque);for(const [id,a] of Object.entries(pecas)){a.position.set(0,0,0);a.rotation.set(0,0,0);if([front,back,caps,chamber,piston,rod,load].includes(a))orient(a,[piston,rod,load].includes(a)?last.x:0);if(a===lever){a.position.set(px,pivotY,0);a.rotation.z=-Math.asin(last.piston/leverShort);}if(a===plunger)a.position.y=-last.piston;a.position.addScaledVector(new T.Vector3(...meta[id].ex),ex);const off=f.offsets?.[id];if(off!==undefined){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset');a.position.add(new T.Vector3(...off));}a.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&id==='carcacaFrontal')&&!(id==='marcadores'&&(!f.marcadores||ex>0))&&!(ex>0&&['camara','oleoReservatorio'].includes(id));a.traverse(m=>{if(!m.isMesh)return;const mat=m.material;mat.color.copy(m.userData.base);if(hi.has(id))mat.color.lerp(new T.Color(C.realce),.65);mat.opacity=m.userData.fluid?.34:((view==='transparente'&&meta[id].cover)||(view==='corte'&&['bomba','reservatorio'].includes(id)))?.18:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}
 oil.scale.y=dead+last.x;oil.position.y=(dead+last.x)/2;fluid.scale.y=last.reservatorio/(PI*rr*rr);fluid.position.y=py+fluid.scale.y/2;
 for(const [id,curve] of Object.entries(paths)){const active=id==='admissao'?last.admissao:id==='descarga'?last.descarga:last.retorno||last.alivio;for(let i=0;i<dots[id].length;i++){const m=dots[id][i];m.visible=active;m.position.copy(curve.getPoint((i/dots[id].length+t*.6)%1));}valveBalls[id].ball.position.y=valveBalls[id].p.y+dp*(active?.65:.4);}
 return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return{g,pecas,dimensoes:d,pontos,ponto,atualizar,estado:()=>last,descartar};}
K.MPM02MacacosPrensasV1={...core,criar,criarMacaco:o=>criar({...o,tipo:'macaco'}),criarPrensa:o=>criar({...o,tipo:'prensa'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02MacacosPrensasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02MacacosPrensasV1",false);

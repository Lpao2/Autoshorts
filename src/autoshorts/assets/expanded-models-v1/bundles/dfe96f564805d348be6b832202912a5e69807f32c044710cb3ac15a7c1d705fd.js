;(function(){if(Object.hasOwn(K,"MPM02BielaManivelaV1")||Object.hasOwn(window,"MPM02BielaManivelaV1"))throw Error("Expanded namespace occupied: "+"MPM02BielaManivelaV1");})();
/* M02.012 | Original slider-crank, SI units, crank axis Z, stroke Y. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,RAD=PI/180;
function num(v,def,min,max,key){v=v??def;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw RangeError(key+' fora dos limites');return v;}
function dimensoes(o={}){const r=num(o.raioManivela,.025,.01,.075,'raioManivela'),L=num(o.comprimentoBiela,4*r,3*r,6*r,'comprimentoBiela'),b=num(o.diametroCilindro,3.2*r,2.8*r,4.2*r,'diametroCilindro')/2;return Object.freeze({r,L,b,curso:2*r,pmi:L-r,pms:L+r,volumeVarrido:PI*b*b*2*r,espessuraBiela:.44*r,raioPinoManivela:.29*r,raioPinoPistao:.21*r,rpm:num(o.rpm,24,0,240,'rpm'),escala:num(o.escala,1,.001,100,'escala')});}
function pose(theta,d){const {r,L}=d,s=Math.sin(theta),c=Math.cos(theta),x=r*s,y=r*c,q=Math.sqrt(L*L-x*x),yp=y+q,v=-r*s-r*r*s*c/q,acc=-r*c-r*r*(c*c-s*s)/q-r**4*s*s*c*c/q**3;return {theta,manivela:[x,y,0],pistao:[0,yp,0],anguloBiela:Math.atan2(x,q),deslocamento:yp-d.pmi,distanciaPMS:d.pms-yp,dYdTheta:v,d2YdTheta2:acc};}
function cinematica(t,d,f={}){t=num(t,0,-1e6,1e6,'tempo');const estado=f.estado??'normal';if(!['normal','travado','desconectado'].includes(estado))throw RangeError('estado');const rpm=num(f.rpm,d.rpm,0,240,'rpm'),dir=num(f.direcao,1,-1,1,'direcao');if(Math.abs(dir)!==1)throw RangeError('direcao');const manual=f.angulo!=null&&estado!=='travado',w=estado==='travado'?0:manual?null:dir*rpm*TAU/60,theta=estado==='travado'?num(f.anguloTravado,0,-1e8,1e8,'anguloTravado')*RAD:manual?num(f.angulo,0,-1e8,1e8,'angulo')*RAD:w*t+num(f.fase,0,-1e8,1e8,'fase')*RAD;
const q=pose(theta,d),livre=estado==='desconectado',piston=livre?[0,d.pms,0]:q.pistao;return Object.freeze({...q,estado,angulo:theta/RAD,pistao:piston,deslocamento:piston[1]-d.pmi,distanciaPMS:d.pms-piston[1],velocidade:livre?0:w===null?null:q.dYdTheta*w,aceleracao:livre?0:w===null?null:q.d2YdTheta2*w*w,rpmEfetiva:w===null?null:w*60/TAU,ligado:!livre});}
function criar(o={},only=null){const T=root.THREE;if(!T)throw Error('Three.js necessário');const d=dimensoes(o),{r,L,b}=d,g=new T.Group(),pecas={},mats={},geos=new Set(),owned=new Set();g.name='M02.012_'+(only||'conjunto');g.scale.setScalar(d.escala);const C={aco:0xb9cbd0,verde:0x639384,escuro:0x3e5658,bronze:0xb88a51,ambar:0xe9b25b,aluminio:0xd4dce0,anel:0x4f656d,...o.cores};
const ids=['virabrequim','pinoManivela','biela','bronzinhas','pistao','aneis','pinoPistao','cilindroTraseiro','cilindroFrontal','suporte','marcadores'];const selection={biela:['biela','bronzinhas'],manivela:['virabrequim','pinoManivela'],pistao:['pistao','aneis','pinoPistao'],cilindro:['cilindroTraseiro','cilindroFrontal']};for(const id of (only?selection[only]:ids)){const q=new T.Group();q.name=id;g.add(q);pecas[id]=q;mats[id]=[];}
function mat(id,color,metal=.45){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:.42,emissive:0});mats[id].push(m);owned.add(m);return m;}
function mesh(id,geo,m,x=0,y=0,z=0,name=''){geos.add(geo);const p=new T.Mesh(geo,m);p.name=name;p.position.set(x,y,z);p.castShadow=p.receiveShadow=true;pecas[id].add(p);return p;}
function cyl(id,R,h,m,x=0,y=0,z=0,axis='z',seg=48){const p=mesh(id,new T.CylinderGeometry(R,R,h,seg),m,x,y,z);if(axis==='z')p.rotation.x=PI/2;return p;}
function box(id,a,h,c,m,x,y,z){return mesh(id,new T.BoxGeometry(a,h,c),m,x,y,z);}
function hole(s,x,y,R){const p=new T.Path();p.absarc(x,y,R,0,TAU,true);s.holes.push(p);}
function ext(id,s,h,m,x=0,y=0,z=0,bev=0){const geo=new T.ExtrudeGeometry(s,{depth:h-2*bev,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,steps:1,curveSegments:32});geo.translate(0,0,-(h-2*bev)/2);return mesh(id,geo,m,x,y,z);}
function ring(id,R,inner,h,m,x=0,y=0,z=0,axis='z'){const s=new T.Shape();s.absarc(0,0,R,0,TAU,false);hole(s,0,0,inner);const p=ext(id,s,h,m,x,y,z);if(axis==='y')p.rotation.x=-PI/2;return p;}
function capsule(y0,y1,R0,R1){const s=new T.Shape();s.moveTo(R0,y0);s.lineTo(R1,y1);s.absarc(0,y1,R1,0,PI,false);s.lineTo(-R0,y0);s.absarc(0,y0,R0,PI,TAU,false);s.closePath();return s;}
function halfRing(id,R,inner,h,m,y,front){const a=front?PI:0,end=a+PI,s=new T.Shape();s.moveTo(R*Math.cos(a),R*Math.sin(a));s.absarc(0,0,R,a,end,false);s.lineTo(inner*Math.cos(end),inner*Math.sin(end));s.absarc(0,0,inner,end,a,true);s.closePath();const p=ext(id,s,h,m,0,y,0);p.rotation.x=-PI/2;return p;}
function lathe(id,profile,mat,start=0,len=TAU,name=''){const p=mesh(id,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64,start,len),mat,0,0,0,name);return p;}
const rodT=d.espessuraBiela,pinR=d.raioPinoManivela,wrist=d.raioPinoPistao,webZ=.62*r,webT=.34*r,shaftR=.35*r,small=.48*r,big=.63*r;
if(pecas.virabrequim){const steel=mat('virabrequim',C.aco,.65),web=mat('virabrequim',C.verde),counter=mat('virabrequim',C.escuro);for(const sign of [-1,1]){ext('virabrequim',capsule(-.48*r,r,.75*r,.63*r),webT,web,0,0,sign*webZ,.045*r);cyl('virabrequim',.72*r,.18*r,counter,0,-.62*r,sign*(webZ+.24*r));cyl('virabrequim',shaftR,1.04*r,steel,0,0,sign*(webZ+webT/2+.52*r));cyl('virabrequim',.48*r,.12*r,steel,0,0,sign*(webZ+webT/2+.95*r));}cyl('virabrequim',.08*r,.04*r,mat('virabrequim',C.ambar,.12),0,-.48*r,webZ+webT/2+.02*r);}
if(pecas.pinoManivela){cyl('pinoManivela',pinR,2*webZ,mat('pinoManivela',C.aco,.7));}
if(pecas.biela){const steel=mat('biela',C.aco,.66),reinf=mat('biela',C.escuro,.45);const s=capsule(0,L,big,small);hole(s,0,0,pinR*1.20);hole(s,0,L,wrist*1.21);ext('biela',s,rodT,steel,0,0,0); // tapered web and bored eyes in one solid
const webShape=new T.Shape();webShape.moveTo(-.20*r,.80*r);webShape.lineTo(.20*r,.80*r);webShape.lineTo(.15*r,L-.63*r);webShape.lineTo(-.15*r,L-.63*r);webShape.closePath();for(const z of [-1,1])ext('biela',webShape,rodT*.16,reinf,0,0,z*rodT*.57,.018*r);}
if(pecas.bronzinhas){const bronze=mat('bronzinhas',C.bronze,.60);ring('bronzinhas',pinR*1.20,pinR*1.015,rodT*1.045,bronze);ring('bronzinhas',wrist*1.21,wrist*1.015,rodT*1.045,bronze,0,L,0);}
const skirtLow=-.54*b,crownTop=.62*b,crownBottom=.48*b,outer=.970*b,inner=.77*b,grooves=[.17*b,.34*b],grooveH=.075*b,grooveR=.925*b;
if(pecas.pistao){const al=mat('pistao',C.aluminio,.6),boss=mat('pistao',C.aco,.58);const profile=[[inner,skirtLow],[outer-.018*b,skirtLow],[outer,skirtLow+.055*b]];for(const y of grooves)profile.push([outer,y-grooveH/2],[grooveR,y-grooveH/2],[grooveR,y+grooveH/2],[outer,y+grooveH/2]);profile.push([outer,crownBottom],[inner,crownBottom],[inner,skirtLow]);lathe('pistao',profile,al,-PI/2,PI,'saiaFrontal');lathe('pistao',profile,al,PI/2,PI,'saiaTraseira');cyl('pistao',outer,crownTop-crownBottom,al,0,(crownTop+crownBottom)/2,0,'y');cyl('pistao',outer*.92,.018*b,al,0,crownTop+.009*b,0,'y');for(const sign of [-1,1]){ring('pistao',wrist*1.85,wrist*1.025,.27*b,boss,0,0,sign*.59*b);box('pistao',.25*b,.26*b,.13*b,al,0,.02*b,sign*.73*b);}}
if(pecas.aneis){const rm=mat('aneis',C.anel,.7);for(const y of grooves)ring('aneis',.987*b,grooveR*1.001,grooveH*.78,rm,0,y,0,'y');}
if(pecas.pinoPistao){cyl('pinoPistao',wrist,1.46*b,mat('pinoPistao',C.aco,.72));}
const cylLow=d.pmi+skirtLow-.08*b,cylHigh=d.pms+crownTop+.24*b,cylMid=(cylLow+cylHigh)/2,cylH=cylHigh-cylLow;
for(const front of [false,true]){const id=front?'cilindroFrontal':'cilindroTraseiro';if(!pecas[id])continue;const liner=mat(id,C.aco,.65),body=mat(id,C.verde);halfRing(id,1.09*b,b,cylH,liner,only?0:cylMid,front);halfRing(id,1.28*b,1.09*b,cylH*.94,body,only?0:cylMid,front);for(const sign of [-1,1])halfRing(id,1.39*b,b,.13*b,body,(only?0:cylMid)+sign*(cylH/2-.065*b),front);for(const y of [-.31,-.10,.11,.32])halfRing(id,1.34*b,1.09*b,.055*b,body,(only?0:cylMid)+y*cylH,front);}
const baseY=-1.67*r,backZ=-2.19*r;
if(pecas.suporte){const green=mat('suporte',C.verde),dark=mat('suporte',C.escuro),steel=mat('suporte',C.aco,.6);box('suporte',3.6*b,.25*r,5.9*r,green,0,baseY,0);for(const sign of [-1,1]){const x=sign*1.18*b;box('suporte',.36*b,cylMid-baseY,.32*r,dark,x,(cylMid+baseY)/2,backZ);box('suporte',.62*b,.28*r,.45*r,green,x,cylMid,backZ);}box('suporte',2.8*b,.32*r,.34*r,dark,0,cylMid,backZ);ring('suporte',.77*r,shaftR*1.04,.28*r,green,0,0,backZ+.51*r);box('suporte',.57*r,1.1*r,.30*r,dark,0,-.89*r,backZ+.51*r);for(const x of [-1.55*b,1.55*b])for(const z of [-2.3*r,2.3*r])cyl('suporte',.12*r,.10*r,steel,x,baseY+.16*r,z,'y',6);}
function line(id,points,color,loop=false){const geo=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));geos.add(geo);const m=new T.LineBasicMaterial({color,depthTest:false});owned.add(m);const p=new (loop?T.LineLoop:T.Line)(geo,m);p.renderOrder=5;pecas[id].add(p);return p;}
let rodLine;if(pecas.marcadores){const z=1.52*b;line('marcadores',Array.from({length:96},(_,i)=>[r*Math.sin(i*TAU/96),r*Math.cos(i*TAU/96),z]),C.ambar,true);line('marcadores',[[0,d.pmi,z],[0,d.pms,z]],C.ambar);for(const y of [d.pmi,d.pms])line('marcadores',[[-.46*b,y,z],[.46*b,y,z]],C.ambar);rodLine=line('marcadores',[[0,0,z],[0,0,z]],C.ambar);}
let last,points={},disposed=false;const arr=v=>v==null?[]:Array.isArray(v)?v:[v];function atualizar(t,f={}){if(disposed)throw Error('objeto descartado');const s=cinematica(t,d,f),ex=num(f.explodir,0,0,1,'explodir'),vista=f.vista??'montado',iso=arr(f.isolar),hi=arr(f.destaque);if(!['montado','corte','transparente','isolado'].includes(vista))throw RangeError('vista');for(const id of [...iso,...hi])if(!pecas[id])throw RangeError('peça desconhecida: '+id);const shift=r*ex,det=s.ligado?0:4.2*b;const set=(id,x,y,z,a=0)=>{if(!pecas[id])return;pecas[id].position.set(x,y,z);pecas[id].rotation.set(0,0,a);};
if(!only){const [x,y]=s.manivela,yp=s.pistao[1];set('virabrequim',0,0,-shift*1.2,-s.theta);set('pinoManivela',x,y,shift*2.2);set('biela',x,y,det+shift*3,s.anguloBiela);set('bronzinhas',x,y,det+shift*3.8,s.anguloBiela);set('pistao',0,yp,shift*4.5);set('aneis',0,yp,shift*5.4);set('pinoPistao',0,yp,shift*6.4);set('cilindroTraseiro',0,0,-shift*1.8);set('cilindroFrontal',0,0,shift*1.8);points={pivo:[0,0,-shift*1.2],pinoManivela:[x,y,shift*2.2],pinoPistao:[0,yp,shift*6.4],pms:[0,d.pms,0],pmi:[0,d.pmi,0],coroaPistao:[0,yp+crownTop+.018*b,shift*4.5],apoio:[0,baseY-.125*r,0]};if(s.ligado&&ex===0)points.centroBiela=[x/2,(y+yp)/2,0];const a=rodLine.geometry.attributes.position,z=1.52*b;a.setXYZ(0,x,y,z);a.setXYZ(1,0,yp,z);a.needsUpdate=true;rodLine.geometry.computeBoundingSphere();rodLine.visible=s.ligado&&ex===0;
}else{const ang=num(f.rotacao,0,-1e8,1e8,'rotacao')*RAD;for(const id of Object.keys(pecas))set(id,0,0,0,ang);if(only==='biela'){set('bronzinhas',0,0,shift*2,ang);points={olhalMaior:[0,0,0],olhalMenor:[-L*Math.sin(ang),L*Math.cos(ang),0]};}else if(only==='manivela'){set('pinoManivela',-r*Math.sin(ang),r*Math.cos(ang),shift*2);points={pivo:[0,0,0],pinoManivela:[-r*Math.sin(ang),r*Math.cos(ang),shift*2]};}else if(only==='pistao'){set('aneis',0,0,shift*2,ang);set('pinoPistao',0,0,shift*3,ang);points={pinoPistao:[0,0,shift*3]};}else{set('cilindroFrontal',0,0,shift*2,ang);points={centro:[0,0,0]};}}
for(const [id,p] of Object.entries(pecas)){let vis=id==='marcadores'?!!f.marcadores&&ex===0:true;if(vista==='corte'&&id==='cilindroFrontal')vis=false;if(vista==='isolado'&&!iso.length&&['suporte','cilindroFrontal','cilindroTraseiro'].includes(id)&&!only)vis=false;p.visible=vis&&(!iso.length||iso.includes(id));if(id==='pistao')for(const m of p.children)if(m.name==='saiaFrontal')m.visible=vista!=='corte';for(const m of mats[id]){const tr=vista==='transparente'&&['cilindroFrontal','cilindroTraseiro','pistao'].includes(id);m.transparent=tr;m.opacity=tr?.24:1;m.depthWrite=!tr;m.emissive.setHex(hi.includes(id)?0xe9ae57:0);m.emissiveIntensity=hi.includes(id)?.3:0;}}
last=s;return s;}
function ponto(id){if(!points[id])throw RangeError('ponto indisponível: '+id);g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());owned.forEach(x=>x.dispose());}atualizar(0);return {g,pecas,dimensoes:d,ponto,atualizar,descartar,get estado(){return last;},get pontos(){return Object.fromEntries(Object.entries(points).map(([id,p])=>[id,[...p]]));}};}
const api={dimensoes,pose,cinematica,criar:o=>criar(o),criarConjunto:o=>criar(o),criarBiela:o=>criar(o,'biela'),criarManivela:o=>criar(o,'manivela'),criarPistao:o=>criar(o,'pistao'),criarCilindro:o=>criar(o,'cilindro')};if(typeof module==='object'&&module.exports)module.exports=api;else{if(!root.K||!root.THREE)throw Error('carregue K e THREE primeiro');if('MPM02BielaManivelaV1'in root.K)throw Error('namespace já registrado');root.K.MPM02BielaManivelaV1=api;}
})(typeof window==='undefined'?globalThis:window);

;
;(function(){if(typeof K["MPM02BielaManivelaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02BielaManivelaV1",false);

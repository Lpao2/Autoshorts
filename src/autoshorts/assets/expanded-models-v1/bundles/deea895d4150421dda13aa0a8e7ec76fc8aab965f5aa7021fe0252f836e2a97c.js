;(function(){if(Object.hasOwn(K,"MPM02CamesV1")||Object.hasOwn(window,"MPM02CamesV1"))throw Error("Expanded namespace occupied: "+"MPM02CamesV1");})();
/* M02.011 | Original extension for Three.js r160; cam axis +Z, follower +Y. */
(function(root){'use strict';
const TAU=2*Math.PI,PI=Math.PI,RAD=PI/180,mod=(a,b)=>((a%b)+b)%b;
const tipos=['excentrico','harmonico','cicloidal'];
function num(v,def,min,max,key){v=v??def;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new RangeError(key+' fora dos limites');return v;}
function dims(o={}){const tipo=o.tipo??'cicloidal';if(!tipos.includes(tipo))throw RangeError('tipo');const base=num(o.raioBase,.045,.025,.15,'raioBase'),curso=num(o.curso,base*.4,.001,base*.65,'curso'),rolete=num(o.raioRolete,base*.2,base*.09,base*.28,'raioRolete'),largura=num(o.largura,base*.28,base*.15,base*.5,'largura'),eixo=base*.19;
const d={tipo,base,curso,rolete,largura,eixo,escala:num(o.escala,1,.001,100,'escala'),rpm:num(o.rpm,24,0,180,'rpm'),hMin:base+rolete,hMax:base+rolete+curso};
let press=0,curv=Infinity;for(let i=0;i<1440;i++){const c=contato(TAU*i/1440,d);press=Math.max(press,Math.abs(c.pressao));curv=Math.min(curv,c.curvaturaPositiva);}
if(press>40*RAD||curv<=rolete*1.03)throw RangeError('perfil inválido: ângulo de pressão ou risco de rebaixo; diminua curso/rolete ou aumente raioBase');return Object.freeze({...d,pressaoMax:press/RAD,raioCurvaturaMin:curv});}
// Lift and first/second derivatives w.r.t. cam angle (radians). C2 cycloidal law.
function lei(theta,d){const a=mod(theta,TAU),H=d.curso;let h,v=0,acc=0,fase;
if(d.tipo==='excentrico'){const e=H/2,A=d.hMin+e,s=Math.sin(a),c=Math.cos(a),q=Math.sqrt(A*A-e*e*s*s);h=-e*c+q;v=e*s-e*e*s*c/q;acc=e*c-e*e*Math.cos(2*a)/q-e**4*s*s*c*c/q**3;fase=a<PI?'subida':'retorno';}
else if(d.tipo==='harmonico'){h=d.hMin+H*(1-Math.cos(a))/2;v=H*Math.sin(a)/2;acc=H*Math.cos(a)/2;fase=a<PI?'subida':'retorno';}
else{const B=TAU/3;if(a<B||a>=PI&&a<PI+B){const up=a<B,u=(a-(up?0:PI))/B,k=up?1:-1;h=d.hMin+(up?0:H)+k*H*(u-Math.sin(TAU*u)/TAU);v=k*H*(1-Math.cos(TAU*u))/B;acc=k*H*TAU*Math.sin(TAU*u)/(B*B);fase=up?'subida':'retorno';}else{h=d.hMin+(a<PI?H:0);fase=a<PI?'permanenciaAlta':'permanenciaBaixa';}}
return {h,v,acc,fase};}
// Pitch curve in cam coordinates; offset inward by radius along exterior normal.
function contato(theta,d){const {h,v,acc,fase}=lei(theta,d),c=Math.cos(theta),s=Math.sin(theta),norm=Math.hypot(h,v),nx=-v/norm,ny=h/norm;const wx=-d.rolete*nx,wy=h-d.rolete*ny;const denom=h*h+2*v*v-h*acc;
return {h,v,acc,fase,pressao:Math.atan2(-v,h),normal:[nx,ny],mundo:[wx,wy],perfil:[wx*c+wy*s,-wx*s+wy*c],primitiva:[h*s,h*c],curvaturaPositiva:denom>0?norm**3/denom:Infinity};}
function perfil(d,n=720){num(n,720,120,2880,'amostras');if(!Number.isInteger(n))throw RangeError('amostras');return Array.from({length:n},(_,i)=>contato(TAU*i/n,d).perfil);}
// Spin of follower roller with ideal no-slip contact: dψ/dθ = 1 - hypot(h,h')/r.
const cache=new WeakMap();function tabela(d){if(cache.has(d))return cache.get(d);const N=1440,step=TAU/N,arr=[0],rate=a=>{const l=lei(a,d);return 1-Math.hypot(l.h,l.v)/d.rolete;};let sum=0;for(let i=0;i<N;i++){const x=i*step;sum+=step*(rate(x)+4*rate(x+step/2)+rate(x+step))/6;arr.push(sum);}const v={N,step,arr,sum};cache.set(d,v);return v;}
function giroRolete(theta,d){const {N,step,arr,sum}=tabela(d),cycles=Math.floor(theta/TAU),a=mod(theta,TAU),u=a/step,i=Math.min(N-1,Math.floor(u));return cycles*sum+arr[i]+(arr[i+1]-arr[i])*(u-i);}
function cinematica(t,d,f={}){t=num(t,0,-1e6,1e6,'tempo');const estado=f.estado??'normal';if(!['normal','travado','desacoplado'].includes(estado))throw RangeError('estado');const rpm=num(f.rpm,d.rpm,0,180,'rpm'),dir=num(f.direcao,1,-1,1,'direcao');if(Math.abs(dir)!==1)throw RangeError('direcao');const manual=f.angulo!=null&&estado!=='travado',theta=estado==='travado'?num(f.anguloTravado,0,-1e8,1e8,'anguloTravado')*RAD:manual?num(f.angulo,0,-1e8,1e8,'angulo')*RAD:dir*rpm*TAU/60*t+num(f.fase,0,-1e8,1e8,'fase')*RAD;const c=contato(theta,d),w=estado==='travado'||manual?0:dir*rpm*TAU/60,livre=estado==='desacoplado',h=livre?d.hMax+d.base*.32:c.h;
return Object.freeze({estado,theta,angulo:theta/RAD,h,deslocamento:h-d.hMin,velocidade:livre||manual?null:c.v*w,aceleracao:livre||manual?null:c.acc*w*w,pressao:livre?null:c.pressao/RAD,fase:livre?'semContato':c.fase,contato:livre?null:c.mundo,normal:livre?null:c.normal,rolete:livre?0:giroRolete(theta,d),rpmEfetiva:manual?null:w*60/TAU});}
function criar(o={}){const T=root.THREE;if(!T)throw Error('Three.js necessário');const d=dims(o),b=d.base,r=d.rolete,w=d.largura,g=new T.Group();g.name='M02.011_'+d.tipo;g.scale.setScalar(d.escala);
const pecas={},mats={},geos=new Set(),owned=new Set(),C={aco:0xbac8cc,verde:0x5d8979,escuro:0x43575c,bronze:0xc39a60,ambar:0xe9b454,perfil:0x789e90,...o.cores};
function group(id){const q=new T.Group();q.name=id;g.add(q);pecas[id]=q;mats[id]=[];return q;}
function mat(id,color,metal=.45){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:.41,emissive:0});mats[id].push(m);owned.add(m);return m;}
function mesh(id,geo,ma,x=0,y=0,z=0){geos.add(geo);const p=new T.Mesh(geo,ma);p.position.set(x,y,z);p.castShadow=p.receiveShadow=true;pecas[id].add(p);return p;}
function cyl(id,rad,len,ma,x=0,y=0,z=0,axis='z',seg=48){const p=mesh(id,new T.CylinderGeometry(rad,rad,len,seg),ma,x,y,z);if(axis==='z')p.rotation.x=PI/2;return p;}
function box(id,a,h,c,ma,x,y,z){return mesh(id,new T.BoxGeometry(a,h,c),ma,x,y,z);}
function hole(shape,x,y,rad){const p=new T.Path();p.absarc(x,y,rad,0,TAU,true);shape.holes.push(p);}
function shapePoly(ps){const s=new T.Shape();ps.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;}
function extrude(id,s,depth,ma,x=0,y=0,z=0,bevel=0){const geo=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:32});geo.translate(0,0,-(depth-2*bevel)/2);return mesh(id,geo,ma,x,y,z);}
function ring(id,outer,inner,depth,ma,x=0,y=0,z=0,axis='z'){const s=new T.Shape();s.absarc(0,0,outer,0,TAU,false);hole(s,0,0,inner);const p=extrude(id,s,depth,ma,x,y,z);if(axis==='y')p.rotation.x=-PI/2;return p;}
function line(id,pts,color,loop=false){const geo=new T.BufferGeometry().setFromPoints(pts.map(p=>new T.Vector3(...p)));geos.add(geo);const ma=new T.LineBasicMaterial({color,depthTest:false});owned.add(ma);const q=new (loop?T.LineLoop:T.Line)(geo,ma);q.renderOrder=5;pecas[id].add(q);return q;}
['came','eixo','seguidor','rolete','pino','guia','suporte','primitiva','marcadores'].forEach(group);
const cam=mat('came',C.perfil,.52),camEdge=mat('came',C.aco,.6),shaft=mat('eixo',C.aco,.7),fol=mat('seguidor',C.aco,.65),folGreen=mat('seguidor',C.verde),rol=mat('rolete',C.aco,.7),br=mat('rolete',C.bronze,.55),pin=mat('pino',C.aco,.65),guide=mat('guia',C.verde),guideBronze=mat('guia',C.bronze,.55),support=mat('suporte',C.escuro),foot=mat('suporte',C.verde);
const outline=shapePoly(perfil(d));hole(outline,0,0,d.eixo*1.05);extrude('came',outline,w,cam,0,0,0,0);ring('came',d.eixo*1.65,d.eixo*1.05,w*.37,camEdge,0,0,w*.68);cyl('came',b*.045,w*.035,mat('came',C.ambar,.12),0,-b*.67,w*.52);
cyl('eixo',d.eixo,w+1.1*b,shaft,0,0,-b*.16);cyl('eixo',d.eixo*1.18,b*.055,shaft,0,0,w*.5+b*.36,6);
// Roller inside fork cheeks: cheek plates are beyond axial roller faces.
const rr=r*.32,rolW=w*.92,cheek=w*.24,zCheek=rolW*.625+cheek*.7,stemR=r*.44;
ring('rolete',r,rr*1.05,rolW,rol);ring('rolete',r*.57,rr*1.05,rolW*.13,br,0,0,rolW*.56);ring('rolete',r*.57,rr*1.05,rolW*.13,br,0,0,-rolW*.56);cyl('rolete',r*.10,w*.025,mat('rolete',C.ambar,.1),r*.77,0,rolW*.51);
const cheekShape=()=>{const s=new T.Shape(),x=r*.76; s.moveTo(-x,r*1.65);s.lineTo(-x,0);s.absarc(0,0,x,PI,TAU,false);s.lineTo(x,r*1.65);s.closePath();hole(s,0,0,rr*1.08);return s;};
for(const z of [-zCheek,zCheek])extrude('seguidor',cheekShape(),cheek,folGreen,0,0,z);
box('seguidor',r*1.5,r*.5,2*zCheek+cheek,folGreen,0,r*1.7,0);
const gy=d.hMax+r*2.5+b*.34,gh=b*.36,stemEnd=gy+gh*.5-d.hMin+b*.32; // stem remains through guide at all allowed heights incl disengaged
cyl('seguidor',stemR,stemEnd-r*1.9,fol,0,(stemEnd+r*1.9)/2,0,'y');cyl('seguidor',stemR*1.55,b*.07,folGreen,0,stemEnd,0,'y');
cyl('pino',rr,2*zCheek+cheek*1.3,pin);cyl('pino',rr*1.5,cheek*.42,mat('pino',C.bronze),0,0,zCheek+cheek*.67);cyl('pino',rr*1.24,cheek*.30,pin,0,0,-zCheek-cheek*.67);
ring('guia',r*1.42,stemR*1.11,gh,guide,0,gy,0,'y');for(const sign of [-1,1])ring('guia',r*1.50,stemR*1.10,b*.052,guideBronze,0,gy+sign*gh*.52,0,'y');
const back=-w*.5-b*.48,baseY=-b-d.curso-b*.23;
box('suporte',b*2.8,b*.12,b*1.85,foot,0,baseY-b*.06,-b*.10);
for(const sign of [-1,1]){box('suporte',b*.25,gy-baseY,b*.22,support,sign*b*.62,(gy+baseY)/2,back);box('suporte',b*.42,b*.22,b*.25,foot,sign*b*.48,0,back);}box('suporte',b*1.49,b*.26,b*.22,support,0,gy,back);
ring('suporte',d.eixo*1.95,d.eixo*1.08,b*.25,foot,0,0,back);box('suporte',r*2.5,gh*.64,Math.abs(back),support,0,gy,back*.5-r*.72); // rear guide bracket, terminates behind stem
for(const x of [-b*1.12,b*1.12])for(const z of [-b*.67,b*.46])cyl('suporte',b*.075,b*.045,mat('suporte',C.aco,.7),x,baseY+b*.022,z,'y',6);
line('primitiva',Array.from({length:360},(_,i)=>[...contato(i*TAU/360,d).primitiva,w*.6]),C.ambar,true);
const mark=mat('marcadores',C.ambar,.12);for(const id of ['centroRolete','contato']){const m=mesh('marcadores',new T.SphereGeometry(b*.041,16,12),mark);m.name=id;}
const normalLine=line('marcadores',[[0,0,0],[0,0,0]],C.ambar);normalLine.name='normal';
let disposed=false,last,points={};const arr=v=>v==null?[]:Array.isArray(v)?v:[v];
function atualizar(t,f={}){if(disposed)throw Error('objeto descartado');const s=cinematica(t,d,f),ex=num(f.explodir,0,0,1,'explodir'),vista=f.vista??'montado',iso=arr(f.isolar),hi=arr(f.destaque);if(!['montado','transparente','isolado'].includes(vista))throw RangeError('vista');for(const id of [...iso,...hi])if(!pecas[id])throw RangeError('peça desconhecida '+id);
const shift=b*ex;pecas.came.rotation.z=s.theta;pecas.came.position.z=shift;pecas.eixo.rotation.z=s.theta;pecas.eixo.position.z=-shift*.75;pecas.primitiva.rotation.z=s.theta;pecas.primitiva.position.z=shift;pecas.seguidor.position.set(0,s.h,shift*2.4);pecas.rolete.position.set(0,s.h,shift*3.6);pecas.rolete.rotation.z=s.rolete;pecas.pino.position.set(0,s.h,shift*4.8);pecas.guia.position.z=-shift*.4;
for(const [id,p] of Object.entries(pecas)){const overlay=id==='primitiva'||id==='marcadores';let vis=overlay?!!f[id]:true;if(vista==='isolado'&&!iso.length&&!overlay)vis=['came','rolete','seguidor','pino'].includes(id);p.visible=iso.length?iso.includes(id)&&(!overlay||vis):vis;for(const m of mats[id]){const tr=vista==='transparente'&&['came','guia','suporte','seguidor'].includes(id);m.transparent=tr;m.opacity=tr?.28:1;m.depthWrite=!tr;m.emissive.setHex(hi.includes(id)?0xe6a851:0);m.emissiveIntensity=hi.includes(id)?.32:0;}}
const real=!!s.contato&&ex===0,cz=w*.64;points={pivo:[0,0,shift],centroRolete:[0,s.h,shift*3.6],extremidade:[0,s.h+stemEnd,shift*2.4],apoio:[0,baseY-b*.12,-b*.1],guia:[0,gy,-shift*.4],...(real?{contato:[...s.contato,0]}:{})};
pecas.marcadores.children[0].position.set(0,s.h,cz+shift*3.6);pecas.marcadores.children[1].visible=real;normalLine.visible=real;if(real){const [x,y]=s.contato;pecas.marcadores.children[1].position.set(x,y,cz);const a=normalLine.geometry.attributes.position;a.setXYZ(0,x,y,cz);a.setXYZ(1,x+s.normal[0]*r*2.6,y+s.normal[1]*r*2.6,cz);a.needsUpdate=true;normalLine.geometry.computeBoundingSphere();}else{pecas.marcadores.children[1].position.set(0,0,0);const a=normalLine.geometry.attributes.position;a.setXYZ(0,0,0,0);a.setXYZ(1,0,0,0);a.needsUpdate=true;normalLine.geometry.computeBoundingSphere();}
last=s;return s;}
function ponto(id){if(!points[id])throw RangeError('ponto indisponível: '+id);g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());owned.forEach(x=>x.dispose());}
atualizar(0);return {g,pecas,dimensoes:d,atualizar,ponto,descartar,get pontos(){return Object.fromEntries(Object.entries(points).map(([id,p])=>[id,p.slice()]));},get estado(){return last;}};}
const api={criar,criarExcentrico:o=>criar({...o,tipo:'excentrico'}),criarHarmonico:o=>criar({...o,tipo:'harmonico'}),criarCicloidal:o=>criar({...o,tipo:'cicloidal'}),dimensoes:dims,lei,contato,perfil,giroRolete,cinematica};
if(typeof module==='object'&&module.exports)module.exports=api;else{if(!root.K||!root.THREE)throw Error('carregue K e THREE primeiro');if('MPM02CamesV1'in root.K)throw Error('namespace já registrado');root.K.MPM02CamesV1=api;}
})(typeof window==='undefined'?globalThis:window);

;
;(function(){if(typeof K["MPM02CamesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CamesV1",false);

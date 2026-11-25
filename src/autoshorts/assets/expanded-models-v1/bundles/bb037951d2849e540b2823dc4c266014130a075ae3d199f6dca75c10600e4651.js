;(function(){if(Object.hasOwn(K,"MPM02CombustaoV1")||Object.hasOwn(window,"MPM02CombustaoV1"))throw Error("Expanded namespace occupied: "+"MPM02CombustaoV1");})();
/* M02.059 — motor Otto didático. SI, Y vertical, eixo Z. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,mod=(x,n)=>((x%n)+n)%n;
const num=(v,d,a,b,k)=>{v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k);return v;};
const pick=(v,d,a,k)=>{v=v??d;if(!a.includes(v))throw RangeError(k);return v;};
const tipos=['monocilindrico','quatroCilindros'],falhas=['normal','semIgnicao','travado'];
function modelo(o={}){const tipo=pick(o.tipo,'monocilindrico',tipos,'tipo'),r=num(o.raioManivela,.043,.015,.08,'raio'),L=num(o.comprimentoBiela,3.4*r,3*r,5*r,'biela'),b=num(o.diametro,2*r,1.6*r,3*r,'diametro')/2,A=PI*b*b,curso=2*r,Vd=A*curso,rc=num(o.compressao,10,6,14,'compressao'),Vc=Vd/(rc-1);return Object.freeze({tipo,n:tipo==='monocilindrico'?1:4,r,L,b,A,curso,Vd,Vc,rc,escala:num(o.escala,1,.01,100,'escala'),passo:2.85*b,largura:3.3*b,altura:L+2.7*r,profundidade:(tipo==='monocilindrico'?1:4)*2.85*b});}
// Mesmo mecanismo biela-manivela de M02.012, sem dependência externa.
function pose(q,d){const {r,L}=d,x=r*Math.sin(q),y=r*Math.cos(q),h=Math.sqrt(L*L-x*x),yp=y+h,dy=-r*Math.sin(q)-r*r*Math.sin(q)*Math.cos(q)/h;return {x,y,yp,dy,anguloBiela:Math.atan2(x,h)};}
function simular(t,f={},d=modelo()){num(t,0,-1e6,1e6,'tempo');const falha=pick(f.falha,'normal',falhas,'falha'),rpm=num(f.rpm,60,0,8000,'rpm'),dir=pick(f.direcao,1,[1,-1],'direcao'),theta=falha==='travado'?num(f.anguloTravado,0,-1e8,1e8,'anguloTravado')*PI/180:f.angulo!=null?num(f.angulo,0,-1e8,1e8,'angulo')*PI/180:dir*rpm*TAU/60*t,ign=num(f.cilindroFalha,1,1,d.n,'cilindroFalha');if(!Number.isInteger(ign))throw RangeError('cilindroFalha');const pa=num(f.pressaoAdmissao,95000,20000,200000,'pressao'),pe=num(f.pressaoEscape,105000,20000,250000,'escape'),k=num(f.expoente,1.32,1.05,1.7,'expoente'),ratio=num(f.razaoPressao,2.5,1,5,'razaoPressao'),Vmax=d.Vc+d.Vd,p2=pa*d.rc**k;const offsets=d.n===1?[0]:[0,3*PI,PI,2*PI];const integral=(c,a,b)=>c*(b**(1-k)-a**(1-k))/(1-k);const cilindros=offsets.map((offset,j)=>{const q=mod(theta-offset,2*TAU),stage=Math.min(3,Math.floor(q/PI)),p=pose(q,d),V=d.Vc+d.A*(d.L+d.r-p.yp),fire=!(falha==='semIgnicao'&&ign===j+1),p3=p2*(fire?ratio:1),pressure=[pa,p2*(d.Vc/V)**k,p3*(d.Vc/V)**k,pe][stage],lift=.24*d.r*Math.sin(q%PI)**2,work=(pa-pe)*d.Vd+integral(p2*d.Vc**k,Vmax,d.Vc)+integral(p3*d.Vc**k,d.Vc,Vmax),dv=-d.A*p.dy;return {id:j+1,fase:q*180/PI,tempo:['admissao','compressao','expansao','escape'][stage],...p,volume:V,pressao:pressure,admissao:stage===0?lift:0,escape:stage===3?lift:0,ignicao:fire&&stage===2&&q-TAU<.12,combustao:fire,torqueInstantaneo:(pressure-101325)*dv,trabalhoCiclo:work};});const trabalho=cilindros.reduce((a,b)=>a+b.trabalhoCiclo,0),torque=trabalho/(2*TAU),rpmEfetiva=falha==='travado'?0:f.angulo!=null?null:rpm*dir;return {tipo:d.tipo,tempo:t,angulo:theta*180/PI,theta,falha,rpmEfetiva,cilindros,torqueMedioIndicado:torque,potenciaIndicada:rpmEfetiva===null||dir<0?null:torque*rpmEfetiva*TAU/60,cilindrada:d.Vd*d.n,ordemIgnicao:d.n===1?[1]:[1,3,4,2]};}
const core={modelo,pose,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02CombustaoV1)return;
function criar(o={}){const d=modelo(o),{r,L,b}=d,g=new T.Group(),pecas={},meta={},pontos={centro:[0,L/2,0],camera:[4*b,L,7*b]},portas={},geos=new Set(),mats=new Set(),units=[];let last,disposed=false;g.name='M02.059 '+d.tipo;g.scale.setScalar(d.escala);const C={steel:0xb8cbd1,green:0x729b85,dark:0x405851,copper:0xc6915d,cream:0xe5d9b7,blue:0x7cbbd3,red:0xc77962};const vec=a=>new T.Vector3(...a);
function part(id,base,ex,cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={base,ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0],metal=.25){const mat=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.48,side:T.DoubleSide}),m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();m.castShadow=m.receiveShadow=true;p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,s,c,a)=>mesh(p,new T.BoxGeometry(...s),c,a),cyl=(p,R,h,c,a,axis='y')=>{const m=mesh(p,new T.CylinderGeometry(R,R,h,36),c,a);if(axis==='z')m.rotation.x=PI/2;return m;};
function ring(p,R,inner,h,c,a,axis='z'){const s=new T.Shape();s.absarc(0,0,R,0,TAU,false);const hole=new T.Path();hole.absarc(0,0,inner,0,TAU,true);s.holes.push(hole);const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:32});geo.translate(0,0,-h/2);const m=mesh(p,geo,c,a);if(axis==='y')m.rotation.x=-PI/2;return m;}
const z0=-(d.n-1)*d.passo/2,top=L+r+.32*b+d.Vc/d.A,low=L-r-.65*b,headY=top+.33*b;
const base=part('base',[0,-1.35*r,0],[0,-r,0]);box(base,[3.2*b,.26*r,d.n*d.passo+.5*b],C.green,[0,0,0]);
const shaft=part('eixo',[0,0,0],[0,0,-2*b]);cyl(shaft,.29*r,d.n*d.passo+1.2*b,C.steel,[0,0,0],'z');
const fly=part('volante',[0,0,z0-1.6*b],[0,0,-2*b]);cyl(fly,1.18*r,.22*r,C.dark,[0,0,0],'z');cyl(fly,.4*r,.32*r,C.steel,[0,0,0],'z');box(fly,[.15*r,.38*r,.25*r],C.copper,[0,.83*r,0]);
const cam=part('comando',[1.5*b,headY+.48*b,0],[0,b,0]);cyl(cam,.12*b,d.n*d.passo,C.steel,[0,0,0],'z');
for(let j=0;j<d.n;j++){const id=j+1,z=z0+j*d.passo,pre=(s)=>s+id;
const crank=part(pre('manivela'),[0,0,z],[0,-.5*r,-b]);for(const zz of [-.55*b,.55*b]){const m=box(crank,[.65*r,1.65*r,.22*b],C.dark,[0,.25*r,zz]);m.rotation.z=0;cyl(crank,.43*r,.24*b,C.steel,[0,r,zz],'z');}cyl(crank,.24*r,b*1.1,C.steel,[0,r,0],'z');
const rod=part(pre('biela'),[0,0,z],[0,0,1.15*b]);box(rod,[.25*r,L-.72*r,.31*b],C.steel,[0,L/2,0]);ring(rod,.43*r,.25*r,.36*b,C.steel,[0,0,0]);ring(rod,.32*r,.16*r,.36*b,C.steel,[0,L,0]);
const piston=part(pre('pistao'),[0,0,z],[0,b,1.4*b]);cyl(piston,.97*b,.64*b,C.steel,[0,0,0]);for(const yy of [.22*b,.10*b])ring(piston,.99*b,.96*b,.035*b,C.dark,[0,yy,0],'y');cyl(piston,.16*r,1.6*b,C.steel,[0,0,0],'z');
for(const front of [false,true]){const p=part(pre(front?'camisaFrontal':'camisaTraseira'),[0,0,z],[0,0,(front?1:-1)*1.3*b],front);const cy=(top+low)/2,h=top-low;mesh(p,new T.CylinderGeometry(1.10*b,1.10*b,h,32,1,true,front?-PI/2:PI/2,PI),C.green,[0,cy,0]);mesh(p,new T.CylinderGeometry(b,b,h,32,1,true,front?-PI/2:PI/2,PI),C.steel,[0,cy,0]);for(const yy of [low,top]){const a=front?0:PI,s=new T.Shape();s.moveTo(1.1*b*Math.cos(a),1.1*b*Math.sin(a));s.absarc(0,0,1.1*b,a,a+PI,false);s.lineTo(b*Math.cos(a+PI),b*Math.sin(a+PI));s.absarc(0,0,b,a+PI,a,true);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:.06*b,bevelEnabled:false,curveSegments:24});const m=mesh(p,geo,C.steel,[0,yy,0]);m.rotation.x=PI/2;}}
const head=part(pre('cabecote'),[0,headY,z],[0,1.4*b,0],true);box(head,[2.65*b,.54*b,2.25*b],C.green,[0,0,0]);
const valves=[];for(const [idx,name] of ['admissao','escape'].entries()){const xx=(idx?1:-1)*.53*b,p=part(pre(name),[xx,top+.16*b,z],[idx?b:-b,b,0]);cyl(p,.26*b,.09*b,idx?C.red:C.blue,[0,0,0]);cyl(p,.07*b,.87*b,C.steel,[0,.43*b,0]);for(let k=0;k<6;k++){const m=mesh(p,new T.TorusGeometry(.13*b,.017*b,8,24),C.steel,[0,.41*b+k*.055*b,0]);m.rotation.x=PI/2;}valves.push(p);const pipe=part(pre('duto'+name),[xx,top+.27*b,z],[idx?1.4*b:-1.4*b,.5*b,0]);const m=cyl(pipe,.18*b,.65*b,idx?C.red:C.blue,[(idx?1:-1)*.48*b,0,0]);m.rotation.z=PI/2;const point=pre(name)+'Porta';pontos[point]=[(idx?1:-1)*.805*b,0,0];portas[point]={parte:pre('duto'+name),normal:[idx?1:-1,0,0],tipo:'fluido'};}
const spark=part(pre('vela'),[0,top+.27*b,z],[0,1.7*b,0]);cyl(spark,.11*b,.46*b,C.cream,[0,.24*b,0]);cyl(spark,.065*b,.2*b,C.steel,[0,-.05*b,0]);const flash=mesh(spark,new T.SphereGeometry(.105*b,16,12),0xf2be65,[0,-.18*b,0]);flash.material.emissive.set(0xf3a63f);
const gas=part(pre('gas'),[0,0,z],[0,0,0]);const glow=cyl(gas,.88*b,1,C.red,[0,0,0]);glow.material.transparent=true;glow.material.opacity=.24;glow.material.depthWrite=false;
for(const off of [-.37*b,.37*b]){const l=mesh(cam,new T.SphereGeometry(.22*b,16,12),C.dark,[.12*b,0,z+off]);l.scale.set(1.5,.7,.65);}
units.push({id,crank,rod,piston,valves,flash,glow,gas});}
pontos.eixoSaida=[0,0,.5*d.n*d.passo+.6*b];portas.eixoSaida={parte:'eixo',normal:[0,0,1],tipo:'mecanica'};
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(k=>!meta[k].cover).forEach(k=>iso.add(k));for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].base).addScaledVector(vec(meta[id].ex),ex);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf3cf8d),.65);const gas=id.startsWith('gas');ma.opacity=gas?.24:meta[id].cover&&view==='transparente'?.16:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}
shaft.rotation.z=fly.rotation.z=-st.theta;cam.rotation.z=-st.theta/2;
for(const u of units){const s=st.cilindros[u.id-1];u.crank.rotation.z=-s.fase*PI/180;u.rod.position.x+=s.x;u.rod.position.y+=s.y;u.rod.rotation.z=s.anguloBiela;u.piston.position.y+=s.yp;u.valves[0].position.y-=s.admissao;u.valves[1].position.y-=s.escape;u.flash.visible=s.ignicao&&f.marcadores!==false;const h=Math.max(.015*b,top-(s.yp+.32*b));u.glow.scale.y=h;u.glow.position.y=top-h/2;u.glow.material.color.set(s.tempo==='admissao'?C.blue:s.tempo==='compressao'?C.copper:s.combustao&&s.tempo==='expansao'?0xf0a35c:C.dark);u.gas.visible=u.gas.visible&&view!=='montado'&&f.marcadores!==false&&ex<.05;}
for(const [id,p] of Object.entries(pecas)){for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}}last=st;return st;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02CombustaoV1={...core,versao:'1.0.0',criar,criarMonocilindrico:o=>criar({...o,tipo:'monocilindrico'}),criarQuatroCilindros:o=>criar({...o,tipo:'quatroCilindros'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02CombustaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CombustaoV1",false);

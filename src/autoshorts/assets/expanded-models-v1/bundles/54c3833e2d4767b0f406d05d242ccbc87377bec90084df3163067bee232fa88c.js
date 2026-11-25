;(function(){if(Object.hasOwn(K,"MPM02VaporV1")||Object.hasOwn(window,"MPM02VaporV1"))throw Error("Expanded namespace occupied: "+"MPM02VaporV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,mod=(x,m)=>((x%m)+m)%m;
function num(x,d,lo,hi,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<lo||x>hi)throw RangeError(k);return x;}
function pick(x,d,arr,k){x=x===undefined?d:x;if(!arr.includes(x))throw RangeError(k);return x;}
const tipos=['simples','dupla'],falhas=['normal','semVapor','valvulaTravada','travado'];
function modelo(o={}){const tipo=pick(o.tipo,'dupla',tipos,'tipo'),r=num(o.raio,.035,.005,.25,'raio'),L=r*num(o.razaoBiela,4,2,8,'razaoBiela'),b=num(o.diametro,.08,.02,.4,'diametro')/2,rod=.16*b,A=PI*b*b,Ar=A-PI*rod*rod,Vc=2*r*A*num(o.folga,.08,.03,.3,'folga');return {tipo,r,L,b,rod,A,Ar,Vc,Vcr:Vc*Ar/A,escala:num(o.escala,1,.001,100,'escala')};}
function pose(q,d=modelo()){const {r,L}=d,x=r*Math.sin(q),y=r*Math.cos(q),h=Math.sqrt(L*L-x*x),yp=y+h,dy=-r*Math.sin(q)-x*r*Math.cos(q)/h;return {x,y,yp,dy,anguloBiela:Math.atan2(x,h)};}
function ciclo(Vmin,Vd,cut,pa,pe,k){const Vmax=Vmin+Vd,Ve=Vmin+cut*Vd;const integral=pa*Ve**k*(Vmax**(1-k)-Ve**(1-k))/(1-k);return pa*(Ve-Vmin)+integral-pe*Vd;}
function simular(t,f={},d=modelo()){num(t,0,-1e6,1e6,'tempo');const falha=pick(f.falha,'normal',falhas,'falha'),dir=pick(f.direcao,1,[1,-1],'direcao'),rpm=num(f.rpm,30,0,3000,'rpm'),q=falha==='travado'?num(f.anguloTravado,0,-1e8,1e8,'anguloTravado')*PI/180:f.angulo!==undefined?num(f.angulo,0,-1e8,1e8,'angulo')*PI/180:dir*rpm*TAU*t/60;const pa0=num(f.pressaoVapor,400000,20000,2e6,'pressaoVapor'),pe=num(f.pressaoEscape,100000,10000,500000,'pressaoEscape'),cut=num(f.corteAdmissao,.45,.1,1,'corteAdmissao'),k=num(f.expoente,1.2,1.01,1.7,'expoente');if(pa0<pe)throw RangeError('pressaoVapor < escape');const enabled=falha!=='semVapor'&&falha!=='valvulaTravada',pa=enabled?pa0:pe,ph=mod(dir*q,TAU),p=pose(q,d),dx=d.L+d.r-p.yp,stroke=2*d.r;
function chamber(id,V,Vmin,Vd,drive){const frac=Math.max(0,Math.min(1,(V-Vmin)/Vd));if(!enabled||!drive)return {id,volume:V,pressao:pe,estado:'escape',fracao:frac};const ve=Vmin+cut*Vd;return {id,volume:V,pressao:frac<=cut?pa:pa*(ve/V)**k,estado:frac<=cut?'admissao':'expansao',fracao:frac};}
const top=chamber('superior',d.Vc+d.A*dx,d.Vc,stroke*d.A,ph<PI),bottom=chamber('inferior',d.Vcr+d.Ar*(stroke-dx),d.Vcr,stroke*d.Ar,d.tipo==='dupla'&&ph>=PI);const work=enabled?ciclo(d.Vc,stroke*d.A,cut,pa,pe,k)+(d.tipo==='dupla'?ciclo(d.Vcr,stroke*d.Ar,cut,pa,pe,k):0):0;const torque=((-d.A*(top.pressao-pe)+d.Ar*(bottom.pressao-pe))*p.dy);const effective=falha==='travado'?0:f.angulo!==undefined?null:dir*rpm;return {tipo:d.tipo,falha,theta:q,angulo:q*180/PI,fase:ph*180/PI,...p,superior:top,inferior:bottom,distribuidor:enabled?Math.cos(ph):0,trabalhoCiclo:work,torqueInstantaneo:torque||0,torqueMedioIndicado:dir*work/TAU||0,rpmEfetiva:effective,potenciaIndicada:effective===null?null:work*Math.abs(effective)/60};}
const core={modelo,pose,ciclo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02VaporV1)return;
function criar(o={}){const d=modelo(o),{r,L,b}=d,g=new T.Group(),pecas={},meta={},pontos={centro:[0,L,0],camera:[8*b,L+4*b,10*b]},portas={},geos=new Set(),mats=new Set();let last,disposed=false;g.name='M02.060 '+d.tipo;g.scale.setScalar(d.escala);const C={steel:0xb8cbd1,green:0x719986,dark:0x405851,brass:0xc69b62,cream:0xe6dabc,blue:0x83bfd4,red:0xd99a69},vec=a=>new T.Vector3(...a);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={base,ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,metalness:.28,roughness:.48,side:T.DoubleSide}),m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();m.castShadow=m.receiveShadow=true;p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,s,c,a)=>mesh(p,new T.BoxGeometry(...s),c,a),cyl=(p,R,h,c,a,axis='y')=>{const m=mesh(p,new T.CylinderGeometry(R,R,h,32),c,a);if(axis==='z')m.rotation.x=PI/2;if(axis==='x')m.rotation.z=PI/2;return m;};
function ring(p,R,inner,h,c,a){const s=new T.Shape();s.absarc(0,0,R,0,TAU,false);const hole=new T.Path();hole.absarc(0,0,inner,0,TAU,true);s.holes.push(hole);const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:32});geo.translate(0,0,-h/2);return mesh(p,geo,c,a);}
const extension=3*b,thick=.36*b,lo=L-r+extension-thick/2-d.Vc/d.A,hi=L+r+extension+thick/2+d.Vc/d.A,mid=(lo+hi)/2,h=hi-lo;
const base=part('base',[0,-1.5*r,0],[0,-2*b,0]);box(base,[5*b,.35*b,4.4*b],C.green,[0,0,0]);
const frame=part('estrutura',[0,0,0],[-2*b,0,0]);for(const x of [-1.35*b,1.35*b]){box(frame,[.32*b,lo+r, .5*b],C.green,[x,(lo-r)/2,-.85*b]);box(frame,[.55*b,.55*b,.9*b],C.dark,[x,-.1*b,0]);}box(frame,[3.1*b,.25*b,2.2*b],C.green,[0,lo-.35*b,0]);
const shaft=part('eixo',[0,0,0],[0,0,-2*b]);cyl(shaft,.3*r,4.8*b,C.steel,[0,0,0],'z');
const fly=part('volante',[0,0,-1.9*b],[0,0,-2*b]);ring(fly,1.55*r,1.25*r,.27*r,C.green,[0,0,0]);cyl(fly,.4*r,.45*r,C.steel,[0,0,0],'z');for(let j=0;j<6;j++){const a=j*TAU/6,m=box(fly,[.19*r,1.1*r,.19*r],C.green,[.75*r*Math.sin(a),.75*r*Math.cos(a),0]);m.rotation.z=-a;}
const crank=part('manivela',[0,0,0],[0,0,b]);for(const z of [-.5*b,.5*b]){box(crank,[.65*r,1.5*r,.2*b],C.dark,[0,.25*r,z]);cyl(crank,.36*r,.24*b,C.steel,[0,r,z],'z');}cyl(crank,.24*r,b*1.1,C.steel,[0,r,0],'z');
const rod=part('biela',[0,0,0],[0,0,1.4*b]);box(rod,[.24*r,L-.45*r,.25*b],C.steel,[0,L/2,0]);ring(rod,.36*r,.245*r,.31*b,C.brass,[0,0,0]);ring(rod,.29*r,.14*r,.31*b,C.brass,[0,L,0]);
const cross=part('cruzeta',[0,0,0],[0,0,b]);box(cross,[1.2*b,.4*b,.7*b],C.steel,[0,0,0]);cyl(cross,.14*r,.95*b,C.brass,[0,0,0],'z');
const piston=part('pistao',[0,0,0],[0,1.7*b,0]);cyl(piston,.97*b,thick,C.steel,[0,extension,0]);cyl(piston,d.rod,extension,C.steel,[0,extension/2,0]);for(const dy of [-.1*b,.1*b])cyl(piston,.985*b,.04*b,C.dark,[0,extension+dy,0]);
for(const front of [false,true]){const p=part(front?'cilindroFrontal':'cilindroTraseiro',[0,mid,0],[0,0,front?1.75*b:-1.75*b],front);for(const R of [b,1.12*b])mesh(p,new T.CylinderGeometry(R,R,h,32,1,true,front?0:PI,PI),R===b?C.steel:C.green,[0,0,0]);}
const caps=[];for(const [id,y,sign] of [['tampaSuperior',hi,1],['tampaInferior',lo,-1]]){const p=part(id,[0,y,0],[0,sign*1.2*b,0],true);if(sign===1)cyl(p,1.18*b,.22*b,C.green,[0,.11*b,0]);else{const ringMesh=ring(p,1.18*b,d.rod*1.1,.22*b,C.green,[0,-.11*b,0]);ringMesh.rotation.x=PI/2;}for(let j=0;j<8;j++){const a=j*TAU/8;cyl(p,.055*b,.14*b,C.brass,[1.06*b*Math.cos(a),sign*.23*b,1.06*b*Math.sin(a)]);}caps.push(p);}
const chest=part('caixaValvula',[1.72*b,mid,0],[1.4*b,0,0],true);box(chest,[.95*b,h,.94*b],C.green,[0,0,0]);
const slide=part('valvula',[1.72*b,mid,0],[1.8*b,0,0]);box(slide,[.65*b,.42*h,.62*b],C.brass,[0,0,0]);cyl(slide,.085*b,h*.95,C.steel,[0,0,0]);
const eccentric=part('excentrico',[0,0,.8*b],[0,0,1.3*b]);cyl(eccentric,.48*r,.2*b,C.brass,[.25*r,0,0],'z');
const linkage=part('hasteValvula',[0,0,0],[1.1*b,0,0]);const link=box(linkage,[.09*b,1,.12*b],C.steel,[0,0,0]);
for(const [id,pos,axis,normal,c] of [['entradaVapor',[2.45*b,mid+.22*h,0],'x',[1,0,0],C.red],['escapeVapor',[2.45*b,mid-.22*h,0],'x',[1,0,0],C.blue],['dutoSuperior',[1.37*b,hi-.1*b,0],'x',[1,0,0],C.red],['dutoInferior',[1.37*b,lo+.1*b,0],'x',[1,0,0],C.blue]]){const p=part(id,pos,[1.2*b,0,0]);cyl(p,.18*b,.8*b,c,[0,0,0],axis);if(id.endsWith('Vapor')){pontos[id]=[.4*b,0,0];portas[id]={parte:id,normal,tipo:'fluido'};}}
pontos.eixoSaida=[0,0,2.4*b];portas.eixoSaida={parte:'eixo',normal:[0,0,1],tipo:'mecanica'};
const gases=['vaporSuperior','vaporInferior'].map(id=>{const p=part(id);return {id,p,m:cyl(p,.90*b,1,C.red,[0,0,0])};});
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),v=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),e=num(f.explodir,0,0,1,'explodir'),hiSet=set(f.destaque),iso=set(f.isolar);if(v==='isolado'&&!iso.size)Object.keys(pecas).filter(k=>!meta[k].cover).forEach(k=>iso.add(k));for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].base).addScaledVector(vec(meta[id].ex),e);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&meta[id].cover);p.traverse(m=>{if(!m.isMesh)return;const a=m.material;a.color.copy(m.userData.base);if(hiSet.has(id))a.color.lerp(new T.Color(0xf4cf8c),.65);a.opacity=id.startsWith('vapor')?.22:meta[id].cover&&v==='transparente'?.18:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;});}shaft.rotation.z=fly.rotation.z=crank.rotation.z=-s.theta;eccentric.rotation.z=-s.theta;rod.position.x+=s.x;rod.position.y+=s.y;rod.rotation.z=s.anguloBiela;cross.position.y+=s.yp;piston.position.y+=s.yp;slide.position.y+=s.distribuidor*.17*h;const a=new T.Vector3(.25*r*Math.cos(s.theta),-.25*r*Math.sin(s.theta),.8*b),z=new T.Vector3(1.72*b,mid-.38*h+s.distribuidor*.17*h,0),diff=z.clone().sub(a);link.position.copy(a).addScaledVector(diff,.5);link.scale.y=diff.length();link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());const py=s.yp+extension;for(const [j,u] of gases.entries()){const low=j===0?py+thick/2:lo,high=j===0?hi:py-thick/2,st=j===0?s.superior:s.inferior;u.m.scale.y=Math.max(.0001,high-low);u.m.position.y=(high+low)/2;u.m.material.color.set(st.estado==='admissao'?C.red:st.estado==='expansao'?C.cream:C.blue);u.p.visible=u.p.visible&&v!=='montado'&&f.marcadores!==false&&e<.05;}
for(const [id,p] of Object.entries(pecas))for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02VaporV1={...core,versao:'1.0.0',criar,criarSimples:o=>criar({...o,tipo:'simples'}),criarDupla:o=>criar({...o,tipo:'dupla'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02VaporV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02VaporV1",false);

;(function(){if(Object.hasOwn(K,"MPM02EngrenagensV1")||Object.hasOwn(window,"MPM02EngrenagensV1"))throw Error("Expanded namespace occupied: "+"MPM02EngrenagensV1");})();
/* M02.004 | Three.js r160 | extensão independente, sem efeitos na cena ao carregar. */
(function(){'use strict';
const K=window.K,T=window.THREE,NS='MPM02EngrenagensV1';
if(!K||!T)throw Error('M02.004: carregue THREE e K primeiro');
if(Object.prototype.hasOwnProperty.call(K,NS))throw Error('Namespace já registrado: '+NS);
const TAU=Math.PI*2,ALPHA=Math.PI/9,types=['reta','helicoidal','conica'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function num(v,name,lo=-Infinity,hi=Infinity){if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw RangeError(name+' fora do intervalo ['+lo+','+hi+']');return v;}
function teeth(v){num(v,'dentes',18,80);if(!Number.isInteger(v))throw RangeError('dentes inteiros');return v;}
function vec(v,n){if(!Array.isArray(v)||v.length!==3)throw TypeError(n+' deve ser [x,y,z]');return v.map(x=>num(x,n));}
function dimensoes(op={}){const tipo=op.tipo??'reta';if(!types.includes(tipo))throw RangeError('tipo inválido');const z1=teeth(op.z1??20),z2=teeth(op.z2??36),m=num(op.modulo??.004,'modulo',.0005,.05),beta=tipo==='helicoidal'?num(op.beta??25,'beta',-40,40)*Math.PI/180:0;
const f=num(op.fracaoCone??.24,'fracaoCone',.10,.30),r1=m*z1/2,r2=m*z2/2,R=Math.hypot(r1,r2),b=tipo==='conica'?R*f:num(op.largura??m*5,'largura',m,12*m),folga=num(op.folga??.06*m,'folga',0,.20*m);
const make=(z,r,other,hand)=>{const delta=tipo==='conica'?Math.atan2(r,other):0,rf=r-1.25*m,rb=r*Math.cos(ALPHA),ra=r+m,innerScale=tipo==='conica'?1-f:1;return {z,r,rf,rb,ra,delta,beta:hand,bore:rf*innerScale*.32,hub:rf*innerScale*.57,axial:tipo==='conica'?other:0};};
return {tipo,z1,z2,m,b,folga,beta,alpha:ALPHA,R,fracaoCone:f,distancia:tipo==='conica'?0:r1+r2,relacao:z2/z1,a:make(z1,r1,r2,beta),bGear:make(z2,r2,r1,-beta)};}
const invol=a=>Math.tan(a)-a;
// CCW contour: root arc, approximate radial transition, two involute flanks, tip arc.
function perfil(gear,d){const {z,r,rf,rb,ra}=gear,pitch=TAU/z,start=Math.max(rf,rb),half=x=>Math.PI/(2*z)-d.folga/(2*r)+invol(d.alpha)-invol(Math.acos(clamp(rb/x,-1,1))),h=half(start),ht=half(ra),hr=h+(start>rf+1e-12?.035*pitch:0);if(ht<=0||h>=pitch/2)throw RangeError('perfil inválido');const pts=[];const push=(radius,angle)=>pts.push([radius*Math.cos(angle),radius*Math.sin(angle)]);
for(let i=0;i<z;i++){const a=i*pitch;push(rf,a-hr);if(start>rf+1e-12)push(start,a-h);for(let j=1;j<=7;j++){const rr=start+(ra-start)*j/7;push(rr,a-half(rr));}for(let j=1;j<=4;j++)push(ra,a-ht+2*ht*j/4);for(let j=1;j<=7;j++){const rr=ra-(ra-start)*j/7;push(rr,a+half(rr));}if(start>rf+1e-12)push(rf,a+hr);for(let j=1;j<=3;j++)push(rf,a+hr+(pitch-2*hr)*j/4);}
return pts;}
// Pure mesh generator. Stations are transverse for cylinders and perpendicular to cone generator for bevels.
function malha(gear,d){const p=perfil(gear,d),n=p.length,steps=d.tipo==='helicoidal'?Math.max(10,Math.ceil(Math.abs(Math.tan(gear.beta)*d.b/gear.r)*gear.z*3)):d.tipo==='conica'?4:1;const v=[],idx=[];
for(let j=0;j<=steps;j++){const u=j/steps,s=d.tipo==='conica'?1-d.fracaoCone+d.fracaoCone*u:1,tw=d.tipo==='helicoidal'?(u-.5)*d.b*Math.tan(gear.beta)/gear.r:0;
for(let k=0;k<2;k++)for(let i=0;i<n;i++){const [x,y]=p[i],angle=Math.atan2(y,x)+tw,rr=Math.hypot(x,y);let radius,z;if(d.tipo==='conica'){const dr=(rr-gear.r)*s;radius=k?gear.bore:s*gear.r+dr*Math.cos(gear.delta);z=s*gear.axial-(k?(gear.rf-gear.r)*s:dr)*Math.sin(gear.delta);}else{radius=k?gear.bore:rr;z=(u-.5)*d.b;}v.push(radius*Math.cos(angle),radius*Math.sin(angle),z);}}
const at=(j,k,i)=>j*2*n+k*n+(i%n);const quad=(a,b,c,e)=>idx.push(a,b,c,a,c,e);
for(let j=0;j<steps;j++)for(let i=0;i<n;i++){quad(at(j,0,i),at(j,0,i+1),at(j+1,0,i+1),at(j+1,0,i));quad(at(j,1,i+1),at(j,1,i),at(j+1,1,i),at(j+1,1,i+1));}
for(let i=0;i<n;i++){quad(at(0,0,i+1),at(0,0,i),at(0,1,i),at(0,1,i+1));quad(at(steps,0,i),at(steps,0,i+1),at(steps,1,i+1),at(steps,1,i));}
return {positions:v,indices:idx,steps,points:n};}
function cinematica(t,op={}){num(t,'tempo');const d=dimensoes(op),rpm=num(op.rpm??30,'rpm',-1e4,1e4),speed=num(op.velocidade??1,'velocidade',0,100),dir=op.direcao??1;if(dir!==1&&dir!==-1)throw RangeError('direcao deve ser ±1');const fase=num(op.fase??0,'fase'),estado=op.estado??'normal';if(!['normal','travado','desacoplado'].includes(estado))throw RangeError('estado inválido');const w=estado==='travado'?0:rpm*TAU/60*speed*dir,w2=estado==='desacoplado'?0:-w*d.z1/d.z2,theta1=fase+w*t,base2=Math.PI-Math.PI/d.z2-fase*d.z1/d.z2,theta2=estado==='desacoplado'?num(op.faseSaida??base2,'faseSaida'):base2+w2*t;return {theta1,theta2,omega1:w,omega2:w2,rpm1:w*60/TAU,rpm2:w2*60/TAU,estado,relacao:d.relacao};}
const palette={entrada:0x678f91,saida:0x9ab2bd,aco:0x596970,marca:0xf6b85d,primitiva:0xffcd75};
function criar(op={}){const d=dimensoes(op),solo=op.simples===true,esc=num(op.escala??1,'escala',.001,1000),g=new T.Group(),pecas={},bases={},rotors={},markers=[],guides=[],owned=new Set(),mats=new Map();g.name=NS+'_'+d.tipo;g.scale.setScalar(esc);g.position.set(...vec(op.posicao??[0,0,0],'posicao'));g.rotation.y=num(op.rotacaoY??0,'rotacaoY');const colors={...palette,...op.cores};
function mesh(geo,color,parent){const mat=new T.MeshStandardMaterial({color,metalness:.52,roughness:.39});const o=new T.Mesh(geo,mat);o.castShadow=true;o.receiveShadow=true;parent.add(o);owned.add(geo);owned.add(mat);return o;}
function part(id,parent){const p=new T.Group();p.name=id;parent.add(p);pecas[id]=p;return p;}
function cylinder(rad,len,z,parent,color){const geo=new T.CylinderGeometry(rad,rad,len,48);geo.rotateX(Math.PI/2);const o=mesh(geo,color,parent);o.position.z=z;return o;}
function annulus(outer,inner,len,z,parent,color){const s=new T.Shape();s.absarc(0,0,outer,0,TAU,false);const h=new T.Path();h.absarc(0,0,inner,0,TAU,true);s.holes.push(h);const geo=new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:24});const o=mesh(geo,color,parent);o.position.z=z-len/2;return o;}
function wheel(id,gear,color){const root=new T.Group();root.name='rotor'+id;g.add(root);rotors[id]=root;const p=part('engrenagem'+id,root),data=malha(gear,d),geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geom.setIndex(data.indices);geom.computeVertexNormals();mesh(geom,color,p);
const back=d.tipo==='conica'?gear.axial+(gear.r-gear.rf)*Math.sin(gear.delta):d.b/2,hubLen=d.m*.85;annulus(gear.hub,gear.bore,hubLen,back+hubLen/2,p,color);
// Markers are flush on hub end, visually distinct from the teeth.
const mark=cylinder(d.m*.23,d.m*.06,back+hubLen+d.m*.03,p,colors.marca);mark.position.x=(gear.hub+gear.bore)/2;mark.material.metalness=.15;markers.push(mark);
const shaft=part('eixo'+id,root);const shaftLen=d.tipo==='conica'?d.b*Math.cos(gear.delta)+3*d.m:d.b+4*d.m,shaftZ=d.tipo==='conica'?back+1.3*d.m-shaftLen/2:0;cylinder(gear.bore*.985,shaftLen,shaftZ,shaft,colors.aco);const cap=cylinder(gear.bore*.92,d.m*.07,shaftZ+shaftLen/2+d.m*.035,shaft,colors.marca);cap.position.x=0;
const points=Array.from({length:128},(_,i)=>new T.Vector3(gear.r*Math.cos(i*TAU/128),gear.r*Math.sin(i*TAU/128),d.tipo==='conica'?gear.axial:0));const gg=new T.BufferGeometry().setFromPoints(points),gm=new T.LineBasicMaterial({color:colors.primitiva,depthTest:false,transparent:true,opacity:.8});const guide=new T.LineLoop(gg,gm);guide.renderOrder=8;root.add(guide);guides.push(guide);owned.add(gg);owned.add(gm);}
wheel('Entrada',d.a,colors.entrada);if(!solo)wheel('Saida',d.bGear,colors.saida);
for(const [id,p] of Object.entries(pecas)){bases[id]=p.position.clone();p.traverse(o=>{if(o.isMesh)mats.set(o.material,{id,color:o.material.color.clone(),emissive:o.material.emissive.clone()});});}
const points={centro:new T.Vector3(d.tipo==='conica'?0:solo?0:d.distancia/2,0,0),entrada:new T.Vector3(0,0,d.tipo==='conica'?d.a.axial:0),saida:new T.Vector3(d.tipo==='conica'?d.bGear.axial:d.distancia,0,0),contato:new T.Vector3(d.a.r,0,d.tipo==='conica'?d.a.axial:0),topo:new T.Vector3(0,d.a.ra,d.tipo==='conica'?d.a.axial:0),apoio:new T.Vector3(0,-Math.max(d.a.ra,solo?0:d.bGear.ra),0)};if(solo)delete points.saida;
let disposed=false;function atualizar(t,frame={}){if(disposed)throw Error('objeto descartado');const c=cinematica(t,{...op,...frame,tipo:d.tipo,z1:d.z1,z2:d.z2,modulo:d.m,beta:d.beta*180/Math.PI}),view=frame.vista??'montado';if(!['montado','transparente','aberto'].includes(view))throw RangeError('vista inválida');const e=clamp(num(frame.explodir??0,'explodir'),0,1),ex=d.m*5*e,sep=c.estado==='desacoplado'?2*Math.max(d.a.ra,d.bGear.ra):0;
const a=rotors.Entrada;a.position.set(0,0,-(d.tipo==='conica'?-ex:ex));a.rotation.set(0,0,c.theta1);
if(!solo){const b=rotors.Saida;b.position.set(d.tipo==='conica'?sep+ex:d.distancia+sep,0,d.tipo==='conica'?0:ex);b.rotation.set(0,d.tipo==='conica'?Math.PI/2:0,0);b.rotateZ(c.theta2);}
const valid=(id)=>{if(!Object.hasOwn(pecas,id))throw RangeError('peça inexistente: '+id);};const hidden=frame.ocultar??[],hi=frame.destaque??[],iso=frame.isolar??null;if(!Array.isArray(hidden)||!Array.isArray(hi))throw TypeError('ocultar/destaque devem ser arrays');[...hidden,...hi,...Object.keys(frame.opacidade??{}),...Object.keys(frame.deslocamentos??{}),...(iso?[iso]:[])].forEach(valid);
for(const [id,p] of Object.entries(pecas)){p.position.copy(bases[id]);if(id.startsWith('eixo'))p.position.z+=ex*(d.tipo==='conica'?1:id.endsWith('Entrada')?-1:1);if(frame.deslocamentos?.[id])p.position.add(new T.Vector3(...vec(frame.deslocamentos[id],id)));p.visible=(!iso||iso===id)&&!hidden.includes(id)&&!(view==='aberto'&&id.startsWith('engrenagem'));}
for(const [m,b] of mats){const alpha=frame.opacidade?.[b.id]??(view==='transparente'&&b.id.startsWith('engrenagem')?.32:1);num(alpha,'opacidade',0,1);m.color.copy(b.color);m.emissive.copy(b.emissive);m.emissiveIntensity=1;if(hi.includes(b.id)){m.emissive.setHex(0xff9a35);m.emissiveIntensity=.42;}m.opacity=alpha;m.transparent=alpha<1;m.depthWrite=alpha===1;}
markers.forEach(o=>o.visible=frame.marcadores!==false);guides.forEach(o=>o.visible=frame.primitivas===true&&!iso);return c;}
function ponto(id){if(!points[id])throw RangeError('ponto inexistente: '+id);g.updateWorldMatrix(true,false);return g.localToWorld(points[id].clone());}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const x of owned)x.dispose();g.clear();}atualizar(0);return {g,pecas,pontos:points,ponto,dimensoes:d,atualizar,descartar};}
K[NS]=Object.freeze({criar,criarReta:op=>criar({...op,tipo:'reta'}),criarHelicoidal:op=>criar({...op,tipo:'helicoidal'}),criarConica:op=>criar({...op,tipo:'conica'}),criarEngrenagem:op=>criar({...op,simples:true}),dimensoes,cinematica,perfil,malha,versao:'1.0.0'});
})();

;
;(function(){if(typeof K["MPM02EngrenagensV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

;
;(function(){if(Object.hasOwn(K,"MPM02PlanetariosV1")||Object.hasOwn(window,"MPM02PlanetariosV1"))throw Error("Expanded namespace occupied: "+"MPM02PlanetariosV1");})();
/* M02.019 — sistema planetário simples, Three.js r160, metros, Y para cima, eixo Z. */
(function(){'use strict';
const K=window.K,T=window.THREE,NS='MPM02PlanetariosV1';if(!K||!T)throw Error('Carregue K e THREE');if(K[NS])throw Error('Namespace existente');
const TAU=2*Math.PI,A=Math.PI/9,inv=a=>Math.tan(a)-a,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function num(x,n,lo=-Infinity,hi=Infinity){if(typeof x!=='number'||!Number.isFinite(x)||x<lo||x>hi)throw RangeError(n+' inválido');return x;}
function integer(x,n,lo,hi){num(x,n,lo,hi);if(!Number.isInteger(x))throw RangeError(n+' inteiro');return x;}
function vec(v,n){if(!Array.isArray(v)||v.length!==3)throw RangeError(n);return v.map(x=>num(x,n));}
function dimensoes(o={}){const zs=integer(o.zSolar??20,'zSolar',18,80),zp=integer(o.zPlaneta??20,'zPlaneta',18,80),zr=zs+2*zp,np=integer(o.planetas??4,'planetas',2,6),m=num(o.modulo??.003,'modulo',.0005,.02),b=num(o.largura??5*m,'largura',2*m,10*m),folga=num(o.folga??.06*m,'folga',0,.15*m),rs=zs*m/2,rp=zp*m/2,rr=zr*m/2,dist=rs+rp,outer=rr+4*m;
if((zs+zr)%np!==0)throw RangeError('Fase de montagem: (zSolar+zCoroa) divisível por planetas');if(2*dist*Math.sin(Math.PI/np)<=2*(rp+m)+.2*m)throw RangeError('Planetas sem folga entre si');
return {zs,zp,zr,np,m,b,folga,rs,rp,rr,dist,outer,ringTip:rr-m,ringRoot:rr+1.25*m,shaftEnd:b/2+12*m,phaseR:((zp+2)*Math.PI/zr)%(TAU/zr)};}
// Internal tooth flanks: involute with angular tooth half-width increasing with radius.
function perfilCoroa(d){const {zr:z,rr:r,ringTip:tip,ringRoot:root,folga}=d,base=r*Math.cos(A),pitch=TAU/z,half=q=>Math.PI/(2*z)-folga/(2*r)+inv(Math.acos(clamp(base/q,-1,1)))-inv(A),h0=half(tip),h1=half(root);if(tip<base||h0<=0||h1>=pitch/2)throw RangeError('Perfil interno inválido');const p=[],put=(r,a)=>p.push([r*Math.cos(a),r*Math.sin(a)]);for(let i=0;i<z;i++){const c=i*pitch;put(root,c-h1);for(let j=1;j<=8;j++){const q=root+(tip-root)*j/8;put(q,c-half(q));}for(let j=1;j<=4;j++)put(tip,c-h0+2*h0*j/4);for(let j=1;j<=8;j++){const q=tip+(root-tip)*j/8;put(q,c+half(q));}for(let j=1;j<=4;j++)put(root,c+h1+(pitch-2*h1)*j/5);}return p;}
function cinematica(t,o={}){num(t,'tempo');const d=dimensoes(o),mode=o.modo??'coroaFixa',estado=o.estado??'normal',dir=o.direcao??1;if(!['coroaFixa','solarFixo','portaFixo','livre'].includes(mode))throw RangeError('modo');if(!['normal','travado'].includes(estado))throw RangeError('estado');if(![1,-1].includes(dir))throw RangeError('direcao');const speed=num(o.velocidade??1,'velocidade',0,100),w=num(o.rpm??60,'rpm',-10000,10000)*TAU/60*speed*dir;let s,r,c;
if(mode==='coroaFixa'){s=w;r=0;c=s*d.zs/(d.zs+d.zr);}else if(mode==='solarFixo'){s=0;r=w;c=r*d.zr/(d.zs+d.zr);}else if(mode==='portaFixo'){c=0;s=w;r=-s*d.zs/d.zr;}else{s=w;r=num(o.rpmCoroa??20,'rpmCoroa',-10000,10000)*TAU/60*speed*dir;c=(d.zs*s+d.zr*r)/(d.zs+d.zr);}if(estado==='travado')s=r=c=0;
const p=c-(s-c)*d.zs/d.zp,thetaS=s*t,thetaR=d.phaseR+r*t,thetaC=c*t;const planetas=Array.from({length:d.np},(_,i)=>{const base=TAU*i/d.np,beta=base+thetaC,phase=base+Math.PI+(Math.PI+d.zs*base)/d.zp;return {beta,theta:phase+p*t,x:d.dist*Math.cos(beta),y:d.dist*Math.sin(beta),omega:p};});return {modo:mode,estado,thetaS,thetaR,thetaC,omegaS:s,omegaR:r,omegaC:c,omegaP:p,rpmSolar:s*60/TAU,rpmCoroa:r*60/TAU,rpmPorta:c*60/TAU,rpmPlaneta:p*60/TAU,planetas,relacao:mode==='coroaFixa'?1+d.zr/d.zs:mode==='solarFixo'?1+d.zs/d.zr:mode==='portaFixo'?-d.zr/d.zs:null};}
function criar(o={}){const E=K.MPM02EngrenagensV1;if(!E||E.versao!=='1.0.0')throw Error('Requer M02.004 v1.0.0');const d=dimensoes(o),g=new T.Group(),pecas={},base={},owned=new Set(),mats=[],rot={},markers=[];g.name=NS;g.scale.setScalar(num(o.escala??1,'escala',.001,1000));g.position.set(...vec(o.posicao??[0,0,0],'posicao'));g.rotation.y=num(o.rotacaoY??0,'rotacaoY');const col={solar:0xc6a16a,planeta:0xa4bbc4,coroa:0x648e7d,porta:0x52766d,aco:0x879ca5,marca:0xe9b35d,...o.cores};
function part(id,parent=g,x=0,y=0,z=0){const p=new T.Group();p.name=id;p.position.set(x,y,z);parent.add(p);pecas[id]=p;base[id]=p.position.clone();return p;}
function mesh(geo,color,p,id){const mat=new T.MeshStandardMaterial({color,metalness:.48,roughness:.38});const m=new T.Mesh(geo,mat);p.add(m);m.castShadow=m.receiveShadow=true;owned.add(geo);owned.add(mat);mats.push({mat,id,color:mat.color.clone()});return m;}
function cyl(r,l,z,p,id,colr){const geo=new T.CylinderGeometry(r,r,l,48);geo.rotateX(Math.PI/2);const m=mesh(geo,colr,p,id);m.position.z=z;return m;}
function extrude(outer,inner,depth,z,p,id,color){const s=new T.Shape();s.absarc(0,0,outer,0,TAU,false);if(inner){const h=new T.Path();if(typeof inner==='number')h.absarc(0,0,inner,0,TAU,true);else{const pts=[...inner].reverse();h.moveTo(...pts[0]);for(const v of pts.slice(1))h.lineTo(...v);h.closePath();}s.holes.push(h);}const ge=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:Math.max(64,d.zr*2)});const m=mesh(ge,color,p,id);m.position.z=z-depth/2;return m;}
const ed=E.dimensoes({tipo:'reta',z1:d.zs,z2:d.zp,modulo:d.m,largura:d.b,folga:d.folga});
function gear(gear,p,id,color){const data=E.malha(gear,ed),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geo.setIndex(data.indices);geo.computeVertexNormals();mesh(geo,color,p,id);}
function rotor(id){const p=new T.Group();g.add(p);rot[id]=p;return p;}
const solar=rotor('solar'),ring=rotor('coroa'),carrier=rotor('porta');gear(ed.a,part('solar',solar),'solar',col.solar);cyl(ed.a.bore*.98,12*d.m+d.b,-6*d.m,part('eixoSolar',solar),'eixoSolar',col.aco);
extrude(d.outer,perfilCoroa(d),d.b,0,part('coroa',ring),'coroa',col.coroa);extrude(d.outer,d.ringRoot+.35*d.m,2*d.m,d.b/2+1*d.m,part('flangeCoroa',ring),'flangeCoroa',col.aco);
const pz=d.b/2+4*d.m;const arm=part('portaPlanetas',carrier,0,0,pz);cyl(d.rs*.48,2*d.m,0,arm,'portaPlanetas',col.porta);for(let i=0;i<d.np;i++){const a=TAU*i/d.np,m=mesh(new T.BoxGeometry(d.dist,4*d.m,2*d.m),col.porta,arm,'portaPlanetas');m.position.set(d.dist*.5*Math.cos(a),d.dist*.5*Math.sin(a),0);m.rotation.z=a;}cyl(d.rs*.32,7*d.m,3.5*d.m,part('eixoPorta',carrier,0,0,pz+d.m),'eixoPorta',col.aco);
for(let i=0;i<d.np;i++){const a=TAU*i/d.np,x=d.dist*Math.cos(a),y=d.dist*Math.sin(a),p=rotor('p'+i);gear(ed.bGear,part('planeta'+(i+1),p),'planeta'+(i+1),col.planeta);cyl(ed.bGear.bore*.95,d.b+4*d.m,1.5*d.m,part('pino'+(i+1),carrier,x,y,0),'pino'+(i+1),col.aco);}
extrude(d.outer+2*d.m,d.outer+.35*d.m,d.b+5*d.m,0,part('carcaca'),'carcaca',col.porta);extrude(d.outer+2*d.m,d.outer-1.5*d.m,1.5*d.m,-d.b/2-3*d.m,part('tampa'),'tampa',col.porta);
for(const [p,r] of [[solar,d.rs*.65],[ring,d.outer-1*d.m],[carrier,d.rs*.42]]){const m=mesh(new T.SphereGeometry(.7*d.m,12,8),col.marca,p,'marca');m.position.set(r,0,p===carrier?pz+1.2*d.m:d.b/2+.7*d.m);markers.push(m);}
const pts={centro:new T.Vector3(),entrada:new T.Vector3(0,0,-d.shaftEnd),saida:new T.Vector3(0,0,d.shaftEnd),coroa:new T.Vector3(d.rr,0,0),contato:new T.Vector3(d.rs,0,0),camera:new T.Vector3(d.outer*2,d.outer*1.5,d.outer*3)};let disposed=false,last;
function atualizar(t,f={}){if(disposed)throw Error('Descartado');const c=cinematica(t,{...o,...f,zSolar:d.zs,zPlaneta:d.zp,planetas:d.np,modulo:d.m,largura:d.b,folga:d.folga}),v=f.vista??'montado',e=clamp(num(f.explodir??0,'explodir'),0,1),iso=f.isolar,hi=f.destaque??[],hide=f.ocultar??[];if(!['montado','corte','transparente'].includes(v))throw RangeError('vista');solar.rotation.z=c.thetaS;ring.rotation.z=c.thetaR;carrier.rotation.z=c.thetaC;c.planetas.forEach((p,i)=>{rot['p'+i].position.set(p.x,p.y,0);rot['p'+i].rotation.z=p.theta;});
for(const [id,p] of Object.entries(pecas)){p.position.copy(base[id]);const shift=id==='carcaca'?0:id==='tampa'?-18:id==='coroa'?9:id==='flangeCoroa'?15:id==='solar'?-8:id==='eixoSolar'?-14:id==='portaPlanetas'?18:id==='eixoPorta'?24:id.startsWith('pino')?13:4;p.position.z+=e*shift*d.m;if(id==='carcaca')p.position.y-=e*d.outer*2.4;if(f.deslocamentos?.[id])p.position.add(new T.Vector3(...vec(f.deslocamentos[id],id)));p.visible=(!iso||(Array.isArray(iso)?iso.includes(id):iso===id))&&!hide.includes(id)&&!(v==='corte'&&['carcaca','tampa'].includes(id));}
for(const {mat,id,color} of mats){const op=f.opacidade?.[id]??(v==='transparente'&&['carcaca','tampa','portaPlanetas'].includes(id)?.24:1);num(op,'opacidade',0,1);mat.opacity=op;mat.transparent=op<1;mat.depthWrite=op===1;mat.color.copy(color);mat.emissive.setHex(hi.includes(id)?0xe39836:0);mat.emissiveIntensity=hi.includes(id)?.5:0;}markers.forEach(m=>m.visible=f.marcadores===true&&!iso);last=c;return c;}
function ponto(id){if(!pts[id])throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(pts[id].clone());}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const x of owned)x.dispose();g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos:pts,ponto,atualizar,estado:()=>last,descartar};}
K[NS]=Object.freeze({versao:'1.0.0',dimensoes,perfilCoroa,cinematica,criar,criarRedutor:o=>criar({...o,modo:'coroaFixa'}),criarMultipla:o=>criar({...o,modo:'livre'})});})();

;
;(function(){if(typeof K["MPM02PlanetariosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02PlanetariosV1",false);

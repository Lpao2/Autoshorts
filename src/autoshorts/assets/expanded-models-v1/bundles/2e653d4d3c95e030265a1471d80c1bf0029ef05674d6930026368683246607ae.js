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
;(function(){if(Object.hasOwn(K,"MPM02RedutoresV1")||Object.hasOwn(window,"MPM02RedutoresV1"))throw Error("Expanded namespace occupied: "+"MPM02RedutoresV1");})();
/* M02.017 | redutores coaxiais por pares de engrenagens externas | Three.js r160 */
(function(){'use strict';const K=window.K,T=window.THREE,NS='MPM02RedutoresV1',TAU=2*Math.PI;
if(!K||!T)throw Error('Carregue K e THREE antes da extensão');if(Object.hasOwn(K,NS))throw Error('Namespace ocupado: '+NS);
function n(v,k,a=-Infinity,b=Infinity){if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k+' inválido');return v;}
function z(v){n(v,'dentes',18,80);if(!Number.isInteger(v))throw RangeError('dentes inteiros');return v;}
function vector(v,k){if(!Array.isArray(v)||v.length!==3)throw TypeError(k+' deve ser [x,y,z]');return v.map(x=>n(x,k));}
function dimensoes(o={}){const tipo=o.tipo??'duplo';if(!['simples','duplo'].includes(tipo))throw RangeError('tipo');const m=n(o.modulo??.004,'modulo',.001,.02),b=n(o.largura??5*m,'largura',2*m,8*m),z1=z(o.z1??20),z2=z(o.z2??40),z3=tipo==='duplo'?z(o.z3??20):null,z4=tipo==='duplo'?z(o.z4??50):null;
if(z2<=z1||(z3!==null&&z4<=z3))throw RangeError('Cada estágio deve reduzir: roda maior que pinhão');
const r1=m*z1/2,r2=m*z2/2,r3=z3===null?null:m*z3/2,r4=z4===null?null:m*z4/2,x1=0,x2=r1+r2,x3=z3===null?null:x2+r3+r4,gap=2*m,za=tipo==='duplo'?-(b+gap)/2:0,zb=tipo==='duplo'?-za:0;
const gears=[{id:'pinhaoEntrada',eixo:0,z:z1,r:r1,x:x1,ax:za},{id:'roda1',eixo:1,z:z2,r:r2,x:x2,ax:za}];if(z3!==null)gears.push({id:'pinhao2',eixo:1,z:z3,r:r3,x:x2,ax:zb},{id:'roda2',eixo:2,z:z4,r:r4,x:x3,ax:zb});
if(tipo==='duplo'&&(r2+r1<=r3+m+2.3*m||r3+r4<=r2+m+2.3*m))throw RangeError('Combinação aproxima roda de outro eixo; ajuste dentes');
const xs=z3===null?[x1,x2]:[x1,x2,x3],ra=Math.max(...gears.map(g=>g.r+m)),xmin=Math.min(...gears.map(g=>g.x-g.r-m))-3*m,xmax=Math.max(...gears.map(g=>g.x+g.r+m))+3*m,ymin=-ra-3*m,ymax=ra+3*m,halfZ=Math.abs(za)+b/2+3*m,wall=1.4*m,shaftR=2.3*m;
return {tipo,m,b,z1,z2,z3,z4,r1,r2,r3,r4,xs,gears,ra,xmin,xmax,ymin,ymax,halfZ,wall,shaftR,relacao:z2/z1*(z3===null?1:z4/z3),estagios:z3===null?1:2};}
function cinematica(t,o={}){n(t,'tempo');const d=dimensoes(o),rpm=n(o.rpm??60,'rpm',-10000,10000),vel=n(o.velocidade??1,'velocidade',0,100),dir=o.direcao??1,estado=o.estado??'normal';if(![1,-1].includes(dir)||!['normal','travado','desacoplado'].includes(estado))throw RangeError('direção ou estado');const fase=n(o.fase??0,'fase'),w=estado==='travado'?0:rpm*TAU/60*vel*dir,theta1=fase+w*t,theta2base=Math.PI-Math.PI/d.z2-fase*d.z1/d.z2,w2=estado==='desacoplado'?0:-w*d.z1/d.z2,theta2=theta2base+w2*t;
const theta3=d.estagios===2?theta2-theta2base:null,w3=d.estagios===2?w2:null,w4=d.estagios===2?-w2*d.z3/d.z4:null,theta4=d.estagios===2?Math.PI-Math.PI/d.z4+w4*t:null;return {estado,theta1,theta2,theta3,theta4,omegaEntrada:w,omegaIntermediario:d.estagios===2?w2:null,omegaSaida:w4??w2,rpmEntrada:w*60/TAU,rpmSaida:(w4??w2)*60/TAU,relacao:d.relacao};}
const palette={entrada:0x648e82,intermediario:0xb0c1c8,saida:0x759f93,eixos:0x627781,carcaca:0x4e8275,tampa:0x8eb2a1,bronze:0xb58b55,parafuso:0x74838b,marca:0xeab05c};
function criar(o={}){const A=K.MPM02EngrenagensV1;if(!A||A.versao!=='1.0.0'||typeof A.malha!=='function')throw Error('M02.017 requer M02.004 v1.0.0 (MPM02EngrenagensV1)');const d=dimensoes(o),g=new T.Group(),pecas={},bases={},mats=[],owned=new Set(),rotors=[],colors={...palette,...o.cores},markers=[];const m=d.m,esc=n(o.escala??1,'escala',.001,1000);g.name=NS;g.scale.setScalar(esc);g.position.set(...vector(o.posicao??[0,0,0],'posicao'));g.rotation.y=n(o.rotacaoY??0,'rotacaoY');
function part(id,parent=g){const p=new T.Group();p.name=id;parent.add(p);pecas[id]=p;return p;}
function mesh(geo,color,parent,metal=.45){const mat=new T.MeshStandardMaterial({color,metalness:metal,roughness:.46});const x=new T.Mesh(geo,mat);x.castShadow=x.receiveShadow=true;parent.add(x);owned.add(geo);owned.add(mat);return x;}
function box(w,h,l,p,c,x=0,y=0,z=0){const a=mesh(new T.BoxGeometry(w,h,l),c,p,.28);a.position.set(x,y,z);return a;}
function cyl(r,l,p,c,x=0,y=0,z=0,segments=48){const geo=new T.CylinderGeometry(r,r,l,segments);geo.rotateX(Math.PI/2);const a=mesh(geo,c,p);a.position.set(x,y,z);return a;}
function ring(ro,ri,len,p,c,x=0,y=0,z=0){const s=new T.Shape();s.absarc(0,0,ro,0,TAU,false);const h=new T.Path();h.absarc(0,0,ri,0,TAU,true);s.holes.push(h);const a=mesh(new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:32}),c,p);a.position.set(x,y,z-len/2);return a;}
const mid=(d.xmin+d.xmax)/2,w=d.xmax-d.xmin,h=d.ymax-d.ymin,dep=2*d.halfZ,wall=d.wall;
// Each shaft is one rigid rotor. The intermediate pair shares a rotor and has fixed relative phase.
for(let i=0;i<d.xs.length;i++){const rotor=new T.Group();rotor.position.x=d.xs[i];g.add(rotor);rotors.push(rotor);const id=i===0?'eixoEntrada':i===d.xs.length-1?'eixoSaida':'eixoIntermediario',p=part(id,rotor);cyl(d.shaftR,dep+2*wall+7*m,p,colors.eixos);const mark=cyl(.42*m,.18*m,p,colors.marca,d.shaftR*.6,0,d.halfZ+wall+3.58*m);markers.push(mark);}
for(const a of d.gears){const p=part(a.id,rotors[a.eixo]);p.position.z=a.ax;const cfg=A.dimensoes({tipo:'reta',z1:a.z,z2:20,modulo:m,largura:d.b,folga:.08*m}),gear={...cfg.a,bore:d.shaftR*1.005},data=A.malha(gear,cfg),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geo.setIndex(data.indices);geo.computeVertexNormals();const col=a.eixo===0?colors.entrada:a.eixo===d.xs.length-1?colors.saida:colors.intermediario;mesh(geo,col,p);ring(gear.hub,gear.bore,.6*m,p,col,0,0,-d.b/2-.3*m);const mark=cyl(.42*m,.13*m,p,colors.marca,gear.hub*.8,0,-d.b/2-.68*m);markers.push(mark);}
// Housing is split into removable panels. Front/back have actual shaft bores.
function endplate(id,side){const p=part(id),s=new T.Shape();s.moveTo(d.xmin,d.ymin);s.lineTo(d.xmax,d.ymin);s.lineTo(d.xmax,d.ymax);s.lineTo(d.xmin,d.ymax);s.closePath();for(const x of d.xs){const hole=new T.Path();hole.absarc(x,0,d.shaftR+1.1*m,0,TAU,true);s.holes.push(hole);}const a=mesh(new T.ExtrudeGeometry(s,{depth:wall,bevelEnabled:false,curveSegments:24}),colors.carcaca,p,.3);a.position.z=-wall/2;p.position.z=side*(d.halfZ+wall/2);for(const x of d.xs){ring(d.shaftR+1.1*m,d.shaftR*1.025,1.15*m,p,colors.bronze,x,0,side*(wall/2+.575*m));ring(d.shaftR+2.7*m,d.shaftR+1.1*m,.85*m,p,colors.tampa,x,0,side*(wall/2+.425*m));}for(const x of [d.xmin+1.5*m,d.xmax-1.5*m])for(const y of [d.ymin+1.5*m,d.ymax-1.5*m])cyl(.74*m,.65*m,p,colors.parafuso,x,y,side*(wall/2+.325*m),6);return p;}
endplate('tampaFrontal',1);endplate('tampaTraseira',-1);const bottom=part('base');box(w+3*m,wall,dep+2*wall+2*m,bottom,colors.carcaca,mid,d.ymin-wall/2,0);for(const x of [d.xmin+3*m,d.xmax-3*m])box(6*m,1.7*m,dep+4*wall,bottom,colors.carcaca,x,d.ymin-wall-.85*m,0);
for(const [id,x] of [['paredeEsquerda',d.xmin-wall/2],['paredeDireita',d.xmax+wall/2]]){const p=part(id);box(wall,h,dep,p,colors.carcaca,x,0,0);for(const zz of [-dep*.32,0,dep*.32])box(1.1*m,h*.72,1.3*m,p,colors.tampa,x+(x<mid?-1:1)*wall*.73,0,zz);}
const lid=part('tampaSuperior');box(w+2*wall,wall,dep+2*wall,lid,colors.tampa,mid,d.ymax+wall/2,0);for(const x of [d.xmin+4*m,d.xmax-4*m])box(3*m,1.2*m,dep*.65,lid,colors.carcaca,x,d.ymax+wall+.6*m,0);
const shell=['tampaFrontal','tampaTraseira','base','paredeEsquerda','paredeDireita','tampaSuperior'];for(const [id,p] of Object.entries(pecas)){bases[id]=p.position.clone();p.traverse(x=>{if(x.isMesh)mats.push({id,mat:x.material,color:x.material.color.clone()});});}
const points={centro:new T.Vector3(mid,0,0),entrada:new T.Vector3(0,0,d.halfZ+wall+3.5*m),saida:new T.Vector3(d.xs.at(-1),0,-d.halfZ-wall-3.5*m),contato1:new T.Vector3(d.r1,0,d.gears[0].ax),apoio:new T.Vector3(mid,d.ymin-wall-1.7*m,0)};if(d.estagios===2)points.contato2=new T.Vector3(d.xs[1]+d.r3,0,d.gears[2].ax);
let disposed=false,last;function atualizar(t,f={}){if(disposed)throw Error('descartado');const c=cinematica(t,{...o,...f,tipo:d.tipo,modulo:m,largura:d.b,z1:d.z1,z2:d.z2,z3:d.z3,z4:d.z4}),v=f.vista??'montado';if(!['montado','corte','transparente'].includes(v))throw RangeError('vista');const e=n(f.explodir??0,'explodir',0,1),hi=f.destaque??[],hidden=f.ocultar??[],iso=f.isolar??null;if(!Array.isArray(hi)||!Array.isArray(hidden))throw TypeError('destaque/ocultar arrays');for(const id of [...hi,...hidden,...(iso?[iso]:[]),...Object.keys(f.opacidade??{}),...Object.keys(f.deslocamentos??{})])if(!Object.hasOwn(pecas,id))throw RangeError('peça desconhecida: '+id);
rotors.forEach((r,i)=>{r.position.set(d.xs[i],0,0);r.rotation.z=i===0?c.theta1:i===1?c.theta2:c.theta4;});if(c.estado==='desacoplado')rotors[0].position.x-=4*m;for(const a of d.gears){const p=pecas[a.id];p.rotation.z=a.id==='pinhao2'?c.theta3-c.theta2:0;}
for(const [id,p] of Object.entries(pecas)){p.position.copy(bases[id]);p.visible=(!iso||id===iso)&&!hidden.includes(id)&&!(v==='corte'&&['tampaFrontal','tampaSuperior'].includes(id))&&!(c.estado==='desacoplado'&&['tampaFrontal','tampaTraseira','paredeEsquerda'].includes(id));const move={tampaFrontal:[0,0,1],tampaTraseira:[0,0,-1],tampaSuperior:[0,1,0],paredeEsquerda:[-1,0,0],paredeDireita:[1,0,0],base:[0,-1,0]}[id];if(move)p.position.addScaledVector(new T.Vector3(...move),e*12*m);else if(id.startsWith('eixo'))p.position.z+=e*17*m;else p.position.z+=e*(id==='pinhaoEntrada'?-8:id==='roda1'?-4:id==='pinhao2'?5:10)*m;if(f.deslocamentos?.[id])p.position.add(new T.Vector3(...vector(f.deslocamentos[id],id)));}
for(const q of mats){const alpha=n(f.opacidade?.[q.id]??(v==='transparente'&&shell.includes(q.id)?.20:1),'opacidade',0,1);q.mat.color.copy(q.color);q.mat.emissive.setHex(hi.includes(q.id)?0xffae45:0);q.mat.emissiveIntensity=hi.includes(q.id)?.45:0;q.mat.opacity=alpha;q.mat.transparent=alpha<1;q.mat.depthWrite=alpha===1;}markers.forEach(x=>x.visible=f.marcadores!==false);last=c;return c;}
function ponto(id){if(!Object.hasOwn(points,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(points[id].clone());}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const x of owned)x.dispose();g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos:points,ponto,atualizar,estado:()=>({...last}),descartar};}
K[NS]=Object.freeze({versao:'1.0.0',dimensoes,cinematica,criar,criarSimples:o=>criar({...o,tipo:'simples'}),criarDuplo:o=>criar({...o,tipo:'duplo'})});})();

;
;(function(){if(typeof K["MPM02RedutoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02RedutoresV1",false);

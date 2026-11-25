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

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
;(function(){if(Object.hasOwn(K,"MPM02DiferenciaisV1")||Object.hasOwn(window,"MPM02DiferenciaisV1"))throw Error("Expanded namespace occupied: "+"MPM02DiferenciaisV1");})();
/* M02.018 | Diferencial cônico simétrico, acionado pelo porta-satélites | Three.js r160 */
(function(){'use strict';const K=window.K,T=window.THREE,NS='MPM02DiferenciaisV1',TAU=2*Math.PI;
if(!K||!T)throw Error('Carregue K e THREE');if(Object.hasOwn(K,NS))throw Error('Namespace ocupado: '+NS);
function n(v,k,min=-Infinity,max=Infinity){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw RangeError(k+' inválido');return v;}
function teeth(v,k){n(v,k,18,56);if(!Number.isInteger(v)||v%2!==0)throw RangeError(k+' deve ser inteiro par');return v;}
function vec(v,k){if(!Array.isArray(v)||v.length!==3)throw TypeError(k);return v.map(x=>n(x,k));}
function dimensoes(o={}){const tipo=o.tipo??'bloqueavel';if(!['aberto','bloqueavel'].includes(tipo))throw RangeError('tipo');const m=n(o.modulo??.004,'modulo',.001,.02),zL=teeth(o.zLateral??28,'zLateral'),zS=teeth(o.zSatelite??20,'zSatelite');if(zL<zS||zL>2*zS)throw RangeError('zLateral deve estar entre zSatelite e 2*zSatelite');const rL=m*zL/2,rS=m*zS/2,R=rL+4.5*m,H=rS+3.8*m,wall=1.25*m,shaftR=(rL-1.25*m)*.76*.30,pinR=(rS-1.25*m)*.76*.30,lockR=R*.55,lockPin=.55*m;return {tipo,m,zL,zS,rL,rS,R,H,wall,shaftR,pinR,lockR,lockPin,shaftEnd:H+11*m,fracaoCone:.24};}
function cinematica(t,o={}){n(t,'tempo');const d=dimensoes(o),estado=o.estado??'normal',modo=o.modo??'manual';if(!['normal','bloqueado','travado'].includes(estado)||!['manual','reta','curva','esquerdaParada','direitaParada'].includes(modo))throw RangeError('estado ou modo');if(estado==='bloqueado'&&d.tipo!=='bloqueavel')throw RangeError('diferencial aberto não possui bloqueio');const dir=o.direcao??1;if(![1,-1].includes(dir))throw RangeError('direcao');const scale=n(o.velocidade??1,'velocidade',0,100)*dir,base=n(o.rpm??40,'rpm',-10000,10000),diff=n(o.deltaRpm??15,'deltaRpm',-10000,10000),factor=n(o.curvatura??.45,'curvatura',-1,1),phase=n(o.fase??0,'fase');let c=base*scale,delta=(modo==='manual'?diff:modo==='reta'?0:modo==='curva'?base*factor:modo==='esquerdaParada'?base:-base)*scale;if(estado==='travado')c=0;if(estado!=='normal')delta=0;const wc=c*TAU/60,wd=delta*TAU/60,thC=phase+wc*t,thD=wd*t,thS=-thD*d.zL/d.zS;return {estado,modo,thetaPorta:thC,thetaDireita:thC+thD,thetaEsquerda:thC-thD,thetaRelativa:thD,thetaSatelite:thS,rpmPorta:c,rpmDireita:c+delta,rpmEsquerda:c-delta,rpmSatelite:-delta*d.zL/d.zS,omegaPorta:wc,omegaDireita:wc+wd,omegaEsquerda:wc-wd};}
const palette={direita:0xaebfc5,esquerda:0x9eb6c0,satelite:0xc7a46c,porta:0x598575,tampa:0x81a996,aco:0x6c858d,bronze:0xc79d62,marca:0xf3b45b,lock:0xd2974d};
function criar(o={}){const A=K.MPM02EngrenagensV1;if(!A||A.versao!=='1.0.0'||typeof A.malha!=='function')throw Error('M02.018 requer M02.004 v1.0.0');const d=dimensoes(o),{m,R,H,wall,shaftR,pinR,lockR,lockPin}=d,colors={...palette,...o.cores},g=new T.Group(),carrier=new T.Group(),pecas={},bases={},owned=new Set(),mats=[],markers=[],shell=[];g.name=NS;g.scale.setScalar(n(o.escala??1,'escala',.001,1000));g.position.set(...vec(o.posicao??[0,0,0],'posicao'));g.rotation.y=n(o.rotacaoY??0,'rotacaoY');g.add(carrier);
function part(id,p=carrier){const q=new T.Group();q.name=id;p.add(q);pecas[id]=q;return q;}
function mesh(geo,col,p,metal=.52){const mat=new T.MeshStandardMaterial({color:col,metalness:metal,roughness:.43});const q=new T.Mesh(geo,mat);q.castShadow=q.receiveShadow=true;p.add(q);owned.add(geo);owned.add(mat);return q;}
function cylinder(r,l,p,col,x=0,y=0,z=0,seg=40){const geo=new T.CylinderGeometry(r,r,l,seg);geo.rotateX(Math.PI/2);const q=mesh(geo,col,p);q.position.set(x,y,z);return q;}
function ring(ro,ri,len,p,col,z=0,holes=[]){const s=new T.Shape();s.absarc(0,0,ro,0,TAU,false);for(const [x,y,r] of [[0,0,ri],...holes]){const h=new T.Path();h.absarc(x,y,r,0,TAU,true);s.holes.push(h);}const q=mesh(new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:32}),col,p);q.position.z=z-len/2;return q;}
function sector(outer,inner,half,depth,p,col){const s=new T.Shape();s.moveTo(outer*Math.cos(-half),outer*Math.sin(-half));s.absarc(0,0,outer,-half,half,false);s.lineTo(inner*Math.cos(half),inner*Math.sin(half));s.absarc(0,0,inner,half,-half,true);s.closePath();const q=mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.12*m,bevelThickness:.12*m,bevelSegments:2,curveSegments:24}),col,p,.3);q.position.z=-depth/2;return q;}
const cfg=A.dimensoes({tipo:'conica',z1:d.zL,z2:d.zS,modulo:m,fracaoCone:d.fracaoCone,folga:.09*m});
function bevel(id,axis,gear,bore,col,base){const pivot=new T.Group();carrier.add(pivot);pivot.rotation.y=axis;const p=part(id,pivot),data=A.malha({...gear,bore},cfg),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geo.setIndex(data.indices);geo.computeVertexNormals();mesh(geo,col,p);const back=gear.axial+1.25*m*Math.sin(gear.delta);ring(Math.max(bore*1.5,gear.hub),bore,.8*m,p,col,back+.4*m);const mark=cylinder(.38*m,.12*m,p,colors.marca,gear.hub*.78,0,back+.86*m);markers.push(mark);p.rotation.z=base;return {p,pivot,base,back};}
const right=bevel('planetariaDireita',0,cfg.a,shaftR*1.015,colors.direita,0),left=bevel('planetariaEsquerda',Math.PI,cfg.a,shaftR*1.015,colors.esquerda,Math.PI),sat1=bevel('satelite1',Math.PI/2,cfg.bGear,pinR*1.02,colors.satelite,Math.PI-Math.PI/d.zS),sat2=bevel('satelite2',-Math.PI/2,cfg.bGear,pinR*1.02,colors.satelite,-Math.PI/d.zS);
const rotR=new T.Group(),rotL=new T.Group();carrier.add(rotR,rotL);rotL.rotation.y=Math.PI;
for(const [id,pivot,col] of [['semiEixoDireito',rotR,colors.direita],['semiEixoEsquerdo',rotL,colors.esquerda]]){const q=part(id,pivot),start=d.rS*(1-d.fracaoCone)-.2*m,end=d.shaftEnd;cylinder(shaftR,end-start,q,colors.aco,0,0,(end+start)/2);ring(shaftR*1.55,shaftR*1.01,1.4*m,q,col,end-.7*m);markers.push(cylinder(.35*m,.15*m,q,colors.marca,shaftR*.7,0,end+.075*m));}
const cross=part('pinoSatelites');const crossGeo=new T.CylinderGeometry(pinR,pinR,2*(R+1.4*m),48);crossGeo.rotateZ(Math.PI/2);mesh(crossGeo,colors.aco,cross);for(const side of [-1,1]){const head=new T.CylinderGeometry(pinR*1.35,pinR*1.35,.7*m,8);head.rotateZ(Math.PI/2);const q=mesh(head,colors.bronze,cross);q.position.x=side*(R+1.35*m);}
for(const side of [1,-1]){const id=side===1?'tampaDireita':'tampaEsquerda',q=part(id);shell.push(id);q.position.z=side*H;const holes=side===1&&d.tipo==='bloqueavel'?[[lockR,0,lockPin*1.10]]:[];ring(R+wall,shaftR*1.16,wall,q,colors.tampa,0,holes);ring(shaftR*1.6,shaftR*1.025,1.6*m,q,colors.bronze,side*(wall/2+.8*m));for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;cylinder(.64*m,.58*m,q,colors.aco,(R-.5*m)*Math.cos(a),(R-.5*m)*Math.sin(a),side*(wall/2+.29*m),6);}}
for(const [id,a] of [['janelaFrontal',0],['janelaTraseira',Math.PI]]){const q=part(id);shell.push(id);q.rotation.z=a;sector(R+wall,R,Math.PI*.22,2*H-wall,q,colors.porta);for(const zz of [-H*.64,H*.64]){const rib=sector(R+wall+.6*m,R+wall,Math.PI*.215,.8*m,q,colors.tampa);rib.position.z=zz-.4*m;}}
// Input flange is a direct carrier interface, not a hypoid final drive.
const drive=part('flangeEntrada');ring(R+2.5*m,R+wall-.2*m,1.25*m,drive,colors.porta,-H+1.4*m);for(let i=0;i<8;i++){const a=i*TAU/8;cylinder(.65*m,.65*m,drive,colors.bronze,(R+1.8*m)*Math.cos(a),(R+1.8*m)*Math.sin(a),-H+2.35*m,6);}
let lock; if(d.tipo==='bloqueavel'){const flange=part('flangeBloqueio',rotR),holes=Array.from({length:8},(_,i)=>[lockR*Math.cos(i*TAU/8),lockR*Math.sin(i*TAU/8),lockPin*1.12]);ring(lockR+1.6*m,shaftR*1.015,1.4*m,flange,colors.aco,H+5*m,holes);const guide=part('guiaBloqueio');// guide has a real bore; use same ring helper with local offset group
const q=new T.Group();guide.add(q);q.position.x=lockR;ring(lockPin*1.8,lockPin*1.04,2*m,q,colors.bronze,H+1.6*m);lock=part('pinoBloqueio');lock.position.set(lockR,0,H+1.0*m);cylinder(lockPin,3.2*m,lock,colors.lock);cylinder(lockPin*1.45,.55*m,lock,colors.lock,0,0,-1.85*m,8);}
for(const [id,p] of Object.entries(pecas)){bases[id]=p.position.clone();p.traverse(x=>{if(x.isMesh)mats.push({id,mat:x.material,color:x.material.color.clone()});});}
const points={centro:new T.Vector3(),entrada:new T.Vector3(R+2*m,0,-H+1.4*m),direita:new T.Vector3(0,0,d.shaftEnd),esquerda:new T.Vector3(0,0,-d.shaftEnd),contato:new T.Vector3(d.rL,0,d.rS),apoio:new T.Vector3(0,-R-wall,0)};
let last,disposed=false;function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=cinematica(t,{...o,...f,tipo:d.tipo,modulo:m,zLateral:d.zL,zSatelite:d.zS}),v=f.vista??'montado',ex=n(f.explodir??0,'explodir',0,1),hi=f.destaque??[],hide=f.ocultar??[],iso=f.isolar??null;if(!['montado','corte','transparente'].includes(v)||!Array.isArray(hi)||!Array.isArray(hide))throw RangeError('controles visuais');for(const id of [...hi,...hide,...(iso?[iso]:[]),...Object.keys(f.opacidade??{}),...Object.keys(f.deslocamentos??{})])if(!Object.hasOwn(pecas,id))throw RangeError('peça: '+id);
carrier.rotation.z=s.thetaPorta;right.p.rotation.z=right.base+s.thetaRelativa;left.p.rotation.z=left.base+s.thetaRelativa;sat1.p.rotation.z=sat1.base+s.thetaSatelite;sat2.p.rotation.z=sat2.base+s.thetaSatelite;rotR.rotation.z=s.thetaRelativa;rotL.rotation.set(0,Math.PI,0);rotL.rotateZ(s.thetaRelativa);
for(const [id,p] of Object.entries(pecas)){p.position.copy(bases[id]);p.visible=(!iso||iso===id)&&!hide.includes(id)&&!(v==='corte'&&id==='janelaFrontal');if(['planetariaDireita','planetariaEsquerda','satelite1','satelite2'].includes(id))p.position.z+=ex*9*m;else if(id.startsWith('semiEixo'))p.position.z+=ex*17*m;else if(id==='tampaDireita')p.position.z+=ex*15*m;else if(id==='tampaEsquerda'||id==='flangeEntrada')p.position.z-=ex*15*m;else if(id==='janelaFrontal')p.position.x+=ex*12*m;else if(id==='janelaTraseira')p.position.x-=ex*12*m;else if(id==='pinoSatelites')p.position.y+=ex*15*m;else if(id==='flangeBloqueio')p.position.z+=ex*20*m;else if(id==='guiaBloqueio')p.position.x+=ex*9*m;else if(id==='pinoBloqueio'){p.position.z+=(s.estado==='bloqueado'?3*m:0)+ex*24*m;}if(f.deslocamentos?.[id])p.position.add(new T.Vector3(...vec(f.deslocamentos[id],id)));}
for(const q of mats){const alpha=n(f.opacidade?.[q.id]??(v==='transparente'&&shell.includes(q.id)?.18:1),'opacidade',0,1);q.mat.color.copy(q.color);q.mat.emissive.setHex(hi.includes(q.id)?0xffae45:0);q.mat.emissiveIntensity=hi.includes(q.id)?.45:0;q.mat.opacity=alpha;q.mat.transparent=alpha<1;q.mat.depthWrite=alpha===1;}markers.forEach(x=>x.visible=f.marcadores!==false);last=s;return s;}
function ponto(id){if(!Object.hasOwn(points,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(points[id].clone());}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const x of owned)x.dispose();g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos:points,ponto,atualizar,estado:()=>({...last}),descartar};}
K[NS]=Object.freeze({versao:'1.0.0',dimensoes,cinematica,criar,criarAberto:o=>criar({...o,tipo:'aberto'}),criarBloqueavel:o=>criar({...o,tipo:'bloqueavel'})});})();

;
;(function(){if(typeof K["MPM02DiferenciaisV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02DiferenciaisV1",false);

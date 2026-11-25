;(function(){if(Object.hasOwn(K,"MPM02MotoresCAV1")||Object.hasOwn(window,"MPM02MotoresCAV1"))throw Error("Expanded namespace occupied: "+"MPM02MotoresCAV1");})();
(function(root){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function n(x,d,a,b,name){x=x??d;if(!Number.isFinite(x)||x<a||x>b)throw RangeError(name);return x;}
const types=['monofasico','trifasico','sincrono'],states=['normal','travado','aberto','rotorDanificado','desmontado'];
function modelo(o={}){const tipo=o.tipo??'trifasico';if(!types.includes(tipo))throw RangeError('tipo');const polos=n(o.polos,4,2,12,'polos');if(!Number.isInteger(polos)||polos%2)throw RangeError('polos pares');return {tipo,r:n(o.raio,.075,.025,.5,'raio'),L:n(o.comprimento,.15,.05,1,'comprimento'),escala:n(o.escala,8,.001,1e4,'escala'),polos,paresPolos:polos/2,R1:n(o.resistenciaEstator,2,.001,1e4,'R1'),R2:n(o.resistenciaRotor,1,.001,1e4,'R2'),X:n(o.reatancia,5,.001,1e4,'X a 60 Hz'),E:n(o.excitacao,100,0,1e4,'excitacao')};}
// Regime permanente a velocidade imposta; cada pose é independente. Modelo por fase sem ramo magnetizante.
function ramo(V,s,R1,R2,X){if(Math.abs(s)<1e-12)return {I:0,P:0,Q:0,gap:0,cu1:0,cu2:0};const den=Math.hypot(R1*s+R2,X*s),I=V*Math.abs(s)/den,gap=V*V*R2*s/(den*den),cu1=I*I*R1,cu2=I*I*R2;return {I,P:cu1+gap,Q:I*I*X,gap,cu1,cu2};}
function pose(t,f={},d=modelo()){t=n(t,0,0,1e7,'tempo');const estado=f.estado??'normal';if(!states.includes(estado))throw RangeError('estado');const hz=n(f.frequencia,60,1,400,'frequencia'),V=n(f.tensao,120,0,1000,'tensao RMS fase'),sentido=f.sentido??1;if(![-1,1].includes(sentido))throw RangeError('sentido');const tempoFisico=t*n(f.velocidade,1,0,100,'velocidade'),ws=TAU*hz/d.paresPolos,aberto=estado==='aberto'||estado==='desmontado',locked=estado==='travado',sync=d.tipo==='sincrono',mono=d.tipo==='monofasico',v=aberto?0:V,X=d.X*hz/60,R2=d.R2*(estado==='rotorDanificado'?3:1),slip=locked?1:sync?0:n(f.escorregamento,.04,0,1,'escorregamento'),w=ws*(1-slip)*sentido,delta=n(f.anguloCarga,30,-80,80,'anguloCarga')*Math.PI/180,field=sentido*ws*tempoFisico;let P=0,Q=0,cu1=0,cu2=0,torque=0,I=0,branches=[];
if(sync){if(!aberto&&!locked){const E=d.E*(estado==='rotorDanificado'?.5:1),ir=E*Math.sin(delta)/X,iq=-(v-E*Math.cos(delta))/X;I=Math.hypot(ir,iq);P=3*v*ir;Q=-3*v*iq;torque=P/ws*sentido;}}
else{const fwd=ramo(mono?v/Math.SQRT2:v,slip,d.R1,R2,X),rev=mono?ramo(v/Math.SQRT2,2-slip,d.R1,R2,X):null;branches=rev?[fwd,rev]:[fwd];const mult=mono?1:3;P=mult*(fwd.P+(rev?.P??0));Q=mult*(fwd.Q+(rev?.Q??0));cu1=mult*(fwd.cu1+(rev?.cu1??0));cu2=mult*(fwd.cu2+(rev?.cu2??0));torque=mult*(fwd.gap-(rev?.gap??0))/ws*sentido;I=v>0?Math.hypot(P,Q)/(mult*v):0;}
const theta=w*tempoFisico-(sync&&!locked?sentido*delta/d.paresPolos:0),pMech=torque*w,phi=TAU*hz*tempoFisico;return {tempo:t,tempoFisico,estado,tipo:d.tipo,frequencia:hz,tensao:v,polos:d.polos,escorregamento:slip,omega:w,rpm:w*60/TAU,rpmSincrona:ws*60/TAU*sentido,angulo:theta,anguloCampo:mono?0:field,anguloCarga:delta,torque,correnteRMS:I,potenciaEntrada:P,potenciaReativa:Q,potenciaMecanica:pMech,perdaEstator:cu1,perdaRotor:cu2,eficiencia:P>0&&pMech>=0?pMech/P:null,correntesIlustrativas:mono?[Math.SQRT2*I*Math.cos(phi-Math.atan2(Q,P))]:[0,1,2].map(k=>Math.SQRT2*I*Math.cos(phi-sentido*k*TAU/3-Math.atan2(Q,P))),ramos:branches,campoPulsante:mono?Math.cos(phi):null};}
const core={modelo,pose,ramo};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02MotoresCAV1)return;
function criar(o={}){const d=modelo(o),r=d.r,L=d.L,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),portas={},pontos={centro:[0,0,0],camera:[3*r,2*L,5*r]},rotors=[],markers=[],fields=[];let last,disposed=false;g.name='M02.048 '+d.tipo;g.scale.setScalar(d.escala);const green=0x739d87,steel=0x9fb2b6,copper=0xc68d58,dark=0x435d55,bronze=0xd4b176;
function part(id,ex=[0,0,0],cover=false,spin=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover,spin};if(spin)rotors.push(p);return p;}
function mesh(p,geo,col,pos=[0,0,0],metal=0){const ma=new T.MeshStandardMaterial({color:col,metalness:metal,roughness:.52,side:T.DoubleSide});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,s,c,pos,met=0)=>mesh(p,new T.BoxGeometry(...s),c,pos,met),cyl=(p,rr,h,c,pos,met=.35)=>mesh(p,new T.CylinderGeometry(rr,rr,h,40),c,pos,met),vec=x=>new T.Vector3(...x);
function ring(p,ri,ro,h,col,y,start=0,span=TAU){const shape=new T.Shape();if(span>=TAU-1e-9){shape.absarc(0,0,ro,0,TAU,false);const hole=new T.Path();hole.absarc(0,0,ri,0,TAU,true);shape.holes.push(hole);}else{shape.moveTo(ro*Math.cos(start),ro*Math.sin(start));for(let j=1;j<=48;j++){const a=start+span*j/48;shape.lineTo(ro*Math.cos(a),ro*Math.sin(a));}for(let j=48;j>=0;j--){const a=start+span*j/48;shape.lineTo(ri*Math.cos(a),ri*Math.sin(a));}shape.closePath();}const m=mesh(p,new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:48}),col,[0,y+h/2,0],.25);m.rotation.x=Math.PI/2;return m;}
function wire(p,pts,rad,col){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)),Math.min(1000,pts.length*2),rad,8,false),col,[0,0,0],.55);}
const front=part('carcacaFrente',[0,0,r*1.5],true),back=part('carcacaTras',[0,0,-r*1.5],true),top=part('tampaSuperior',[0,L*.65,0],true),bottom=part('tampaInferior',[0,-L*.65,0],true),shaft=part('eixo',[0,L*.9,0],false,true),rotor=part('rotor',[0,L*.5,0],false,true),stator=part('estator',[0,0,-r*.7]),bearing=part('rolamentos',[0,-L*.35,0]),base=part('base',[0,-L*.35,-r*.2]),mark=part('marcadores'),field=part('campo');
ring(front,r*.91,r,L,green,0,0,Math.PI);ring(back,r*.91,r,L,green,0,Math.PI,Math.PI);ring(top,r*.17,r,L*.065,green,L*.53);ring(bottom,r*.17,r,L*.065,green,-L*.53);for(const y of [-L*.43,L*.43]){ring(bearing,r*.095,r*.23,L*.075,steel,y);ring(bearing,r*.135,r*.17,L*.055,0x71877d,y);}
cyl(shaft,r*.09,L*1.56,steel,[0,L*.06,0],.7);cyl(rotor,r*.46,L*.68,dark,[0,0,0]);box(base,[r*2.25,L*.075,r*1.3],green,[0,-L*.64,-r*.25]);
ring(stator,r*.79,r*.9,L*.72,dark,0);
const slots=d.tipo==='monofasico'?d.polos*2:d.polos*3,colors=[0xc68d58,0xd5b16e,0xa96f51];
for(let j=0;j<slots;j++){const a=j*TAU/slots,co=d.tipo==='monofasico'?0:[0,2,1][j%3],p=part('bobinaEstator'+j,[Math.cos(a)*r*.55,0,Math.sin(a)*r*.55]);const tooth=part('denteEstator'+j,[Math.cos(a)*r*.45,0,Math.sin(a)*r*.45]);ring(tooth,r*.65,r*.79,L*.68,steel,0,a-TAU/slots*.25,TAU/slots*.5);const pts=Array.from({length:241},(_,i)=>{const u=i/240,q=TAU*10*u,rad=r*(.74+.055*Math.cos(q)),tang=r*.048*Math.sin(q);return [Math.cos(a)*rad-Math.sin(a)*tang,-L*.32+L*.64*u,Math.sin(a)*rad+Math.cos(a)*tang];});wire(p,pts,r*.009,colors[co]);}
if(d.tipo==='sincrono'){for(let j=0;j<d.polos;j++){const p=part('imaRotor'+j,[0,L*.25,0],false,true);ring(p,r*.46,r*.57,L*.66,j%2?0x689db3:0xc77d68,0,j*TAU/d.polos+.035,TAU/d.polos-.07);}}
else{const cage=part('gaiola',[0,L*.55,0],false,true);for(let j=0;j<24;j++){const a=j*TAU/24;wire(cage,[[r*.49*Math.cos(a),-L*.33,r*.49*Math.sin(a)],[r*.49*Math.cos(a+.06),0,r*.49*Math.sin(a+.06)],[r*.49*Math.cos(a+.12),L*.33,r*.49*Math.sin(a+.12)]],r*.022,bronze);}for(const y of [-L*.35,L*.35])ring(cage,r*.39,r*.54,L*.055,bronze,y);}
const termNames=d.tipo==='monofasico'?['L','N']:['U','V','W'];for(const [j,id] of termNames.entries()){const p=part('terminal'+j,[(j-1)*r*.3,0,r*.6]),pos=[(j-(termNames.length-1)/2)*r*.32,-L*.23,r*1.04];box(p,[r*.22,L*.12,r*.22],dark,pos);const m=cyl(p,r*.065,r*.25,bronze,[pos[0],pos[1],pos[2]+r*.12]);m.rotation.x=Math.PI/2;portas[id]={pos:[pos[0],pos[1],pos[2]+r*.245],normal:[0,0,1],part:'terminal'+j};pontos[id]=portas[id].pos;}
const arrow=part('vetorCampo');const arrowMesh=mesh(arrow,new T.ConeGeometry(r*.075,r*.19,16),0x87cde0,[0,0,0]);const stem=cyl(arrow,r*.019,r*.76,0x87cde0,[0,0,0]);stem.rotation.z=-Math.PI/2;stem.position.x=r*.18;arrowMesh.rotation.z=-Math.PI/2;arrowMesh.position.x=r*.65;
pontos.saidaEixo=[0,L*.84,0];pontos.rotor=[0,0,0];pontos.estator=[r*.78,0,0];for(let j=0;j<18;j++)markers.push(mesh(mark,new T.SphereGeometry(r*.022,8,6),0x9be4ef));for(let j=0;j<32;j++)fields.push(mesh(field,new T.SphereGeometry(r*.018,8,6),0x87cde0));
const mod=x=>((x%1)+1)%1;function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(vec(pontos[id]));}function porta(id){const p=portas[id];if(!p)throw RangeError('porta');g.updateWorldMatrix(true,true);const m=pecas[p.part].matrixWorld;return {tipo:'eletrica',pos:vec(p.pos).applyMatrix4(m).toArray(),normal:vec(p.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=n(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=set(f.destaque),iso=set(f.isolar);if(v==='isolado'&&!iso.size)for(const k of Object.keys(pecas))if(meta[k].spin)iso.add(k);for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.ex).multiplyScalar(ex);p.rotation.set(0,m.spin?st.angulo%TAU:0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const z=f[key]?.[id];if(z!==undefined){if(!Array.isArray(z)||z.length!==3||!z.every(Number.isFinite))throw RangeError(key);target.set(target.x+z[0],target.y+z[1],target.z+z[2]);}}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='carcacaFrente')&&!(id==='marcadores'&&(!f.marcadores||ex>0||Math.abs(st.correnteRMS)<1e-10))&&!((id==='campo'||id==='vetorCampo')&&(!f.campo||ex>0||st.tensao===0));p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf4c98c),.6);ma.opacity=v==='transparente'&&meta[id].cover?.18:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}
for(let j=0;j<markers.length;j++){const u=mod(j/markers.length+st.tempoFisico*Math.sign(st.correnteRMS)*.7),a=TAU*u;markers[j].position.set(r*.62*Math.cos(a),L*.27*Math.sin(a),r*.62*Math.sin(a));}for(let j=0;j<fields.length;j++){const a=TAU*j/fields.length,rad=r*(.59+.035*Math.cos(d.polos*(a+st.anguloCampo)));fields[j].position.set(rad*Math.cos(a),0,rad*Math.sin(a));}arrow.rotation.y=d.tipo==='monofasico'?(st.campoPulsante<0?Math.PI:0):st.anguloCampo%TAU;arrow.scale.setScalar(d.tipo==='monofasico'?Math.max(.001,Math.abs(st.campoPulsante)):1);last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02MotoresCAV1={...core,versao:'1.0.0',criar,criarMonofasico:o=>criar({...o,tipo:'monofasico'}),criarTrifasico:o=>criar({...o,tipo:'trifasico'}),criarSincrono:o=>criar({...o,tipo:'sincrono'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02MotoresCAV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02MotoresCAV1",false);

;(function(){if(Object.hasOwn(K,"MPM02MotoresCCV1")||Object.hasOwn(window,"MPM02MotoresCCV1"))throw Error("Expanded namespace occupied: "+"MPM02MotoresCCV1");})();
(function(root){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function n(x,d,a,b,name){x=x??d;if(!Number.isFinite(x)||x<a||x>b)throw RangeError(name);return x;}
const types=['escovas','bldc'],states=['normal','travado','aberto','perdaTorque','desmontado'];
function modelo(o={}){const tipo=o.tipo??'escovas';if(!types.includes(tipo))throw RangeError('tipo');const r=n(o.raio,.045,.01,.3,'raio'),L=n(o.comprimento,.09,.025,.6,'comprimento');return {tipo,r,L,escala:n(o.escala,12,.001,1e4,'escala'),R:n(o.resistencia,2,.001,1e4,'resistencia'),K:n(o.constanteMotor,.08,.00001,100,'constanteMotor'),J:n(o.inercia,.0002,1e-9,10,'inercia'),b:n(o.atrito,.00015,0,100,'atrito'),paresPolos:tipo==='bldc'?2:1};}
// Equivalente DC médio, elétrica quase estática. Carga viscosa, condições constantes desde t=0.
function pose(t,f={},d=modelo()){t=n(t,0,0,1e7,'tempo');const estado=f.estado??'normal';if(!states.includes(estado))throw RangeError('estado');const v=n(f.tensao,12,-1000,1000,'tensao'),duty=n(f.duty,1,0,1,'duty'),sentido=n(f.sentido,1,-1,1,'sentido'),speed=n(f.velocidade,1,0,100,'velocidade'),T=t*speed,V=v*duty*sentido,K=d.K*(estado==='perdaTorque'?.4:1),B=d.b+n(f.cargaViscosa,.0007,0,100,'cargaViscosa'),open=estado==='aberto'||estado==='desmontado',locked=estado==='travado';let w0=n(f.omegaInicial,0,-1e5,1e5,'omegaInicial'),angle0=n(f.anguloInicial,0,-1e9,1e9,'anguloInicial');if(locked)w0=0;
const D=B+(open?0:K*K/d.R),A=open?0:K*V/d.R,rate=D/d.J,winf=D>0?A/D:w0,decay=-Math.expm1(-rate*T);const w=locked?0:w0+(winf-w0)*decay;const theta=angle0+(locked?0:rate===0?w0*T:w0*T+(winf-w0)*(T-decay/rate));const E=K*w,I=open?0:(V-E)/d.R,torque=K*I,load=(B-d.b)*w,friction=d.b*w,acc=locked?0:(torque-B*w)/d.J,Pin=open?0:V*I,Cu=I*I*d.R,Pshaft=load*w,Pfr=friction*w,Pkin=d.J*w*acc;const phi=((theta*d.paresPolos%TAU)+TAU)%TAU,sector=Math.min(5,Math.floor(phi/(TAU/6))),pair=[[0,1],[0,2],[1,2],[1,0],[2,0],[2,1]][sector],phases=[0,0,0];if(d.tipo==='bldc'){phases[pair[0]]=I;phases[pair[1]]=-I;}
return {tempo:t,tempoFisico:T,estado,tensao:open?0:V,tensaoTerminais:open?E:V,corrente:I,forcaContraEletromotriz:E,omega:w,rpm:w*60/TAU,angulo:theta,torque,torqueCarga:load,torqueAtrito:friction,torqueReacao:locked?-torque:0,aceleracao:acc,potenciaEntrada:Pin,perdaCobre:Cu,potenciaEixo:Pshaft,perdaAtrito:Pfr,potenciaInercia:Pkin,energiaCinetica:d.J*w*w/2,eficienciaInstantanea:Pin>0?Pshaft/Pin:null,setor:sector,correntesFasesIlustrativas:phases};}
const core={modelo,pose};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02MotoresCCV1)return;
function criar(o={}){const d=modelo(o),r=d.r,L=d.L,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),portas={},pontos={centro:[0,0,0],camera:[3*r,2*L,5*r]},rotors=[],markers=[],fields=[];let last,disposed=false;g.name='M02.047 '+d.tipo;g.scale.setScalar(d.escala);const green=0x739d87,steel=0x9fb2b6,copper=0xc68d58,dark=0x435d55,bronze=0xd4b176;
function part(id,ex=[0,0,0],cover=false,spin=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover,spin};if(spin)rotors.push(p);return p;}
function mesh(p,geo,col,pos=[0,0,0],metal=0){const ma=new T.MeshStandardMaterial({color:col,metalness:metal,roughness:.52,side:T.DoubleSide});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,s,c,pos,met=0)=>mesh(p,new T.BoxGeometry(...s),c,pos,met),cyl=(p,rr,h,c,pos,met=.35)=>mesh(p,new T.CylinderGeometry(rr,rr,h,40),c,pos,met),vec=x=>new T.Vector3(...x);
function ring(p,ri,ro,h,col,y,start=0,span=TAU){const shape=new T.Shape();shape.moveTo(ro*Math.cos(start),ro*Math.sin(start));for(let j=1;j<=64;j++){const a=start+span*j/64;shape.lineTo(ro*Math.cos(a),ro*Math.sin(a));}for(let j=64;j>=0;j--){const a=start+span*j/64;shape.lineTo(ri*Math.cos(a),ri*Math.sin(a));}shape.closePath();const m=mesh(p,new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}),col,[0,y+h/2,0],.25);m.rotation.x=Math.PI/2;return m;}
function wire(p,pts,rad,col){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)),Math.min(1000,pts.length*2),rad,8,false),col,[0,0,0],.55);}
const front=part('carcacaFrente',[0,0,r*1.5],true),back=part('carcacaTras',[0,0,-r*1.5],true),top=part('tampaSuperior',[0,L*.65,0],true),bottom=part('tampaInferior',[0,-L*.65,0],true),shaft=part('eixo',[0,L*.9,0],false,true),rotor=part('rotor',[0,L*.5,0],false,true),stator=part('estator',[0,0,-r*.7]),bearing=part('rolamentos',[0,-L*.35,0]),base=part('base',[0,-L*.35,-r*.2]),mark=part('marcadores'),field=part('campo');
ring(front,r*.91,r,L,green,0,0,Math.PI);ring(back,r*.91,r,L,green,0,Math.PI,Math.PI);ring(top,r*.17,r,L*.065,green,L*.53);ring(bottom,r*.17,r,L*.065,green,-L*.53);for(const y of [-L*.43,L*.43]){ring(bearing,r*.095,r*.23,L*.075,steel,y);ring(bearing,r*.135,r*.17,L*.055,0x71877d,y);}
cyl(shaft,r*.09,L*1.56,steel,[0,L*.06,0],.7);cyl(rotor,r*.43,L*.68,dark,[0,0,0]);box(base,[r*2.25,L*.075,r*1.3],green,[0,-L*.64,-r*.25]);
for(let j=0;j<4;j++){const a=(j+.5)*Math.PI/2;ring(stator,r*.74,r*.9,L*.72,dark,0,a-.59,1.18);}
if(d.tipo==='escovas'){
 for(let j=0;j<2;j++){const a=j*Math.PI;const p=part('imaEstator'+j,[Math.cos(a)*r*.7,0,Math.sin(a)*r*.7]);ring(p,r*.66,r*.74,L*.63,j?0x689db3:0xc77d68,0,a-.85,1.7);}
 for(let j=0;j<3;j++){const a=j*TAU/3,p=part('bobinaRotor'+j,[Math.cos(a)*r*.65,0,Math.sin(a)*r*.65],false,true);const pts=Array.from({length:241},(_,i)=>{const u=i/240,q=TAU*10*u;return [Math.cos(a)*(r*.47+r*.018*Math.cos(q))-Math.sin(a)*r*.16*Math.sin(q),-L*.34+L*.68*u,Math.sin(a)*(r*.47+r*.018*Math.cos(q))+Math.cos(a)*r*.16*Math.sin(q)];});wire(p,pts,r*.016,copper);}
 const comm=part('comutador',[0,-L*.5,0],false,true);for(let j=0;j<6;j++)ring(comm,r*.092,r*.24,L*.13,bronze,-L*.39,j*TAU/6+.035,TAU/6-.07);for(let j=0;j<2;j++){const p=part('escova'+j,[(j?1:-1)*r*.7,0,0]);box(p,[r*.23,L*.09,r*.15],0x3a4442,[(j?1:-1)*r*.355,-L*.39,0]);box(p,[r*.12,L*.14,r*.21],steel,[(j?1:-1)*r*.51,-L*.39,0]);}
}else{
 for(let j=0;j<4;j++){const p=part('imaRotor'+j,[0,L*.25,0],false,true);ring(p,r*.43,r*.56,L*.68,j%2?0x6b9db4:0xcb806d,0,j*TAU/4+.04,TAU/4-.08);}
 for(let j=0;j<6;j++){const a=j*TAU/6,p=part('bobinaEstator'+j,[Math.cos(a)*r*.55,0,Math.sin(a)*r*.55]);const pts=Array.from({length:241},(_,i)=>{const u=i/240,q=TAU*12*u,rad=r*(.72+.10*Math.cos(q));return [Math.cos(a)*rad-Math.sin(a)*r*.12*Math.sin(q),-L*.32+L*.64*u,Math.sin(a)*rad+Math.cos(a)*r*.12*Math.sin(q)];});wire(p,pts,r*.012,copper);}
 const drv=part('controlador',[0,-L*.7,r*.5]);box(drv,[r*1.05,L*.045,r*.5],0x4f8d71,[0,-L*.43,r*.45]);for(let j=0;j<6;j++)box(drv,[r*.11,L*.035,r*.13],dark,[(j%3-1)*r*.25,-L*.4,r*(.32+Math.floor(j/3)*.24)]);
}
for(const [j,id] of ['positivo','negativo'].entries()){const p=part('terminal'+j,[(j?1:-1)*r*.3,0,r*.6]),pos=[(j?1:-1)*r*.36,-L*.23,r*1.04];box(p,[r*.22,L*.12,r*.22],dark,pos);const m=cyl(p,r*.065,r*.25,bronze,[pos[0],pos[1],pos[2]+r*.12]);m.rotation.x=Math.PI/2;portas[id]={pos:[pos[0],pos[1],pos[2]+r*.245],normal:[0,0,1],part:'terminal'+j};pontos[id]=portas[id].pos;}
pontos.saidaEixo=[0,L*.84,0];pontos.rotor=[0,0,0];pontos.estator=[r*.78,0,0];
for(let j=0;j<18;j++)markers.push(mesh(mark,new T.SphereGeometry(r*.035,8,6),0x9be4ef));for(let j=0;j<32;j++)fields.push(mesh(field,new T.SphereGeometry(r*.026,8,6),0x87cde0));
const mod=x=>((x%1)+1)%1;function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(vec(pontos[id]));}function porta(id){const p=portas[id];if(!p)throw RangeError('porta');g.updateWorldMatrix(true,true);const m=pecas[p.part].matrixWorld;return {tipo:'eletrica',pos:vec(p.pos).applyMatrix4(m).toArray(),normal:vec(p.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=n(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=set(f.destaque),iso=set(f.isolar);if(v==='isolado'&&!iso.size)for(const k of Object.keys(pecas))if(meta[k].spin)iso.add(k);for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.ex).multiplyScalar(ex);p.rotation.set(0,m.spin?st.angulo%TAU:0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const z=f[key]?.[id];if(z!==undefined){if(!Array.isArray(z)||z.length!==3||!z.every(Number.isFinite))throw RangeError(key);target.set(target.x+z[0],target.y+z[1],target.z+z[2]);}}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='carcacaFrente')&&!(id==='marcadores'&&(!f.marcadores||ex>0||Math.abs(st.corrente)<1e-10))&&!(id==='campo'&&(!f.campo||ex>0));p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf4c98c),.6);ma.opacity=v==='transparente'&&meta[id].cover?.18:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}
for(let j=0;j<markers.length;j++){const u=mod(j/markers.length+st.tempoFisico*Math.sign(st.corrente)*.7),a=TAU*u;markers[j].position.set(r*.62*Math.cos(a),L*.27*Math.sin(a),r*.62*Math.sin(a));}for(let j=0;j<fields.length;j++){const a=TAU*j/fields.length+(d.tipo==='bldc'?st.angulo:0),rad=r*(.59+.055*Math.sin(4*a));fields[j].position.set(rad*Math.cos(a),0,rad*Math.sin(a));}last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02MotoresCCV1={...core,versao:'1.0.0',criar,criarEscovas:o=>criar({...o,tipo:'escovas'}),criarBLDC:o=>criar({...o,tipo:'bldc'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02MotoresCCV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02MotoresCCV1",false);

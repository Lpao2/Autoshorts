;(function(){if(Object.hasOwn(K,"MPM02VolantesV1")||Object.hasOwn(window,"MPM02VolantesV1"))throw Error("Expanded namespace occupied: "+"MPM02VolantesV1");})();
/* M02.020 — Volantes de inércia. SI, Y para cima, rotação Z. Three.js r160. */
(function(root){'use strict';
const TAU=2*Math.PI, TYPES=['disco','raios','aro'], STATES=['livre','pulsante','acelerando','freando','travado','desacoplado'];
function num(v,def,min,max,label){v=v===undefined?def:v;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw RangeError(label+' fora do intervalo');return v;}
function dimensoes(o={}){
 const tipo=o.tipo??'disco';if(!TYPES.includes(tipo))throw RangeError('tipo inválido');
 const R=num(o.raio,.12,.03,.8,'raio'),esp=num(o.espessura,.2*R,.02*R,.6*R,'espessura'),massa=num(o.massa,4,.05,500,'massa'),n=num(o.raios,6,3,12,'raios');if(!Number.isInteger(n))throw RangeError('raios inteiros');
 const bore=.14*R,hub=.27*R,inner=(tipo==='aro'?.82:.68)*R; const fraction=tipo==='aro'?.18:.32;
 const parts=tipo==='disco'?[{id:'disco',a:bore,b:R,f:1}]:[{id:'cubo',a:bore,b:hub,f:1},{id:'aro',a:inner,b:R,f:1},...Array.from({length:n},(_,i)=>({id:'raio'+(i+1),a:hub,b:inner,f:fraction/n,phi:i*TAU/n}))];
 const area=parts.reduce((s,p)=>s+Math.PI*p.f*(p.b*p.b-p.a*p.a),0),densidade=massa/(area*esp);
 const distribuicao=parts.map(p=>{const mass=densidade*esp*Math.PI*p.f*(p.b*p.b-p.a*p.a);return {...p,massa:mass,inercia:mass*(p.a*p.a+p.b*p.b)/2};});
 const inercia=distribuicao.reduce((s,p)=>s+p.inercia,0);return {tipo,R,esp,massa,n,bore,hub,inner,fraction,distribuicao,inercia,densidade,raioGiracao:Math.sqrt(inercia/massa)};
}
function cinematica(t,o={},d=dimensoes(o)){
 if(!Number.isFinite(t))throw RangeError('tempo inválido');t=Math.max(0,t);
 const estado=o.estado??'pulsante';if(!STATES.includes(estado))throw RangeError('estado inválido');
 const rpm=num(o.rpm,60,-10000,10000,'rpm'),dir=num(o.direcao,1,-1,1,'direcao');if(Math.abs(dir)!==1)throw RangeError('direção ±1');
 const T=num(o.torque,.08,0,10000,'torque'),A=num(o.amplitude,.16,0,10000,'amplitude'),f=num(o.frequencia,1,.01,100,'frequência'),fase=num(o.fase,0,-1e6,1e6,'fase'),theta0=num(o.anguloInicial,0,-1e9,1e9,'ângulo inicial');
 const w0=rpm*TAU/60*dir,I=d.inercia,nu=TAU*f;let w=w0,theta=theta0+w0*t,M=0,est=estado,parada=null;
 if(estado==='pulsante') {M=dir*(T+A*Math.sin(nu*t+fase));w=w0+dir*(T*t+A*(Math.cos(fase)-Math.cos(nu*t+fase))/nu)/I;theta=theta0+w0*t+dir*(T*t*t/2+A*(t*Math.cos(fase)/nu-(Math.sin(nu*t+fase)-Math.sin(fase))/(nu*nu)))/I;}
 if(estado==='acelerando'){M=dir*T;w=w0+M*t/I;theta=theta0+w0*t+M*t*t/(2*I);}
 if(estado==='freando'){const a=T/I;parada=a>0?Math.abs(w0)/a:null;const u=parada===null?t:Math.min(t,parada);theta=theta0+w0*u-Math.sign(w0)*a*u*u/2;w=Math.sign(w0)*Math.max(0,Math.abs(w0)-a*u);M=w===0?0:-Math.sign(w0)*T;if(w===0)est='parado';}
 if(estado==='travado'){w=0;theta=theta0;est='travado';}
 const energia=.5*I*w*w,energiaInicial=.5*I*w0*w0;
 return {estado,etapa:est,t,angulo:theta,omega:w,rpm:w*60/TAU,torque:M,aceleracao:M/I,inercia:I,energia,energiaInicial,variacaoEnergia:energia-energiaInicial,potencia:M*w,tempoParada:parada,raioGiracao:d.raioGiracao};
}
const api={dimensoes,cinematica};if(typeof module==='object'&&module.exports)module.exports=api;
if(!root||!root.THREE||!root.K)return;const T=root.THREE,K=root.K;
if(K.MPM02VolantesV1)return;
function criar(o={}){
 const d=dimensoes(o),R=d.R,e=d.esp,scale=num(o.escala,1,.01,100,'escala'),g=new T.Group(),pecas={},meta={},materials=new Set(),geometries=new Set();g.name='M02.020 '+d.tipo;g.scale.setScalar(scale);
 const color={steel:0xa9bcc2,green:0x668e7e,bronze:0xc6a369,dark:0x53666c,amber:0xe7b85e,wood:0x9b8269};
 function part(id,spin=false,expl=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={spin,expl,cover};return p;}
 function mesh(p,geo,c,pos=[0,0,0],rough=.48){const mat=new T.MeshStandardMaterial({color:color[c]??c,roughness:rough,metalness:c==='wood'?0:.45});const m=new T.Mesh(geo,mat);m.position.fromArray(pos);m.castShadow=true;m.receiveShadow=true;p.add(m);materials.add(mat);geometries.add(geo);m.userData.baseColor=mat.color.clone();return m;}
 function ann(a,b,depth,phi=0,span=TAU){const path=new T.Shape(),n=Math.max(12,Math.ceil(128*span/TAU));const full=span>=TAU-1e-9;
  if(full){path.absarc(0,0,b,0,TAU,false);if(a>0){const h=new T.Path();h.absarc(0,0,a,0,TAU,true);path.holes.push(h);}}
  else {const start=phi-span/2,end=phi+span/2;path.moveTo(b*Math.cos(start),b*Math.sin(start));for(let i=1;i<=n;i++){const q=start+span*i/n;path.lineTo(b*Math.cos(q),b*Math.sin(q));}for(let i=n;i>=0;i--){const q=start+span*i/n;path.lineTo(a*Math.cos(q),a*Math.sin(q));}path.closePath();}
  const geo=new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:64});geo.translate(0,0,-depth/2);return geo;}
 function cylinder(p,r,len,c,pos){const m=mesh(p,new T.CylinderGeometry(r,r,len,48),c,pos);m.rotation.x=Math.PI/2;return m;}
 function box(p,x,y,z,c,pos){return mesh(p,new T.BoxGeometry(x,y,z),c,pos);}
 for(const p of d.distribuicao){const phi=p.phi??0,radial=p.id.startsWith('raio')?.22*R:0;const group=part(p.id,true,[radial*Math.cos(phi),radial*Math.sin(phi),p.id==='cubo'?-.8*R:p.id==='aro'?.8*R:0]);mesh(group,ann(p.a,p.b,e,phi,TAU*p.f),p.id==='aro'?'steel':p.id==='cubo'?'bronze':'green');}
 const eixo=part('eixo',true,[0,0,-1.6*R]);cylinder(eixo,d.bore,2.6*R,'steel',[0,0,0]);
 // Mancais anulares, eixo dentro do furo; pedestal fora da trajetória radial do rotor.
 for(const sign of [-1,1]){const id=sign<0?'mancalTraseiro':'mancalFrontal',p=part(id,false,[0,0,sign*.75*R]);const z=sign*.9*R;mesh(p,ann(d.bore*1.035,.30*R,.20*R),'bronze',[0,0,z]);mesh(p,ann(.30*R,.40*R,.23*R),'green',[0,0,z]);box(p,.47*R,1.02*R,.23*R,'green',[0,-.88*R,z]);box(p,.83*R,.12*R,.42*R,'steel',[0,-1.42*R,z]);}
 const base=part('base',false,[0,-.65*R,0]);box(base,2.65*R,.18*R,2.65*R,'wood',[0,-1.57*R,0]);
 const prot=part('protecao',false,[0,1.1*R,0],true);mesh(prot,ann(1.04*R,1.12*R,e+R*.4,Math.PI/2,Math.PI),'green');
 const lamp=part('marcaRotor',true,[0,0,e*.7]);mesh(lamp,new T.SphereGeometry(.033*R,16,12),'amber',[.91*R,0,e/2+.027*R]);
 const markers=part('marcadores');const kr=d.raioGiracao;mesh(markers,ann(kr-.006*R,kr+.006*R,.009*R),'amber',[0,0,e/2+.07*R]);
 let disposed=false,last;
 const points={centro:[0,0,0],entrada:[0,0,-1.3*R],saida:[0,0,1.3*R],aro:[R,0,0],base:[0,-1.57*R,0],raioGiracao:[kr,0,e/2+.07*R],camera:[1.9*R,1.2*R,4*R]};
 function ponto(id){if(!points[id])throw RangeError('ponto inexistente');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}
 function atualizar(t,f={}){if(disposed)throw Error('objeto descartado');const q={...o,...f};last=cinematica(t,q,d);const vista=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(vista))throw RangeError('vista inválida');const ex=num(f.explodir,0,0,1,'explodir');const selected=v=>new Set(typeof v==='string'?[v]:Array.isArray(v)?v:[]),isolate=selected(f.isolar),highlight=selected(f.destaque);for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.fromArray(m.expl.map(x=>x*ex));p.rotation.set(0,0,m.spin?last.angulo:0);if(m.spin)p.position.applyAxisAngle(new T.Vector3(0,0,1),last.angulo);const offset=f.offsets?.[id];if(offset!==undefined){if(!Array.isArray(offset)||offset.length!==3||!offset.every(Number.isFinite))throw RangeError('offset inválido');p.position.add(new T.Vector3(...offset));}p.visible=(!isolate.size||isolate.has(id))&&!(m.cover&&vista==='corte')&&(id!=='marcadores'||!!f.marcadores||isolate.has(id));p.traverse(x=>{if(!x.isMesh)return;const mat=x.material;mat.color.copy(x.userData.baseColor);if(highlight.has(id))mat.color.lerp(new T.Color(0xffc35c),.55);mat.opacity=vista==='transparente'&&m.cover?.22:1;mat.transparent=mat.opacity<1;mat.depthWrite=mat.opacity===1;});}return last;}
 function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const x of geometries)x.dispose();for(const x of materials)x.dispose();g.clear();}
 atualizar(0);return {g,pecas,dimensoes:d,pontos:points,ponto,atualizar,estado:()=>last,descartar};
}
Object.assign(api,{criar,criarDisco:o=>criar({...o,tipo:'disco'}),criarRaios:o=>criar({...o,tipo:'raios'}),criarAro:o=>criar({...o,tipo:'aro'})});K.MPM02VolantesV1=Object.freeze(api);
})(typeof window!=='undefined'?window:null);

;
;(function(){if(typeof K["MPM02VolantesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02VolantesV1",false);

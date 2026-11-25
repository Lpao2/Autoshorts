;(function(){if(Object.hasOwn(K,"MPM02ArticulacoesV1")||Object.hasOwn(window,"MPM02ArticulacoesV1"))throw Error("Expanded namespace occupied: "+"MPM02ArticulacoesV1");})();
/* M02.010 | Three.js r160 | independent original extension */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,RAD=PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function n(v,d,a,b,k){v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k+' fora dos limites');return v;}
const tipos=['dobradica','garfo','esferica'];
function dimensoes(o={}){const tipo=o.tipo??'dobradica';if(!tipos.includes(tipo))throw RangeError('tipo');const tamanho=n(o.tamanho,.10,.04,.25,'tamanho'),r=tamanho/.10;
 const max=tipo==='dobradica'?145:tipo==='garfo'?75:28;
 return Object.freeze({tipo,tamanho,r,escala:n(o.escala,1,.001,100,'escala'),anguloMax:n(o.anguloMax,max,0,max,'anguloMax'),frequencia:n(o.frequencia,.25,0,4,'frequencia'),pinoRaio:.006*r,esferaRaio:.025*r,aberturaSoquete:55,hasteRaio:.006*r});}
function cinematica(t,d,f={}){t=n(t,0,-1e9,1e9,'tempo');const estado=f.estado??'normal';if(!['normal','travada','desmontada'].includes(estado))throw RangeError('estado');const dir=n(f.direcao,1,-1,1,'direcao');if(Math.abs(dir)!==1)throw RangeError('direcao');const hz=n(f.frequencia,d.frequencia,0,4,'frequencia'),fase=n(f.fase,0,-1e6,1e6,'fase'),w=dir*TAU*hz*t+fase;
 const lo=d.tipo==='garfo'?-d.anguloMax:0,hi=d.anguloMax,auto=d.tipo==='garfo'?hi*Math.sin(w):hi*(1-Math.cos(w))/2;
 const solicitado=n(f.angulo,auto,-360,360,'angulo');const raw=estado==='travada'?n(f.anguloTravado,0,-360,360,'anguloTravado'):estado==='desmontada'?0:solicitado;
 const angulo=clamp(raw,lo,hi), azimute=d.tipo==='esferica'?n(estado==='travada'?f.azimuteTravado:f.azimute,0,-36000,36000,'azimute'):0,torcao=d.tipo==='esferica'?n(estado==='travada'?f.torcaoTravada:f.torcao,0,-36000,36000,'torcao'):0;
 const a=angulo*RAD,b=azimute*RAD;const eixo=d.tipo==='esferica'?[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)]:[Math.cos(a),Math.sin(a),0];
 return Object.freeze({estado,angulo,theta:a,azimute,torcao,eixo:Object.freeze(eixo),limitado:angulo!==raw,conectado:estado!=='desmontada',grausLiberdade:estado==='normal'?(d.tipo==='esferica'?3:1):estado==='travada'?0:null});}
function pontosLocais(d,s,ex=0){const k=d.r,ball=d.tipo==='esferica',dis=s.conectado?0:1,delta=ball?[0,(.085*ex+.11*dis)*k,0]:[0,.045*dis*k,.11*ex*k+.065*dis*k]; const len=(ball?.078:d.tipo==='garfo'?.085:.043)*k;return {pivo:[0,0,0],fixacaoFixa:ball?[0,-.045*k,0]:[(d.tipo==='garfo'?-.080:-.043)*k,0,0],fixacaoMovel:s.eixo.map((v,i)=>v*len+delta[i]),apoio:ball?[0,-.0575*k,0]:[0,-.016*k,0],eixo:d.tipo==='esferica'?s.eixo.slice():[0,0,1]};}
function criar(o={}){const T=root.THREE;if(!T)throw Error('Three.js necessário');const d=dimensoes(o),k=d.r,g=new T.Group();g.name='M02.010_'+d.tipo;g.scale.setScalar(d.escala);const modelo=new T.Group();modelo.scale.setScalar(k);g.add(modelo);
 const pecas={},materials={},geos=new Set(),mats=new Set();const C={aco:0xb7c5c9,verde:0x598779,escuro:0x405459,ambar:0xdca65c,bronze:0xaf8559,...o.cores};
 function group(id){const p=new T.Group();p.name=id;modelo.add(p);pecas[id]=p;materials[id]=[];return p;}
 function mat(id,color,metal=.45){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:.43,emissive:0});materials[id].push(m);mats.add(m);return m;}
 function mesh(id,geo,m,x=0,y=0,z=0){geos.add(geo);const p=new T.Mesh(geo,m);p.position.set(x,y,z);p.castShadow=p.receiveShadow=true;pecas[id].add(p);return p;}
 function cylinder(id,r,h,m,x=0,y=0,z=0,axis='z',segments=36){const p=mesh(id,new T.CylinderGeometry(r,r,h,segments),m,x,y,z);if(axis==='z')p.rotation.x=PI/2;return p;}
 function box(id,x,y,z,m,px,py,pz){return mesh(id,new T.BoxGeometry(x,y,z),m,px,py,pz);}
 function rounded(x0,y0,x1,y1,r){const s=new T.Shape();s.moveTo(x0+r,y0);s.lineTo(x1-r,y0);s.quadraticCurveTo(x1,y0,x1,y0+r);s.lineTo(x1,y1-r);s.quadraticCurveTo(x1,y1,x1-r,y1);s.lineTo(x0+r,y1);s.quadraticCurveTo(x0,y1,x0,y1-r);s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);s.closePath();return s;}
 function hole(s,x,y,r){const p=new T.Path();p.absarc(x,y,r,0,TAU,true);s.holes.push(p);}
 function ext(id,s,dep,m,x=0,y=0,z=0,b=.0006){const geo=new T.ExtrudeGeometry(s,{depth:dep-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:2,steps:1,curveSegments:24});geo.translate(0,0,-(dep-2*b)/2);return mesh(id,geo,m,x,y,z);}
 function ring(id,ro,ri,h,m,x=0,y=0,z=0){const s=new T.Shape();s.absarc(0,0,ro,0,TAU,false);hole(s,0,0,ri);return ext(id,s,h,m,x,y,z,0);}
 group('fixa');group('movel');const fm=mat('fixa',C.verde),mm=mat('movel',C.verde),fe=mat('fixa',C.aco,.65),me=mat('movel',C.aco,.65);
 if(d.tipo==='dobradica'){
  for(const [id,sign,m,edge] of [['fixa',-1,fm,fe],['movel',1,mm,me]]){const s=rounded(sign<0?-.064:.012,-.050,sign<0?-.012:.064,.050,.007);for(const z of [-.032,0,.032])hole(s,sign*.043,z,.005);const plate=ext(id,s,.005,m);plate.rotation.x=PI/2;
   const positions=sign<0?[-.040,0,.040]:[-.020,.020];for(const z of positions){ring(id,.012,.0065,.018,edge,0,0,z);box(id,.013,.005,.016,m,sign*.0135,0,z);} }
  group('pino');const pm=mat('pino',C.aco,.7);cylinder('pino',.006,.105,pm);cylinder('pino',.010,.004,mat('pino',C.ambar),0,0,.0545);cylinder('pino',.008,.003,pm,0,0,-.054);
 }else if(d.tipo==='garfo'){
  // Fork plates flank the central tongue; all holes coaxial at origin.
  const fs=rounded(-.080,-.019,.022,.019,.017);hole(fs,0,0,.0065);for(const z of [-.019,.019]){ext('fixa',fs,.010,fm,0,0,z);ring('fixa',.012,.0065,.003,fe,0,0,z+Math.sign(z)*.0065);}
  box('fixa',.030,.032,.028,fm,-.064,0,0);const ms=rounded(-.020,-.017,.105,.017,.016);hole(ms,0,0,.0065);hole(ms,.085,0,.006);ext('movel',ms,.020,mm);for(const z of [-.0115,.0115])ring('movel',.013,.0065,.003,me,0,0,z);
  group('pino');const pm=mat('pino',C.aco,.7);cylinder('pino',.006,.057,pm);cylinder('pino',.011,.004,mat('pino',C.ambar),0,0,.0305);cylinder('pino',.009,.003,pm,0,0,-.030);
 }else{
  // Socket wall is a revolved closed section, open around +Y (55°).
  const pts=[],ro=.033,ri=.0257,alpha=55*RAD;for(let j=44;j>=0;j--){const a=alpha+(PI-alpha)*j/44;pts.push(new T.Vector2(ro*Math.sin(a),ro*Math.cos(a)));}for(let j=0;j<=44;j++){const a=alpha+(PI-alpha)*j/44;pts.push(new T.Vector2(ri*Math.sin(a),ri*Math.cos(a)));}pts.push(pts[0].clone());mesh('fixa',new T.LatheGeometry(pts,64),fm);
  cylinder('fixa',.019,.024,fe,0,-.042,0,'y');cylinder('fixa',.024,.007,fm,0,-.054,0,'y',12);
  group('revestimento');const lining=mat('revestimento',C.bronze,.55); // thin ring at lip, outside the ball clearance
  const lip=ring('revestimento',ro*Math.sin(alpha)+.001,ri*Math.sin(alpha),.002,lining,0,ro*Math.cos(alpha),0);lip.rotation.x=PI/2;
  mesh('movel',new T.SphereGeometry(.025,48,32),me);cylinder('movel',.006,.055,me,0,.042,0,'y');cylinder('movel',.009,.012,mm,0,.072,0,'y',6);
 }
 group('marcadores');const mark=mat('marcadores',C.ambar,.12);for(const name of ['pivo','fixacaoFixa','fixacaoMovel']){const p=mesh('marcadores',new T.SphereGeometry(.0035,16,12),mark);p.name=name;}
 // axis indicator separate from mechanism, hidden by default
 group('eixo');const em=mat('eixo',C.ambar,.1);cylinder('eixo',.0012,.145,em,0,0,0,d.tipo==='esferica'?'y':'z',16);
 let disposed=false,last=null,points={};const up=new T.Vector3(0,1,0);
 function atualizar(t,f={}){if(disposed)throw Error('objeto descartado');const s=cinematica(t,d,f),ex=n(f.explodir,0,0,1,'explodir'),vista=f.vista??'montado';if(!['montado','transparente','isolado'].includes(vista))throw RangeError('vista');const arr=v=>v==null?[]:Array.isArray(v)?v:[v],iso=arr(f.isolar),hi=arr(f.destaque);for(const id of [...iso,...hi])if(!pecas[id])throw RangeError('peça desconhecida: '+id);
  const dis=s.conectado?0:1;pecas.movel.position.set(0,0,0);pecas.movel.quaternion.identity();if(d.tipo==='esferica'){pecas.movel.position.y=.085*ex+.11*dis;pecas.movel.quaternion.setFromUnitVectors(up,new T.Vector3(...s.eixo));pecas.movel.rotateY(s.torcao*RAD);pecas.revestimento.position.y=.045*ex;}else{pecas.movel.position.set(0,.045*dis,.11*ex+.065*dis);pecas.movel.rotation.z=s.theta;pecas.pino.position.z=.18*ex+.17*dis;}
  points=pontosLocais(d,s,ex);for(const p of pecas.marcadores.children){p.position.fromArray(points[p.name].map(v=>v/k));}for(const [id,p] of Object.entries(pecas)){const overlay=id==='marcadores'||id==='eixo';let visible=overlay?!!f[id]:true;if(vista==='isolado'&&!iso.length&&!overlay)visible=id==='movel';p.visible=iso.length?iso.includes(id)&&(!overlay||visible):visible;for(const m of materials[id]){const trans=vista==='transparente'&&(id==='fixa'||id==='revestimento');m.opacity=trans?.25:1;m.transparent=trans;m.depthWrite=!trans;m.emissive.setHex(hi.includes(id)?0xe4a34f:0);m.emissiveIntensity=hi.includes(id)?.3:0;}}
  last=s;return s;}
 function ponto(id){if(id==='eixo'||!points[id])throw RangeError('ponto desconhecido (eixo é direção): '+id);g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}
 function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const p of geos)p.dispose();for(const m of mats)m.dispose();}
 atualizar(0,{angulo:0});return {g,pecas,dimensoes:d,ponto,get pontos(){return Object.fromEntries(Object.entries(points).map(([k,v])=>[k,v.slice()]));},atualizar,descartar,get estado(){return last;}};}
const api={criar,criarDobradica:o=>criar({...o,tipo:'dobradica'}),criarGarfo:o=>criar({...o,tipo:'garfo'}),criarEsferica:o=>criar({...o,tipo:'esferica'}),dimensoes,cinematica,pontosLocais};
if(typeof module==='object'&&module.exports)module.exports=api;else{if(!root.K||!root.THREE)throw Error('carregue K e THREE primeiro');if('MPM02ArticulacoesV1'in root.K)throw Error('namespace já registrado');root.K.MPM02ArticulacoesV1=api;}
})(typeof window==='undefined'?globalThis:window);

;
;(function(){if(typeof K["MPM02ArticulacoesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02ArticulacoesV1",false);

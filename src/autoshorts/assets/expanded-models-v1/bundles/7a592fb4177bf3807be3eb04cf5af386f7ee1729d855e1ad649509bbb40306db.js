;(function(){if(Object.hasOwn(K,"MPM02117CamerasV1")||Object.hasOwn(window,"MPM02117CamerasV1"))throw Error("Expanded namespace occupied: "+"MPM02117CamerasV1");})();
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02117CamerasV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const tipos=Object.freeze(['camera','modulo_optico']);
const common=['carcaca','objetiva','diafragma','foco','obturador','sensor','raios','alvo'];
const partes=Object.freeze(Object.fromEntries(tipos.map(k=>[k,Object.freeze([...common])])));
const falhas=Object.freeze(['nenhuma','diafragma_travado','obturador_travado','foco_travado','sensor_inativo']);
const defaults=Object.freeze({focalMm:50,abertura:4,distanciaM:2,focoM:2,exposicaoS:1/125,iso:100,sensorMm:36,luminosidade:1,disparo:true,raios:true,velocidade:1,direcao:1,duracao:120,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'nenhuma'});
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object')throw TypeError('tipo/controles');const o={...defaults};for(const [k,a,b] of [['focalMm',18,100],['abertura',1.4,22],['distanciaM',.2,20],['focoM',.2,20],['exposicaoS',1/2000,2],['iso',100,6400],['sensorMm',13,36],['luminosidade',0,4],['velocidade',0,8],['duracao',0,3600],['transparencia',0,1],['explodido',0,1]])if(Number.isFinite(c[k]))o[k]=clamp(c[k],a,b);for(const k of ['disparo','raios','corte'])if(typeof c[k]==='boolean')o[k]=c[k];o.direcao=c.direcao===-1?-1:1;for(const k of ['destaque','isolamento'])if(partes[tipo].includes(c[k]))o[k]=c[k];if(falhas.includes(c.falha))o.falha=c.falha;return o;}
function imagemMm(f,u){if(!Number.isFinite(f)||!Number.isFinite(u)||f<=0||u<=f)throw RangeError('objeto real fora da focal exigido');return f*u/(u-f);}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),p=clamp(t*o.velocidade,0,o.duracao),tempo=o.direcao===-1?o.duracao-p:p,f=o.focalMm,u=o.distanciaM*1000,uf=(o.falha==='foco_travado'?2:o.focoM)*1000,N=o.falha==='diafragma_travado'?8:o.abertura,D=f/N,v=imagemMm(f,u),s=imagemMm(f,uf),coc=D*Math.abs(s-v)/v,mag=-v/u;
// A abertura e o tempo físico são separados da dramatização temporal do obturador.
const janela=.18+.52*clamp((Math.log10(o.exposicaoS)+3.31)/3.62,0,1),fase=tempo%3,inicio=.6,aberto=o.disparo&&o.falha!=='obturador_travado'&&fase>=inicio&&fase<inicio+janela,curso=aberto?Math.min(1,(fase-inicio)/.08,(inicio+janela-fase)/.08):0;
const energiaRel=o.falha==='obturador_travado'||!o.disparo?0:o.luminosidade*(o.exposicaoS/(1/125))*((4/N)**2),sinalRel=o.falha==='sensor_inativo'?0:energiaRel*o.iso/100;
return {tipo,tempo,controles:o,aberturaEfetiva:N,diametroPupilaMm:D,imagemMm:v,sensorPosMm:s,ampliacao:mag,desfoqueMm:coc,campoHorizontalGraus:2*Math.atan(o.sensorMm/(2*s))*180/Math.PI,energiaRel,sinalRel,ev100:Math.log2(N*N/o.exposicaoS),janelaVisualS:janela,obturadorAberto:aberto,cursoObturador:curso,emFoco:coc<=.03,estado:!o.disparo?'repouso':o.falha==='obturador_travado'?'obturador_travado':o.falha==='sensor_inativo'?'sensor_inativo':aberto?'expondo':'entre_disparos'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02117CamerasV1&&K.MPM02117CamerasV1!==api)throw Error('namespace ocupado');K.MPM02117CamerasV1=api;return api;}
function criar({THREE:T,scene,tipo='camera',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x779989}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mats=[],geos=new Set(),pois={},ports={},covers=[],loc={},moving={};let dead=false;g.name=nome||'M02.117_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const C={green:cor,cream:0xf0e2c3,steel:0xb5c7c3,dark:0x364c45,copper:0xbf8553,black:0x34413c,red:0xc17b61,glass:0x84c4cb,ray:0xf2b75e};const V=(...a)=>new T.Vector3(...a);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.58,metalness:.13,side:T.DoubleSide});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,col});geos.add(geo);return m;}function box(p,x,y,z,w,h,d,col){const m=mesh(p,new T.BoxGeometry(w,h,d),col);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,col,axis='x',n=24){const m=mesh(p,new T.CylinderGeometry(r,r,h,n),col);m.position.set(x,y,z);if(axis==='x')m.rotation.z=-Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;return m;}function ring(p,x,y,z,r,t,col){const m=mesh(p,new T.TorusGeometry(r,t,8,40),col);m.position.set(x,y,z);m.rotation.y=Math.PI/2;return m;}function part(id,p=[0,0,0]){loc[id]=p;const q=sub(groups[id],'movel');q.position.set(...p);moving[id]=q;return q;}
const Y=1.4,body=part('carcaca',[.75,Y,0]);if(tipo==='camera'){box(body,.30,-.73,0,1.7,.18,1.9,C.green);box(body,.30,.73,0,1.7,.18,1.9,C.green);box(body,.30,0,-.90,1.7,1.4,.16,C.green);box(body,1.10,0,0,.15,1.4,1.9,C.dark);covers.push(box(body,.30,0,.90,1.7,1.4,.16,C.green));box(body,.25,.92,-.39,.65,.22,.56,C.green);cyl(body,-.12,.88,.48,.18,.12,C.copper,'y');box(body,.85,.15,1,.18,.55,.10,C.black);}else{box(body,.1,-.88,0,3.0,.16,1.8,C.cream);for(let i=0;i<9;i++)box(body,-1.1+i*.3,-.77,0,.025,.035,1.3,C.copper);}
const objective=part('objetiva',[0,Y,0]);for(let i=0;i<28;i++){const a=TAU*i/28;const m=box(objective,-.38,.65*Math.cos(a),.65*Math.sin(a),.82,.16,.13,C.dark);m.rotation.x=a;if(Math.sin(a)>.25)covers.push(m);}ring(objective,-.82,0,0,.62,.075,C.steel);ring(objective,.04,0,0,.59,.06,C.steel);
const lens=part('foco',[0,Y,0]);for(const [x,r] of [[-.25,.50],[0,.49]]){const m=mesh(lens,new T.SphereGeometry(1,32,18),C.glass);m.scale.set(.095,r,r);m.position.x=x;}ring(lens,0,0,0,.51,.035,C.copper);
const iris=part('diafragma',[.02,Y,0]);ring(iris,0,0,0,.54,.065,C.copper);const blades=[];for(let i=0;i<7;i++){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(12),3));geo.setIndex([0,1,2,0,2,3]);blades.push({geo,i,m:mesh(iris,geo,i%2?0x8c9e9a:0x647d77)});}
const shutter=part('obturador',[.7,Y,0]);ring(shutter,0,0,0,.53,.055,C.dark);const curtains=[box(shutter,0,.26,0,.045,.52,1.03,C.black),box(shutter,0,-.26,0,.045,.52,1.03,C.black)];for(let j=0;j<2;j++)for(let i=0;i<4;i++)box(curtains[j],-.03,-.20+i*.13,0,.01,.018,1.02,C.steel);
const sensor=part('sensor',[.95,Y,0]);box(sensor,0,0,0,.10,1.1,1.36,C.copper);const pixels=[];for(let j=0;j<9;j++)for(let i=0;i<12;i++){const m=box(sensor,-.065,(j-4)*.105,(i-5.5)*.105,.025,.095,.095,[0x6a9b8c,0x91b8c5,0xbb8972][(i+j)%3]);pixels.push(m);}
const target=part('alvo',[-2.2,Y,0]);box(target,0,-.10,0,.07,.8,.8,C.cream);box(target,.05,.08,0,.08,.34,.12,C.red);box(target,.05,.23,0,.08,.12,.32,C.red);box(target,0,-.7,0,.12,.4,.12,C.dark);box(target,0,-.91,0,.42,.10,.50,C.green);
const rays=part('raios');const raySegs=[];for(let i=0;i<5;i++)raySegs.push([cyl(rays,0,0,0,.012,1,C.ray,'y',8),cyl(rays,0,0,0,.012,1,C.ray,'y',8)]);const plane=ring(rays,0,Y,0,.09,.014,C.red);const spot=mesh(sensor,new T.SphereGeometry(1,20,12),C.ray);spot.scale.set(.018,.03,.03);spot.position.set(-.083,-.15,0);
function seg(m,a,b){const d=b.clone().sub(a);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.y=Math.max(.00001,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.lengthSq()>0?d.normalize():V(0,1,0));}function pt(map,id,p,a){const q=new T.Object3D();q.position.set(...a);q.name=id;p.add(q);map[id]=q;}pt(pois,'centro',g,[-.6,Y,0]);for(const id of ids)pt(pois,id,moving[id],id==='raios'?[0,Y,0]:[0,0,0]);pt(ports,'entrada_luz',objective,[-.83,0,0]);pt(ports,'plano_sensor',sensor,[0,0,0]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){const p=groups[id],m=moving[id];p.visible=o.isolamento===null||o.isolamento===id;p.position.set((i-3)*.34*o.explodido,0,.15*i*o.explodido);m.position.set(...loc[id]);m.rotation.set(0,0,0);}const radius=.46*clamp((1.4/s.aberturaEfetiva)**.65,.12,1),f=o.focalMm,ix=.64+.44*(s.imagemMm/f-1),sx=.64+.44*(s.sensorPosMm/f-1);sensor.position.x=sx;shutter.position.x=sx-.12;lens.position.x=-(s.sensorPosMm/f-1)*.20;for(const {geo,i} of blades){const a=i*TAU/7,b=(i+1)*TAU/7,outer=.55;const pos=geo.attributes.position;[[radius,a],[outer,a-.16],[outer,b-.16],[radius,b]].forEach(([r,q],j)=>pos.setXYZ(j,0,r*Math.cos(q),r*Math.sin(q)));pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();}curtains[0].position.y=.26+s.cursoObturador*.55;curtains[1].position.y=-.26-s.cursoObturador*.55;
const imageHeight=-.17,objectHeight=.23;for(let i=0;i<5;i++){const ly=(i-2)*radius*.43,a=V(-2.15,Y+objectHeight,0),b=V(0,Y+ly,0),endX=s.obturadorAberto?sx:shutter.position.x,endY=Y+ly+(imageHeight-ly)*endX/ix;seg(raySegs[i][0],a,b);seg(raySegs[i][1],b,V(endX,endY,0));for(const m of raySegs[i])m.visible=o.raios&&o.explodido<.01;}plane.position.x=ix;plane.visible=o.raios&&o.explodido<.01;spot.position.y=imageHeight;spot.scale.y=spot.scale.z=.026+Math.min(.28,s.desfoqueMm*.12);spot.visible=s.obturadorAberto&&o.falha!=='sensor_inativo'&&o.explodido<.01;for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0;
for(const {mat,id,col} of mats){const base=id==='foco'?.55:1;mat.opacity=['objetiva','carcaca'].includes(id)?1-.82*o.transparencia:base;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.color.setHex(col);mat.emissive.setHex(o.destaque===id?0x684323:id==='sensor'&&s.obturadorAberto&&s.sinalRel>0?0x33250b:0);}g.updateMatrixWorld(true);return s;}
function world(map,id){if(dead)throw Error('descartado');if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,imagemMm,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02117CamerasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02117CamerasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02117CamerasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02117CamerasV1",true);

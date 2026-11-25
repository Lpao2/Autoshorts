;(function(){if(Object.hasOwn(K,"MPM02105VentiladoresV1")||Object.hasOwn(window,"MPM02105VentiladoresV1"))throw Error("Expanded namespace occupied: "+"MPM02105VentiladoresV1");})();
/* M02.105: ventiladores axiais didáticos, sem recursos externos. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{if(root.MPM02105VentiladoresV1&&root.MPM02105VentiladoresV1!==api)throw Error('namespace ocupado');root.MPM02105VentiladoresV1=api;}})(globalThis,function(){'use strict';
const tipos=Object.freeze(['mesa','axial']),falhas=Object.freeze(['nenhuma','motor','grade_obstruida','oscilacao','desbalanceamento']);
const core=['carcaca','estator','rotor','helice','grade','fluxo'];const partes=Object.freeze({mesa:Object.freeze(['base','suporte',...core,'reducao','biela']),axial:Object.freeze(core)});
const defaults=Object.freeze({rpm:1200,velocidade:1,direcao:1,duracao:120,ligado:true,sentidoRotor:1,oscilar:true,amplitudeGraus:35,inclinacaoGraus:0,obstrucao:0,falha:'nenhuma',corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,fluxoVisual:true});
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mod=(x,m)=>((x%m)+m)%m;
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object'||Array.isArray(c))throw TypeError('tipo/controles');const o={...defaults,...c};for(const k of Object.keys(c))if(!Object.hasOwn(defaults,k))throw RangeError(k);for(const [k,a,b] of [['rpm',0,1800],['velocidade',0,120],['duracao',1,86400],['amplitudeGraus',0,50],['inclinacaoGraus',-20,30],['obstrucao',0,1],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[k]))throw TypeError(k);o[k]=clamp(o[k],a,b);}for(const k of ['ligado','oscilar','corte','fluxoVisual'])if(typeof o[k]!=='boolean')throw TypeError(k);if(!falhas.includes(o.falha)||![1,-1].includes(o.direcao)||![1,-1].includes(o.sentidoRotor))throw RangeError('enum');for(const k of ['destaque','isolamento'])if(o[k]!==null&&!partes[tipo].includes(o[k]))throw RangeError(k);return o;}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t)||t<0)throw RangeError('tempo');const o=normalizar(tipo,c),tempo=clamp(o.direcao===1?t*o.velocidade:o.duracao-t*o.velocidade,0,o.duracao),rpm=o.ligado&&o.falha!=='motor'?o.rpm:0,n=rpm/1200,voltas=rpm*tempo/60*o.sentidoRotor,anguloRotor=mod(voltas*TAU,TAU),obstrucao=Math.max(o.obstrucao,o.falha==='grade_obstruida'?.8:0),osc=tipo==='mesa'&&o.oscilar&&o.falha!=='oscilacao',anguloReducao=mod(voltas*TAU/120,TAU),yaw=osc?o.amplitudeGraus*Math.PI/180*Math.sin(anguloReducao):0;
const ref=tipo==='mesa'?{Q:.65,P:28,W:35}:{Q:.85,P:45,W:55},fator=o.sentidoRotor===1?1:.45;const vazaoIdeal=ref.Q*n,vazao=vazaoIdeal*(1-obstrucao)*fator*o.sentidoRotor,pressaoReferencia=ref.P*n*n,potenciaEixo=ref.W*n*n*n;
return {tipo,controles:o,tempo,rpm,voltas,anguloRotor,anguloReducao,yaw,pitch:tipo==='mesa'?o.inclinacaoGraus*Math.PI/180:0,periodoOscilacaoS:osc&&rpm>0?120*60/rpm:null,oscilando:osc&&rpm>0,vazaoIdealM3S:vazaoIdeal,vazaoM3S:vazao,pressaoReferenciaPa:pressaoReferencia,potenciaEixoW:potenciaEixo,obstrucao,velocidadePontaMS:TAU*.18*rpm/60,vibracaoVisual:o.falha==='desbalanceamento'?.025*n*n:0,estado:rpm===0?'parado':o.falha==='nenhuma'?'normal':o.falha};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02105VentiladoresV1&&K.MPM02105VentiladoresV1!==api)throw Error('namespace ocupado');K.MPM02105VentiladoresV1=api;return api;}
function criar({THREE:T,scene,tipo='mesa',nome,escala=1,posicao=[0,0,0],rotacaoY=0,cor=0x6d9b89}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group();g.name=nome||'M02.105_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ids=partes[tipo],groups={},points={},ports={},materials=[],geos=new Set(),covers=[],particles=[],loc={},V=(...x)=>new T.Vector3(...x),C={green:cor,cream:0xe8e5cf,steel:0x9eafae,dark:0x3c5350,gold:0xc99d61,copper:0xb8794f,blue:0x75bad5,blade:0xd9bc79};let dead=false;const y=tipo==='mesa'?1.6:1.05;
function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col,metal=.15){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.63,metalness:metal,side:T.DoubleSide});const m=new T.Mesh(geo,mat);p.add(m);materials.push({mat,id:q?.name});geos.add(geo);return m;}
function box(p,x,y,z,w,h,d,c){const m=mesh(p,new T.BoxGeometry(w,h,d),c);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,c,axis='z',r2=r,open=false){const m=mesh(p,new T.CylinderGeometry(r,r2,h,32,1,open),c);m.position.set(x,y,z);if(axis==='z')m.rotation.x=Math.PI/2;if(axis==='x')m.rotation.z=Math.PI/2;return m;}function ring(p,x,y,z,r,t,c){const m=mesh(p,new T.TorusGeometry(r,t,8,48),c);m.position.set(x,y,z);return m;}function rod(p,a,b,r,c){const A=V(...a),d=V(...b).sub(A),m=cyl(p,0,0,0,r,d.length(),c,'y');m.position.copy(A.addScaledVector(d,.5));m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}function point(map,id,p,a){const q=new T.Object3D();q.name=id;q.position.set(...a);p.add(q);map[id]=q;}function gear(p,n,r,z){const q=sub(p,'engrenagem_'+n);q.position.z=z;cyl(q,0,0,0,r,.07,C.gold);for(let i=0;i<n;i++){const tooth=sub(q,'dente_'+i);tooth.rotation.z=i*TAU/n;box(tooth,r,0,0,.022,Math.min(.023,TAU*r/n*.70),.08,C.gold);}return q;}
if(tipo==='mesa'){let p=groups.base;cyl(p,0,.1,0,.62,.18,C.green,'y',.70);cyl(p,0,.22,0,.35,.10,C.cream,'y');for(let i=0;i<3;i++)box(p,-.20+i*.20,.21,.39,.12,.06,.12,i===1?C.gold:C.dark);loc.base=[0,.15,0];p=groups.suporte;cyl(p,0,.78,0,.10,1.18,C.green,'y',.17);cyl(p,0,1.36,0,.17,.20,C.dark,'y');box(p,0,1.23,-.32,.18,.13,.59,C.dark);cyl(p,0,1.22,-.56,.065,.15,C.gold,'y');loc.suporte=[0,1.0,0];}
let p=groups.carcaca;covers.push(cyl(p,0,0,-.32,.38,.60,C.green,'z',.38,true),cyl(p,0,0,-.65,.37,.065,C.green));ring(p,0,0,-.03,.36,.035,C.cream);if(tipo==='axial'){for(const z of [-.48,.32])ring(p,0,0,z,.91,.065,C.dark);covers.push(cyl(p,0,0,-.08,.92,.80,C.green,'z',.92,true));for(let i=0;i<4;i++){const q=sub(p,'fixacao_'+i);q.rotation.z=i*TAU/4;box(q,.63,0,-.44,.55,.10,.09,C.steel);}}loc.carcaca=[0,0,-.45];
p=groups.estator;for(const z of [-.48,-.19])ring(p,0,0,z,.29,.065,C.steel);for(let i=0;i<12;i++){const q=sub(p,'bobina_'+i);q.rotation.z=i*TAU/12;box(q,.27,0,-.34,.11,.10,.34,C.copper);ring(q,.26,0,-.17,.057,.015,C.copper);ring(q,.26,0,-.51,.057,.015,C.copper);}loc.estator=[.28,0,-.32];
p=groups.rotor;const rotor=sub(p,'eixo_rotativo');cyl(rotor,0,0,-.34,.16,.35,C.steel);for(let i=0;i<8;i++){const q=sub(rotor,'barra_'+i);q.rotation.z=i*TAU/8;box(q,.151,0,-.34,.027,.035,.35,C.copper);}cyl(rotor,0,0,-.13,.055,1.03,C.gold);loc.rotor=[0,0,-.30];
p=groups.helice;const blades=sub(p,'rotor_helice');cyl(blades,0,0,.18,.18,.23,C.cream);cyl(blades,0,0,.32,.12,.07,C.gold);for(let i=0;i<5;i++){const q=sub(blades,'pa_'+i);q.rotation.z=i*TAU/5;const shape=new T.Shape();shape.moveTo(.13,-.065);shape.lineTo(.40,-.20);shape.quadraticCurveTo(.79,-.18,.87,.03);shape.quadraticCurveTo(.70,.26,.38,.18);shape.lineTo(.13,.065);shape.closePath();const blade=mesh(q,new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1,steps:1,curveSegments:8}),C.blade);blade.position.z=.13;blade.rotation.x=.25;}loc.helice=[.42,0,.23];
p=groups.grade;for(const z of [-.10,.45]){ring(p,0,0,z,.92,.025,C.steel);for(const rr of [.25,.45,.65,.82]){const m=ring(p,0,0,z,rr,.014,C.steel);if(z>0)covers.push(m);}for(let i=0;i<24;i++){const a=i*TAU/24,m=rod(p,[.13*Math.cos(a),.13*Math.sin(a),z],[.92*Math.cos(a+.10),.92*Math.sin(a+.10),z],.012,C.steel);if(z>0)covers.push(m);}}covers.push(cyl(p,0,0,.46,.15,.035,C.cream));loc.grade=[0,0,.45];
let worm,gearA,pinion,gearB,crank,link;
if(tipo==='mesa'){p=groups.reducao;const housing=box(p,0,-.31,-.70,.78,.58,.47,C.green);covers.push(housing);worm=sub(p,'eixo_sem_fim');worm.position.set(-.18,-.30,-.70);worm.rotation.y=Math.PI/2;const helix=[];for(let i=0;i<=80;i++){const f=i/80;helix.push(V(.058*Math.cos(f*TAU*5),.058*Math.sin(f*TAU*5),-.14+.28*f));}const curve=new T.CatmullRomCurve3(helix);mesh(worm,new T.TubeGeometry(curve,80,.018,6,false),C.gold);cyl(worm,0,0,0,.045,.32,C.steel);gearA=gear(p,30,.15,-.75);gearA.position.set(-.10,-.32,-.75);pinion=gear(p,12,.06,-.85);pinion.position.set(-.10,-.32,-.85);gearB=gear(p,48,.24,-.85);gearB.position.set(.20,-.32,-.85);crank=sub(p,'manivela');crank.position.set(.20,-.32,-.76);box(crank,.085,0,0,.17,.045,.045,C.gold);cyl(crank,.15,0,.04,.035,.10,C.steel);loc.reducao=[.10,-.30,-.75];p=groups.biela;link=cyl(p,0,0,0,.035,1,C.gold,'y');loc.biela=[.17,-.52,-.55];}
p=groups.fluxo;for(let i=0;i<48;i++){const m=box(p,0,0,0,.027,.027,.15,C.blue);particles.push({m,i});}loc.fluxo=[0,0,1.15];
point(points,'centro',g,[0,y,0]);for(const id of ids)point(points,id,groups[id],loc[id]);point(ports,'entrada_ar',groups.grade,[0,0,-.98]);point(ports,'saida_ar',groups.grade,[0,0,.52]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;const v=s.vibracaoVisual;for(const [i,id] of ids.entries()){const q=groups[id],fixed=id==='base'||id==='suporte';q.position.set((fixed?0:v*Math.cos(s.anguloRotor))+(i%2?1:-1)*.12*i*o.explodido,(fixed?0:y+v*Math.sin(s.anguloRotor))+.055*i*o.explodido,(fixed?0:0)+.22*(i-3)*o.explodido);q.rotation.set(fixed?0:-s.pitch,fixed?0:s.yaw,0,'YXZ');q.visible=o.isolamento===null||o.isolamento===id;}rotor.rotation.z=blades.rotation.z=s.anguloRotor;if(worm){worm.rotation.z=s.anguloRotor;gearA.rotation.z=pinion.rotation.z=-mod(s.voltas*TAU/30,TAU);gearB.rotation.z=s.anguloReducao;crank.rotation.z=s.anguloReducao;const A=V(.20+.15*Math.cos(s.anguloReducao),-.32+.15*Math.sin(s.anguloReducao),-.72),B=V(0,1.22,-.56).sub(groups.biela.position).applyQuaternion(groups.biela.quaternion.clone().invert()),d=B.clone().sub(A);link.position.copy(A).lerp(B,.5);link.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());link.scale.y=d.length();}for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0||o.isolamento===m.parent.name;
for(const {m,i} of particles){const frac=mod(i/48+s.tempo*Math.abs(s.vazaoM3S)*.65,1),a=i*2.399963,r=.17+.48*((i*13)%47)/47+.23*frac;m.visible=o.fluxoVisual&&Math.abs(s.vazaoM3S)>1e-8;m.position.set(r*Math.cos(a),r*Math.sin(a),s.vazaoM3S>=0?-.95+frac*3.1:2.15-frac*3.1);m.scale.z=.6+Math.min(1.5,Math.abs(s.vazaoM3S));}for(const {mat,id} of materials){mat.opacity=['carcaca','grade'].includes(id)?1-.85*o.transparencia:id==='fluxo'?.75:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===id?0x4b4022:0);}g.updateMatrixWorld(true);return s;}
function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function world(map,id){if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of materials)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(points),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(points,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02105VentiladoresV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02105VentiladoresV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02105VentiladoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02105VentiladoresV1",true);

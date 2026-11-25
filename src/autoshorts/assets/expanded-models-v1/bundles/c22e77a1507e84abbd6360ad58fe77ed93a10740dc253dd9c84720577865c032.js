;(function(){if(Object.hasOwn(K,"MPM02112AspiradoresV1")||Object.hasOwn(window,"MPM02112AspiradoresV1"))throw Error("Expanded namespace occupied: "+"MPM02112AspiradoresV1");})();
/* M02.112 — aspiradores didáticos, sem CFD. */
(function(h,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else{if(h.MPM02112AspiradoresV1&&h.MPM02112AspiradoresV1!==a)throw Error('namespace ocupado');h.MPM02112AspiradoresV1=a;}})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(v,m)=>((v%m)+m)%m;
const tipos=Object.freeze(['saco','ciclonico']),falhas=Object.freeze(['nenhuma','motor_parado','mangueira_bloqueada','filtro_entupido','vedacao_danificada']);
const comuns=['carcaca','mangueira','bocal','motor','turbina','filtro','exaustao','ar','po'];const partes=Object.freeze({saco:Object.freeze([...comuns,'saco']),ciclonico:Object.freeze([...comuns,'ciclone','coletor'])});
const defaults=Object.freeze({ligado:true,rpm:24000,obstrucao:0,sujeiraFiltro:.15,vedacao:1,eficiencia:.48,particulaUm:35,poMgM3:150,velocidade:1,direcao:1,duracao:120,falha:'nenhuma',corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,fluxoVisual:true});
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object'||Array.isArray(c))throw TypeError('tipo/controles');for(const k of Object.keys(c))if(!Object.hasOwn(defaults,k))throw RangeError(k);const o={...defaults,...c};for(const [k,a,b] of [['rpm',0,36000],['obstrucao',0,1],['sujeiraFiltro',0,1],['vedacao',0,1],['eficiencia',.15,1],['particulaUm',1,200],['poMgM3',0,5000],['velocidade',0,20],['duracao',1,600],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[k]))throw TypeError(k);o[k]=clamp(o[k],a,b);}for(const k of ['ligado','corte','fluxoVisual'])if(typeof o[k]!=='boolean')throw TypeError(k);if(!falhas.includes(o.falha)||![1,-1].includes(o.direcao))throw RangeError('enum');for(const k of ['destaque','isolamento'])if(o[k]!==null&&!partes[tipo].includes(o[k]))throw RangeError(k);return o;}
// Curva da turbina: dp=P0*n²-A*Q². Entrada e fuga em paralelo; filtro em série.
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),tempo=clamp(o.direcao===1?t*o.velocidade:o.duracao-t*o.velocidade,0,o.duracao),rpm=o.ligado&&o.falha!=='motor_parado'?o.rpm:0,n=rpm/24000,P0=20000*n*n,A=20000/.065**2,obs=o.falha==='mangueira_bloqueada'?1:o.obstrucao,suj=o.falha==='filtro_entupido'?1:o.sujeiraFiltro,seal=o.falha==='vedacao_danificada'?Math.min(.35,o.vedacao):o.vedacao;
const Gn=(1-obs)/Math.sqrt(3.5e6),Gl=(1-seal)/Math.sqrt(2.5e6),G=Gn+Gl,K=2e6+1.8e8*suj**3+(tipo==='ciclonico'?1.3e6:0),dpEntrada=P0/(1+(A+K)*G*G),q=G*Math.sqrt(dpEntrada),qn=Gn*Math.sqrt(dpEntrada),ql=Gl*Math.sqrt(dpEntrada),dpFiltro=K*q*q,dp=dpEntrada+dpFiltro,arW=dp*q,utilW=dpEntrada*qn,eletricaW=arW/o.eficiencia+35*n*n*n,diam=o.particulaUm,etaPre=tipo==='ciclonico'?(1-Math.exp(-((diam/30)**1.35)))*(1-Math.exp(-q/.018)):0,etaFiltro=tipo==='saco'?.97:.96;
const entradaMg=qn*o.poMgM3*tempo,coletorMg=entradaMg*etaPre,filtroMg=(entradaMg-coletorMg)*etaFiltro,escapeMg=entradaMg-coletorMg-filtroMg;
return {tipo,tempo,controles:o,rpmEfetivo:rpm,angulo:TAU*rpm*tempo/60,vazaoM3s:q,vazaoBocalM3s:qn,vazaoFugaM3s:ql,pressaoPa:dp,depressaoBocalPa:dpEntrada,perdaFiltroPa:dpFiltro,potenciaArW:arW,potenciaUtilW:utilW,potenciaEletricaW:eletricaW,eficienciaCiclone:etaPre,poEntradaMg:entradaMg,poColetorMg:coletorMg,poFiltroMg:filtroMg,poEscapeMg:escapeMg,estado:rpm===0?'parado':qn===0?'sem_succao':obs>.8||suj>.8?'restrito':seal<.7?'fuga':'operando'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02112AspiradoresV1&&K.MPM02112AspiradoresV1!==api)throw Error('namespace ocupado');K.MPM02112AspiradoresV1=api;return api;}
function criar({THREE:T,scene,tipo='saco',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x799f8d}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mats=[],geos=new Set(),covers=[],pois={},ports={};let dead=false;g.name=nome||'M02.112_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const C={green:cor,cream:0xefe5cd,steel:0xb5c9c6,dark:0x384e46,copper:0xb57d4e,glass:0xa4d0d3,blue:0x7bc2e5,dust:0xb99b6d};const V=(...a)=>new T.Vector3(...a);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col,opacity=1){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.55,metalness:.10,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,opacity,col});geos.add(geo);return m;}function box(p,x,y,z,w,h,d,col,op=1){const m=mesh(p,new T.BoxGeometry(w,h,d),col,op);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,col,r2=r,op=1,open=false){const m=mesh(p,new T.CylinderGeometry(r,r2,h,32,1,open),col,op);m.position.set(x,y,z);return m;}function tor(p,x,y,z,r,t,col){const m=mesh(p,new T.TorusGeometry(r,t,8,40),col);m.position.set(x,y,z);m.rotation.x=Math.PI/2;return m;}function tube(p,pts,r,col,op=1){const path=new T.CatmullRomCurve3(pts.map(a=>V(...a)));return {m:mesh(p,new T.TubeGeometry(path,64,r,10,false),col,op),path};}
let p=groups.carcaca;box(p,0,.25,0,3.35,.25,1.8,C.dark);box(p,0,.95,-.85,3.35,1.4,.12,C.green);for(const x of [-1.63,1.63])covers.push(box(p,x,.95,0,.12,1.4,1.75,C.green));covers.push(box(p,0,1.67,0,3.34,.12,1.75,C.green));covers.push(box(p,0,.95,.85,3.35,1.4,.10,C.green));for(const x of [-1.05,1.05])for(const z of [-.84,.84]){const m=cyl(p,x,.27,z,.30,.17,C.dark);m.rotation.x=Math.PI/2;}box(p,0,1.79,-.3,.80,.15,.28,C.dark);box(p,0,1.94,-.3,.85,.14,.28,C.green);
p=groups.mangueira;const hose=tube(p,[[-2.95,.27,.95],[-3,.65,.70],[-2.8,1.7,.5],[-2,1.85,.1],[-1.7,1.10,0]],.13,C.dark,.44);for(let i=0;i<24;i++){const a=hose.path.getPoint(i/24),m=tor(p,a.x,a.y,a.z,.132,.021,C.green);m.quaternion.setFromUnitVectors(V(0,0,1),hose.path.getTangent(i/24));}p=groups.bocal;box(p,-3.0,.16,1.15,.83,.22,.69,C.green);box(p,-3,.29,.96,.33,.16,.32,C.dark);for(let i=0;i<8;i++)box(p,-3.35+i*.1,.035,1.35,.045,.08,.20,C.dark);
p=groups.motor;const motor=cyl(p,1.12,.84,-.02,.40,.75,C.steel);motor.rotation.z=Math.PI/2;covers.push(motor);for(let i=0;i<10;i++){const a=i*TAU/10;box(p,1.12,.84+.34*Math.cos(a),.34*Math.sin(a),.58,.10,.10,C.copper);}const rotor=sub(p,'rotor');rotor.position.set(1.12,.84,0);const axle=cyl(rotor,0,0,0,.11,.98,C.dark);axle.rotation.z=Math.PI/2;box(rotor,0,.12,0,.35,.13,.12,C.steel);
p=groups.turbina;const spin=sub(p,'impulsor');spin.position.set(.63,.84,0);for(const x of [-.10,.10]){const m=cyl(spin,x,0,0,.46,.055,C.steel);m.rotation.z=Math.PI/2;}for(let i=0;i<12;i++){const a=i*TAU/12,q=sub(spin,'pa'+i);q.rotation.x=a;box(q,0,.28,.06,.15,.30,.075,C.green).rotation.x=.40;}
p=groups.filtro;box(p,.13,.84,0,.16,1.0,1.14,C.cream);for(let i=0;i<13;i++)box(p,.02,.39+i*.073,0,.09,.035,1.10,C.dust);p=groups.exaustao;for(let i=0;i<9;i++)box(p,1.65,.53+i*.105,.05,.08,.040,1.14,C.steel);
if(tipo==='saco'){p=groups.saco;const s=mesh(p,new T.SphereGeometry(1,20,12),C.cream,.65);s.position.set(-.85,.94,0);s.scale.set(.66,.57,.64);box(p,-1.49,.99,0,.12,.40,.40,C.dust);for(let i=0;i<7;i++)box(p,-1.30+i*.15,.51,.49,.025,.20,.03,C.dust);}else{p=groups.ciclone;cyl(p,-.83,1.23,0,.55,.50,C.glass,.55,.34,true);cyl(p,-.83,.82,0,.55,.55,C.glass,.18,.34,true);cyl(p,-.83,1.53,0,.20,.38,C.steel);tube(p,[[-1.62,1.1,0],[-1.45,1.22,.42],[-.95,1.22,.50]],.14,C.blue,.55);p=groups.coletor;cyl(p,-.83,.46,0,.62,.37,C.glass,.62,.36,true);cyl(p,-.83,.27,0,.62,.08,C.green);}
const flowPath=new T.CatmullRomCurve3([[-1.7,1.1,0],[-1.1,1.05,.25],[-.47,1.10,0],[.13,.84,0],[.63,.84,0],[1.12,.84,0],[1.8,.84,0]].map(a=>V(...a)));const balls=[],dust=[],pile=[];for(let i=0;i<64;i++)balls.push(mesh(groups.ar,new T.SphereGeometry(.042,7,5),C.blue,.78));for(let i=0;i<34;i++)dust.push(mesh(groups.po,new T.SphereGeometry(.052,7,5),C.dust));for(let i=0;i<28;i++){const m=box(groups.po,-.83+.42*Math.cos(i*2.4),.35+(i%3)*.06,.40*Math.sin(i*2.4),.09,.07,.09,C.dust);pile.push(m);}
const loc={carcaca:[0,.9,0],mangueira:[-2.8,1.5,.5],bocal:[-3,.2,1.15],motor:[1.12,.84,0],turbina:[.63,.84,0],filtro:[.13,.84,0],exaustao:[1.65,.84,0],ar:[-.1,1,0],po:[-.83,.55,0],saco:[-.83,.9,0],ciclone:[-.83,1.18,0],coletor:[-.83,.46,0]};function pt(map,id,parent,a){const q=new T.Object3D();q.position.set(...a);q.name=id;parent.add(q);map[id]=q;}pt(pois,'centro',g,[-.5,.9,0]);for(const id of ids)pt(pois,id,groups[id],loc[id]);pt(ports,'entrada_ar',groups.bocal,[-3,.1,1.4]);pt(ports,'saida_ar',groups.exaustao,[1.72,.84,0]);pt(ports,'energia_eletrica',groups.motor,[1.49,.84,-.3]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){const q=groups[id];q.visible=o.isolamento===null||o.isolamento===id;q.position.set((i%2?1:-1)*.12*i*o.explodido,.13*i*o.explodido,.12*(i%3-1)*o.explodido);}for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0||o.isolamento===mats.find(x=>x.mat===m.material)?.id;spin.rotation.x=rotor.rotation.x=s.angulo;for(const [i,m] of balls.entries()){const phase=mod(i/balls.length+s.tempo*s.vazaoM3s*17,1);if(phase<.47)m.position.copy(hose.path.getPoint(phase/.47));else m.position.copy(flowPath.getPoint((phase-.47)/.53));m.visible=o.fluxoVisual&&s.vazaoM3s>0&&(phase>=.47||s.vazaoBocalM3s>0&&i/balls.length<s.vazaoBocalM3s/s.vazaoM3s);}
for(const [i,m] of dust.entries()){const f=mod(i/dust.length+s.tempo*s.vazaoBocalM3s*12,1);if(f<.55)m.position.copy(hose.path.getPoint(f/.55));else if(tipo==='ciclonico'){const u=(f-.55)/.45,a=u*TAU*2+i*.4;m.position.set(-.83+(.47-.17*u)*Math.cos(a),1.43-.83*u,(.47-.17*u)*Math.sin(a));}else m.position.set(-1.48+(f-.55)*1.8,.92+.24*Math.sin(i*2),.21*Math.cos(i*2));m.visible=o.fluxoVisual&&s.vazaoBocalM3s>0&&o.poMgM3>0;}
const collected=tipo==='saco'?s.poFiltroMg:s.poColetorMg;pile.forEach((m,i)=>m.visible=i<Math.min(28,Math.floor(collected/4)));for(const {mat,id,opacity,col} of mats){const fade=['carcaca','saco','ciclone','coletor','mangueira'].includes(id)?1-.85*o.transparencia:1;mat.opacity=opacity*fade;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.color.setHex(col);mat.emissive.setHex(o.destaque===id?0x684323:0);}g.updateMatrixWorld(true);return s;}
function world(map,id){if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,falhas,partes,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02112AspiradoresV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02112AspiradoresV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02112AspiradoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02112AspiradoresV1",true);

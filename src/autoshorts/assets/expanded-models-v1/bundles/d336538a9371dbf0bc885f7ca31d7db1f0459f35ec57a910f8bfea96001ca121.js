;(function(){if(Object.hasOwn(K,"MPM02097CofresV1")||Object.hasOwn(window,"MPM02097CofresV1"))throw Error("Expanded namespace occupied: "+"MPM02097CofresV1");})();
/* M02.097 — cofre e mecanismo demonstrativo. Sem segredos ou dimensões comerciais. */
(function(h,f){'use strict';const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else{if(h.MPM02097CofresV1)throw Error('namespace ocupado');h.MPM02097CofresV1=a;if(h.K)a.registrar(h.K);}})(globalThis,function(){'use strict';
const tipos=Object.freeze(['cofre','mecanismo']);
const comuns=['porta','seletor','discos','indicador','manopla','transmissao','ferrolhos','dobradicas'];
const partes=Object.freeze({cofre:Object.freeze(['gabinete','prateleira',...comuns]),mecanismo:Object.freeze([...comuns])});
const falhas=Object.freeze(['normal','autorizacao_negada','transmissao_travada','porta_obstruida']);
const defaults=Object.freeze({autorizado:false,giroSeletor:0,acionamento:0,abertura:0,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'normal'});
const R=.30, MAX=Math.PI/2;
function normalizar(c={}){if(!c||typeof c!=='object'||Array.isArray(c))throw TypeError('controles');for(const k of Object.keys(c))if(!Object.hasOwn(defaults,k))throw RangeError('controle desconhecido: '+k);const o={...defaults,...c};for(const k of ['acionamento','abertura','transparencia','explodido'])if(!Number.isFinite(o[k])||o[k]<0||o[k]>1)throw RangeError(k);if(!Number.isFinite(o.giroSeletor)||Math.abs(o.giroSeletor)>100)throw RangeError('giroSeletor');for(const k of ['autorizado','corte'])if(typeof o[k]!=='boolean')throw TypeError(k);if(!falhas.includes(o.falha))throw RangeError('falha');for(const k of ['destaque','isolamento'])if(o[k]!==null&&typeof o[k]!=='string')throw TypeError(k);return o;}
// O seletor/discos são uma representação visual, não um simulador de combinação.
// A autorização externa explícita libera o movimento conceitual da transmissão.
function calcularEstado(tipo,t,c={}){if(!tipos.includes(tipo)||!Number.isFinite(t)||t<0)throw RangeError('tipo/tempo');const o=normalizar(c);for(const k of ['destaque','isolamento'])if(o[k]!==null&&!partes[tipo].includes(o[k]))throw RangeError(k);const autorizado=o.autorizado&&o.falha!=='autorizacao_negada';const permitido=autorizado&&o.falha!=='transmissao_travada';const anguloManopla=permitido?MAX*o.acionamento:0;const recuo=R*Math.sin(anguloManopla);const recolhido=permitido&&o.acionamento===1;const aberturaPermitida=recolhido&&o.falha!=='porta_obstruida';const anguloPorta=tipo==='cofre'&&aberturaPermitida?-Math.PI*.56*o.abertura:0;return {tipo,tempo:t,controles:o,autorizado,permitido,anguloSeletor:o.giroSeletor*2*Math.PI,anguloManopla,recuo,recolhido,aberturaPermitida,anguloPorta,portaAberta:Math.abs(anguloPorta)>0,estado:Math.abs(anguloPorta)>0?'aberta':recolhido?'ferrolhos_recolhidos':permitido?'autorizada':'travada'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02097CofresV1&&K.MPM02097CofresV1!==api)throw Error('colisão');K.MPM02097CofresV1=api;return api;}
function criar({THREE:T,scene,tipo='cofre',nome='m02097_'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0}={}){if(!T?.Group||!tipos.includes(tipo)||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(escala)||escala<=0||!Number.isFinite(rotacaoY))throw TypeError('opções');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const V=(x,y,z)=>new T.Vector3(x,y,z),groups={},anchors={},mats=[],geos=new Set(),covers=[],pedacos=[];let dead=false;
const C={body:0x657f80,trim:0xa4b4ae,door:0x81a19b,steel:0xc1cac5,dark:0x354b4b,brass:0xd3a663,gold:0xf0ce8b,wood:0xbe9667,red:0xc86856,green:0x71b78c,blue:0x7ba8bb};
function sub(p,n){let q=new T.Group();q.name=n;p.add(q);return q;}
const pivot=sub(g,'eixo_porta'),inside=sub(pivot,'referencial_porta');if(tipo==='cofre'){pivot.position.set(-1.35,1.85,1.04);inside.position.x=1.35;}else pivot.position.y=1.85;
for(const n of partes[tipo])groups[n]=sub(['gabinete','prateleira'].includes(n)?g:inside,n);
function mesh(p,geo,col,metal=.35){const m=new T.MeshStandardMaterial({color:col,roughness:.57,metalness:metal});const o=new T.Mesh(geo,m);p.add(o);o.castShadow=true;o.receiveShadow=true;geos.add(geo);let q=p;while(q&&!Object.values(groups).includes(q))q=q.parent;mats.push({mat:m,base:col,part:q?.name});return o;}
function box(p,x,y,z,w,h,d,c,metal=.35){const o=mesh(p,new T.BoxGeometry(w,h,d),c,metal);o.position.set(x,y,z);return o;}
function cyl(p,x,y,z,r,h,c,axis='z',r2=r,seg=28){const o=mesh(p,new T.CylinderGeometry(r,r2,h,seg),c);o.position.set(x,y,z);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;}
function ring(p,x,y,z,r,t,c){const o=mesh(p,new T.TorusGeometry(r,t,8,40),c);o.position.set(x,y,z);return o;}
function screw(p,x,y,z){cyl(p,x,y,z,.045,.025,C.dark,'z',.045,6);box(p,x,y,z+.016,.05,.009,.008,C.steel);}
function poi(id,p,x,y,z){const q=new T.Object3D();q.name='poi_'+id;q.position.set(x,y,z);p.add(q);anchors[id]=q;}
if(tipo==='cofre'){
 const b=groups.gabinete;box(b,0,1.85,-1.05,3.25,3.7,.18,C.body);for(const x of [-1.54,1.54])box(b,x,1.85,-.10,.19,3.7,1.90,C.body);for(const y of [.10,3.6])box(b,0,y,0,3.25,.2,2.10,C.body);for(const x of [-1.49,1.49]){if(x<0)box(b,x,1.85,1.06,.22,3.35,.22,C.trim);else{let low=.175;for(const yy of [.90,1.53,2.17,2.80]){const hi=yy-.13;box(b,x,(hi+low)/2,1.06,.22,hi-low,.22,C.trim);low=yy+.13;}box(b,x,(3.525+low)/2,1.06,.22,3.525-low,.22,C.trim);}for(const y of [.48,1.20,2.50,3.17])screw(b,x,y,1.18);}for(const x of [-1.1,1.1])for(const z of [-.67,.67])box(b,x,.04,z,.48,.08,.42,C.dark);box(groups.prateleira,0,1.34,-.04,2.83,.10,1.78,C.trim);box(groups.prateleira,0,1.28,.81,2.83,.08,.12,C.dark);poi('interior',groups.prateleira,0,1.8,0);}
const door=groups.porta;box(door,0,0,-.21,2.74,3.25,.16,C.dark);box(door,-1.30,0,-.02,.12,3.25,.23,C.trim);{let low=-1.625;for(const yy of [-.95,-.32,.32,.95]){const hi=yy-.13;box(door,1.30,(hi+low)/2,-.02,.12,hi-low,.23,C.trim);low=yy+.13;}box(door,1.30,(1.625+low)/2,-.02,.12,1.625-low,.23,C.trim);}for(const y of [-1.56,1.56])box(door,0,y,-.02,2.65,.13,.23,C.trim);const cap=sub(door,'painel_removivel');covers.push(cap);box(cap,0,0,.23,2.74,3.25,.13,C.door);for(const x of [-1.17,1.17])for(const y of [-1.40,1.40])screw(cap,x,y,.304);for(const y of [-1.33,1.33])box(cap,0,y,.307,2.1,.035,.018,C.trim);
const dial=groups.seletor;dial.position.set(-.59,.72,.40);cyl(dial,0,0,0,.32,.13,C.dark);ring(dial,0,0,.08,.27,.035,C.brass);const dialRot=sub(dial,'seletor_rotativo');cyl(dialRot,0,0,.105,.22,.12,C.brass);for(let i=0;i<12;i++){const a=i*Math.PI/6;const q=box(dialRot,.18*Math.cos(a),.18*Math.sin(a),.177,.025,.065,.014,C.dark);q.rotation.z=a-Math.PI/2;}box(dial,0,.34,.09,.04,.07,.035,C.gold);
// Discos simbólicos sólidos e coloridos; sem entalhes, combinação ou relação operacional com autorização.
const disks=groups.discos;const diskRot=sub(disks,'discos_simbolicos');diskRot.position.set(-.59,.72,.005);for(let i=0;i<3;i++){const zz=-.09+i*.09;cyl(diskRot,0,0,zz,.26-i*.025,.055,[C.brass,C.blue,C.trim][i]);ring(diskRot,0,0,zz+.032,.18-i*.014,.013,C.dark);}cyl(diskRot,0,0,.18,.07,.12,C.gold);
const indicator=groups.indicador;box(indicator,-.58,.25,.34,.47,.24,.12,C.dark);const lamp=cyl(indicator,-.58,.25,.415,.085,.065,C.red);box(indicator,-.41,.25,.415,.045,.04,.02,C.steel);
const h=groups.manopla;const handle=sub(h,'manopla_rotativa');handle.position.set(0,-.18,.40);cyl(handle,0,0,0,.22,.18,C.dark);cyl(handle,0,0,.15,.10,.20,C.brass);for(let i=0;i<3;i++){const a=i*2*Math.PI/3;const arm=box(handle,.23*Math.cos(a),.23*Math.sin(a),.25,.42,.095,.09,C.brass);arm.rotation.z=a;const end=cyl(handle,.43*Math.cos(a),.43*Math.sin(a),.25,.08,.14,C.gold);}
const trans=groups.transmissao;const crank=sub(trans,'rotor');crank.position.set(0,-.18,.025);cyl(crank,0,0,0,.36,.10,C.brass);cyl(crank,0,R,.09,.07,.14,C.gold);const slider=sub(trans,'cursor');for(const x of [-.13,.13])box(slider,x,-.18,.13,.105,.82,.095,C.blue);for(const y of [-.59,.23])box(slider,0,y,.13,.33,.095,.095,C.blue);box(slider,.38,-.58,.10,.69,.12,.10,C.steel);box(slider,.71,-.18,.10,.11,1.92,.10,C.steel);
const bolts=groups.ferrolhos;for(const y of [-.95,-.32,.32,.95]){cyl(bolts,1.05,y,.02,.093,1.06,C.steel,'x');cyl(bolts,1.58,y,.02,.096,.09,C.gold,'x');box(bolts,.65,y,.02,.15,.20,.20,C.blue);}
const hinges=groups.dobradicas;for(const y of [-1.03,1.03]){cyl(hinges,-1.35,y,.10,.105,.53,C.trim,'y');cyl(hinges,-1.35,y,.10,.115,.14,C.brass,'y');box(hinges,-1.24,y,.10,.20,.25,.12,C.trim);}
poi('centro',g,0,1.85,0);poi('porta',inside,0,0,.20);poi('seletor',dial,0,0,.09);poi('discos',disks,-.59,.72,.12);poi('indicador',indicator,-.58,.25,.42);poi('manopla',handle,0,0,.3);poi('transmissao',crank,0,0,.16);poi('ferrolhos',bolts,1.32,0,.02);poi('dobradicas',hinges,-1.35,1.03,.10);
// Explosão desloca grupos inteiros em eixo Z, não modifica relações físicas do estado.
const base=Object.fromEntries(Object.entries(groups).map(([n,p])=>[n,p.position.clone()]));const offsets=Object.fromEntries(Object.keys(groups).map((n,i)=>[n,V((i%3-1)*.24,(i%2?1:-1)*.15,n==='gabinete'?-.5:n==='prateleira'?-.25:(i+1)*.15)]));
function atualizar(t,c={}){if(dead)throw Error('instância descartada');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [n,p] of Object.entries(groups)){p.position.copy(base[n]).addScaledVector(offsets[n],o.explodido);p.visible=o.isolamento===null||o.isolamento===n;}pivot.rotation.y=s.anguloPorta;dialRot.rotation.z=s.anguloSeletor;diskRot.rotation.z=s.anguloSeletor;handle.rotation.z=s.anguloManopla;crank.rotation.z=s.anguloManopla;slider.position.x=-s.recuo;bolts.position.x-=s.recuo;for(const q of covers)q.visible=!o.corte||o.transparencia>0||o.explodido>0||o.isolamento==='porta';for(const r of mats){r.mat.color.setHex(r.mat===lamp.material?(s.autorizado?C.green:C.red):r.base);const alpha=['porta','gabinete'].includes(r.part)?1-.87*o.transparencia:1;r.mat.opacity=alpha;r.mat.transparent=alpha<1;r.mat.depthWrite=alpha===1;r.mat.emissive.setHex(o.destaque===r.part?0x3b2d10:0);}g.updateMatrixWorld(true);return s;}
function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function pontoInteresse(id){if(!Object.hasOwn(anchors,id))throw RangeError(id);return anchors[id].getWorldPosition(new T.Vector3());}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const r of mats)r.mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,partes:groups,pois:Object.keys(anchors),portas:[],atualizar,componente,pontoInteresse,descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02097CofresV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02097CofresV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02097CofresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02097CofresV1",true);

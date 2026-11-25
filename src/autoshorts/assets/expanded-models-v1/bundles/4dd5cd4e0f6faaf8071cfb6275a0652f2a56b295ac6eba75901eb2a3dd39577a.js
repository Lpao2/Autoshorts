;(function(){if(Object.hasOwn(K,"MPM02096FechadurasV1")||Object.hasOwn(window,"MPM02096FechadurasV1"))throw Error("Expanded namespace occupied: "+"MPM02096FechadurasV1");})();
/* M02.096 | modelos conceituais, sem medidas de fechaduras comerciais. */
(function(h,f){'use strict';const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else{if(h.MPM02096FechadurasV1)throw Error('namespace ocupado');h.MPM02096FechadurasV1=a;if(h.K)a.registrar(h.K);}})(globalThis,function(){'use strict';
const tipos=Object.freeze(['cilindro','trinco']);
const partes=Object.freeze({cilindro:Object.freeze(['carcaca','miolo','pinos','contrapinos','molas','chave','came','linha']),trinco:Object.freeze(['carcaca','macaneta','seguidor','lingueta','mola','batente'])});
const falhas=Object.freeze(['normal','chave_incompativel','travamento','mola_danificada']);
const defaults=Object.freeze({insercao:0,chave:'correta',giro:0,acionamento:0,portaFechada:true,direcao:1,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'normal'});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
function normalizar(c={}){if(!c||typeof c!=='object'||Array.isArray(c))throw TypeError('controles');for(const k of Object.keys(c))if(!Object.hasOwn(defaults,k))throw RangeError('controle '+k);const s={...defaults,...c};for(const [k,a,b] of [['insercao',0,1],['giro',0,1],['acionamento',0,1],['transparencia',0,1],['explodido',0,1]])if(!Number.isFinite(s[k])||s[k]<a||s[k]>b)throw RangeError(k);for(const k of ['portaFechada','corte'])if(typeof s[k]!=='boolean')throw TypeError(k);if(!['correta','incompativel'].includes(s.chave)||!falhas.includes(s.falha)||![-1,1].includes(s.direcao))throw RangeError('estado');for(const k of ['destaque','isolamento'])if(s[k]!==null&&typeof s[k]!=='string')throw TypeError(k);return s;}
// Only two fictional key states. Not a key design or bypass simulation.
function calcularEstado(tipo,t,c={}){if(!tipos.includes(tipo)||!Number.isFinite(t)||t<0)throw RangeError('tipo/tempo');const s=normalizar(c);for(const k of ['destaque','isolamento'])if(s[k]!==null&&!partes[tipo].includes(s[k]))throw RangeError(k);const correta=s.chave==='correta'&&s.falha!=='chave_incompativel',inserida=s.insercao>=.999999,alinhado=correta&&inserida,liberado=alinhado&&s.falha!=='travamento'&&s.falha!=='mola_danificada';const giro=tipo==='cilindro'&&liberado?s.giro*Math.PI/2*s.direcao:0;const acionamento=tipo==='trinco'&&s.falha!=='travamento'?s.acionamento:0;const retorno=tipo==='trinco'&&s.falha==='mola_danificada'?0:1;const recolhimento=tipo==='trinco'?Math.max(acionamento,1-retorno):0;return {tipo,tempo:t,controles:s,correta,inserida,alinhado,liberado,anguloMiolo:giro,anguloMacaneta:acionamento*Math.PI/5,recolhimento,linguetaEstendida:1-recolhimento,portaRetida:tipo==='trinco'&&s.portaFechada&&recolhimento<.95,progressoInsercao:ease(s.insercao)};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02096FechadurasV1&&K.MPM02096FechadurasV1!==api)throw Error('colisão');K.MPM02096FechadurasV1=api;return api;}
function criar({THREE:T,scene,tipo='cilindro',nome='m02096_'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0}={}){if(!T?.Group||!tipos.includes(tipo)||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(escala)||escala<=0||!Number.isFinite(rotacaoY))throw TypeError('opções');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const groups={},anchors={},mats=[],geos=new Set(),covers=[],springs=[],lower=[],upper=[],moving={};let dead=false;const V=(x,y,z)=>new T.Vector3(x,y,z);const C={body:0x78929a,edge:0xa8b7b5,brass:0xd5a85e,brass2:0xf3cd82,pin:0xe3b76b,driver:0x80aca7,spring:0x657a81,dark:0x374a4d,wood:0xb47d55,red:0xc65e55,blue:0x76bccd};
for(const n of partes[tipo]){const q=new T.Group();q.name=n;g.add(q);groups[n]=q;}
function mesh(p,geo,col,metal=.35){const m=new T.MeshStandardMaterial({color:col,roughness:.55,metalness:metal});const o=new T.Mesh(geo,m);p.add(o);o.castShadow=true;o.receiveShadow=true;geos.add(geo);let q=p;while(q.parent&&q.parent!==g)q=q.parent;mats.push({mat:m,base:col,part:q.name});return o;}
function box(p,x,y,z,w,h,d,col,metal=.35){const o=mesh(p,new T.BoxGeometry(w,h,d),col,metal);o.position.set(x,y,z);return o;}
function cyl(p,x,y,z,r,h,col,axis='y',r2=r,start=0,len=Math.PI*2){const o=mesh(p,new T.CylinderGeometry(r,r2,h,28,1,false,start,len),col);o.position.set(x,y,z);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;}
function torus(p,x,y,z,r,t,col,axis='z'){const o=mesh(p,new T.TorusGeometry(r,t,8,36),col);o.position.set(x,y,z);if(axis==='x')o.rotation.y=Math.PI/2;return o;}
function poi(id,p,x,y,z){const o=new T.Object3D();o.name='poi_'+id;o.position.set(x,y,z);p.add(o);anchors[id]=o;}
function coil(p,x,y,z,r,h,turns,axis='y'){const points=[];for(let i=0;i<=turns*14;i++){const u=i/(turns*14),a=u*turns*Math.PI*2;points.push(axis==='x'?V((u-.5)*h,Math.cos(a)*r,Math.sin(a)*r):V(Math.cos(a)*r,(u-.5)*h,Math.sin(a)*r));}const o=mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),turns*14,.018,6,false),C.spring);o.position.set(x,y,z);return o;}
function sub(p,name){const q=new T.Group();q.name=name;p.add(q);return q;}
function bolt(p,x,y,z){const o=cyl(p,x,y,z,.065,.04,C.dark,'z');box(p,x,y,z+.025,.073,.014,.014,C.edge);return o;}
if(tipo==='cilindro'){
 // Rear solid half and removable front panel; deliberately oversized cutaway.
 const base=groups.carcaca;for(const [a,l,front] of [[Math.PI/2,Math.PI,false],[-Math.PI/2,Math.PI,true]]){const q=sub(base,front?'painel_frontal':'casco_traseiro');cyl(q,0,0,0,.76,3.4,C.body,'x',.76,a,l);if(front)covers.push(q);}
 const tower=sub(base,'torre');box(tower,0,.99,-.23,3.15,.70,.42,C.body);const cover=sub(base,'tampa_torre');box(cover,0,.99,.24,3.15,.70,.43,C.edge);covers.push(cover);for(const x of [-1.42,1.42])bolt(cover,x,1.22,.47);
 // Use a rear half-core and front half-core so the front cut actually reveals the pins.
 const core=groups.miolo;const back=sub(core,'miolo_traseiro');cyl(back,0,0,0,.48,3.05,C.brass,'x',.48,Math.PI/2,Math.PI);const front=sub(core,'miolo_frontal');cyl(front,0,0,0,.48,3.05,C.brass,'x',.48,-Math.PI/2,Math.PI);covers.push(front);for(const x of [-1.57,1.57])torus(core,x,0,0,.43,.055,C.brass2,'x');
 // Four equal conceptual columns; no real key-cut depths or manufacturing parameters.
 for(let i=0;i<4;i++){const x=-1.05+i*.70;const p=sub(groups.pinos,'pino_'+i),u=sub(groups.contrapinos,'contrapino_'+i);cyl(p,x,.18,.06,.095,.43,C.pin);cyl(u,x,.55,.06,.095,.31,C.driver);lower.push(p);upper.push(u);springs.push(coil(groups.molas,x,.88,.06,.071,.35,6));}
 const key=groups.chave;box(key,-.05,-.08,.09,2.7,.13,.14,C.brass2);for(let i=0;i<4;i++)box(key,-1.05+i*.70,-.015,.09,.28,.13,.14,C.brass2);torus(key,-1.73,0,.09,.32,.085,C.brass2,'z');box(key,-1.49,0,.09,.38,.18,.14,C.brass2);moving.key=key;
 const cam=groups.came;cyl(cam,1.85,0,0,.18,.35,C.brass2,'x');box(cam,1.99,-.20,0,.17,.55,.20,C.brass2);box(groups.linha,0,.48,.17,3.05,.025,.035,C.blue,.1);
 poi('centro',g,0,.35,0);poi('pinos',g,0,.48,.18);poi('chave',key,-1.5,0,.1);poi('came',cam,1.9,0,0);poi('molas',g,0,1.07,.1);poi('linha',groups.linha,0,.48,.2);
}else{
 const body=groups.carcaca;box(body,0,0,-.28,2.6,1.65,.18,C.body);for(const x of [-1.26,1.26])box(body,x,0,0,.08,1.65,.6,C.edge);for(const y of [-.8,.8])box(body,0,y,0,2.6,.08,.6,C.edge);const cover=sub(body,'tampa');box(cover,0,0,.32,2.6,1.65,.08,C.body);covers.push(cover);for(const x of [-1.1,1.1])for(const y of [-.65,.65])bolt(cover,x,y,.38);
 const handle=groups.macaneta;cyl(handle,-.6,0,.17,.13,.9,C.brass2,'z');const lever=box(handle,-1.0,0,.69,.95,.16,.17,C.brass2);box(handle,-1.45,0,.69,.13,.18,.23,C.brass2);moving.handle=sub(handle,'alavanca');moving.handle.position.set(-.6,0,.69);handle.remove(lever);moving.handle.add(lever);lever.position.set(-.4,0,0);const end=handle.children.find(o=>o.isMesh&&Math.abs(o.position.x+1.45)<1e-6);handle.remove(end);moving.handle.add(end);end.position.set(-.85,0,0);
 const follower=groups.seguidor;moving.follower=sub(follower,'seguidor_rotativo');moving.follower.position.set(-.6,0,.04);cyl(moving.follower,0,0,0,.30,.22,C.brass,'z');box(moving.follower,.22,.15,0,.5,.13,.18,C.brass2);
 const tongue=groups.lingueta;box(tongue,.54,0,0,1.48,.17,.18,C.edge);const shape=new T.Shape();shape.moveTo(1.12,-.24);shape.lineTo(1.75,-.24);shape.lineTo(1.92,.24);shape.lineTo(1.12,.24);shape.closePath();const tip=mesh(tongue,new T.ExtrudeGeometry(shape,{depth:.35,bevelEnabled:true,bevelSize:.035,bevelThickness:.025,bevelSegments:1,steps:1}),C.brass2);tip.position.z=-.175;
 springs.push(coil(groups.mola,.65,0,0,.15,.67,8,'x'));const strike=groups.batente;for(const y of [-.42,.42])box(strike,2.0,y,0,.2,.25,.62,C.wood,.05);box(strike,2.15,0,-.26,.45,1.12,.12,C.edge);for(const y of [-.58,.58])bolt(strike,2.12,y,.08);
 poi('centro',g,.27,0,0);poi('macaneta',g,-.6,0,.69);poi('lingueta',tongue,1.65,0,.15);poi('mola',groups.mola,.65,0,.1);poi('batente',strike,2.1,0,0);poi('seguidor',moving.follower,0,0,.15);
}
const offsets=Object.fromEntries(Object.keys(groups).map((n,i)=>[n,V((i%3-1)*.42,(Math.floor(i/3)+1)*.22,(i%2?1:-1)*.5)]));
function atualizar(t,c={}){if(dead)throw Error('instância descartada');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [n,p] of Object.entries(groups)){p.position.copy(offsets[n]).multiplyScalar(o.explodido);p.rotation.set(0,0,0);p.visible=o.isolamento===null||o.isolamento===n;}
 for(const p of covers)p.visible=!o.corte||o.transparencia>0||o.explodido>0||o.isolamento===p.parent.name;
 if(tipo==='cilindro'){const a=s.anguloMiolo;for(const n of ['miolo','pinos','chave','came'])groups[n].rotation.x=a;groups.chave.position.x-=3.2*(1-s.progressoInsercao);for(let i=0;i<lower.length;i++){const lift=s.progressoInsercao*(s.correta?.09:(i%2?.025:.045));lower[i].position.y=lift-.005;upper[i].position.y=lift-.005;springs[i].scale.y=1-lift/.35;springs[i].position.y=.875+lift/2;}groups.linha.visible=groups.linha.visible&&o.corte;}
 else{moving.handle.rotation.z=s.anguloMacaneta;moving.follower.rotation.z=s.anguloMacaneta;groups.lingueta.position.x-=.65*s.recolhimento;springs[0].scale.x=1-.55*s.recolhimento;springs[0].position.x=.65-.18*s.recolhimento;groups.batente.position.x+=o.portaFechada?0:.85;}
 for(const r of mats){r.mat.color.setHex(r.part==='chave'&&!s.correta?0xb77c69:r.base);let alpha=['carcaca','miolo'].includes(r.part)?1-.86*o.transparencia:1;r.mat.opacity=alpha;r.mat.transparent=alpha<1;r.mat.depthWrite=alpha===1;r.mat.emissive.setHex(o.destaque===r.part?0x392a0b:0);}
 g.updateMatrixWorld(true);return s;}
 function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function pontoInteresse(id){if(!Object.hasOwn(anchors,id))throw RangeError(id);return anchors[id].getWorldPosition(new T.Vector3());}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const r of mats)r.mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,partes:groups,pois:Object.keys(anchors),portas:[],atualizar,componente,pontoInteresse,descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02096FechadurasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02096FechadurasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02096FechadurasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02096FechadurasV1",true);

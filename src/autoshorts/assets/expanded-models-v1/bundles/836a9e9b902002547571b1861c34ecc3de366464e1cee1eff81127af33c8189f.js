;(function(){if(Object.hasOwn(K,"MPM02099EscritaV1")||Object.hasOwn(window,"MPM02099EscritaV1"))throw Error("Expanded namespace occupied: "+"MPM02099EscritaV1");})();
/* M02.099 — modelos didáticos, sem dimensões de fabricação. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02099EscritaV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
const tipos=Object.freeze(['caneta','lapiseira']),falhas=Object.freeze(['nenhuma','travamento','mola','sem_consumivel']);
const partes=Object.freeze({caneta:Object.freeze(['corpo','botao','came','mola','refil','esfera','escrita']),lapiseira:Object.freeze(['corpo','botao','reservatorio','mola','pinca','anel','grafite','escrita'])});
const defaults=Object.freeze({velocidade:1,modo:'clique',frequencia:.7,cliquesIniciais:0,passoMm:.5,estoqueMm:40,tinta:1,distancia:0,direcao:1,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'nenhuma'});
function normalizar(tipo,c={}){if(!tipos.includes(tipo))throw RangeError('tipo');const o={...defaults,...c};for(const [n,a,b] of [['velocidade',0,30],['frequencia',.1,5],['cliquesIniciais',0,1000],['passoMm',.1,1.5],['estoqueMm',0,60],['tinta',0,1],['distancia',0,100],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[n]))throw TypeError(n);o[n]=clamp(o[n],a,b);}o.cliquesIniciais=Math.floor(o.cliquesIniciais);if(![1,-1].includes(o.direcao)||!['clique','escrita','parado'].includes(o.modo)||!falhas.includes(o.falha)||typeof o.corte!=='boolean')throw RangeError('controle');for(const n of ['destaque','isolamento'])if(o[n]!==null&&!partes[tipo].includes(o[n]))throw RangeError(n);return o;}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t)||t<0)throw RangeError('tempo');const o=normalizar(tipo,c),u=o.modo==='clique'&&o.falha!=='travamento'&&o.falha!=='mola'?t*o.velocidade*o.frequencia:0;if(!Number.isFinite(u))throw RangeError('tempo excessivo');const n=Math.floor(u),p=u-n,press=smooth(0,.36,p)*(1-smooth(.55,.95,p)),index=n+smooth(.37,.55,p),count=o.cliquesIniciais+n;const old=count%2,target=1-old,changed=smooth(.37,.55,p),latch=old+(target-old)*changed;
const feed= n+smooth(.08,.46,p);const stock=o.falha==='sem_consumivel'?0:o.estoqueMm;const advanced=Math.min(stock,(o.cliquesIniciais+feed)*o.passoMm);const travel=o.modo==='escrita'?o.distancia*t*o.velocidade:0;const used=o.falha==='sem_consumivel'?0:tipo==='lapiseira'?Math.min(advanced,travel*.05):old===1?Math.min(o.tinta,travel*.0005):0;const exposure=tipo==='caneta'?.19*latch:Math.max(0,advanced-used);const available=tipo==='caneta'?(o.falha==='sem_consumivel'?0:o.tinta-used):Math.max(0,stock-advanced);const ink=tipo==='caneta'?Math.max(0,available):0;const wrote=o.modo==='escrita'&&o.falha!=='sem_consumivel'&&(tipo==='caneta'?old===1&&o.tinta>0:advanced>0);const length=wrote?Math.min(travel,tipo==='caneta'?o.tinta/.0005:advanced/.05):0;
return {tipo,controles:o,cliques:count,fase:p,pressao:press,anguloCame:(o.cliquesIniciais+index)*Math.PI/2,travado:latch>.999,curso:tipo==='caneta'?Math.max(.19*latch,.33*press):.22*press,aberturaPinca:smooth(.33,.46,p)*(1-smooth(.62,.84,p)),avancoMm:tipo==='lapiseira'?advanced:0,grafiteExpostoMm:tipo==='lapiseira'?exposure:0,grafiteRestanteMm:tipo==='lapiseira'?available:0,tintaRestante:ink,consumido:used,anguloEsfera:o.direcao*length/.12,linha:length,estado:o.falha!=='nenhuma'?o.falha:o.modo==='clique'?(press>.05?'pressionado':'repouso'):wrote?'escrita':'repouso'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02099EscritaV1&&K.MPM02099EscritaV1!==api)throw Error('namespace ocupado');K.MPM02099EscritaV1=api;return api;}
function criar({THREE:T,scene,tipo='caneta',nome,escala=1,posicao=[0,0,0],rotacaoY=0,cor}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group();g.name=nome||'M02.099_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const groups={},anchors={},mats=[],geos=new Set(),covers=[];let dead=false;const C={body:cor??(tipo==='caneta'?0x528e91:0x76995c),dark:0x344747,metal:0xadbcc0,brass:0xd5ae68,cream:0xffe9bd,ink:0x24547e,graph:0x46494b};const V=(...x)=>new T.Vector3(...x);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const n of partes[tipo])groups[n]=sub(g,n);
function mesh(p,geo,color,metal=.2){const mat=new T.MeshStandardMaterial({color,metalness:metal,roughness:.56,side:T.DoubleSide});const q=new T.Mesh(geo,mat);p.add(q);geos.add(geo);let owner=p;while(owner&&!Object.values(groups).includes(owner))owner=owner.parent;mats.push({mat,part:owner?.name});return q;}
function cyl(p,y,r,h,c,x=0,z=0,rBottom=r){const q=mesh(p,new T.CylinderGeometry(r,rBottom,h,32),c,.3);q.position.set(x,y,z);return q;}
function box(p,x,y,z,w,h,d,c){const q=mesh(p,new T.BoxGeometry(w,h,d),c);q.position.set(x,y,z);return q;}
function tube(p,pts,r,c){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),Math.max(32,pts.length*2),r,8,false),c,.42);}
// Casca realmente oca, duas metades concêntricas com bordas de corte.
function shell(p,y,h,r0,r1,th,c,front){const a=front?0:Math.PI,vs=[],ix=[];for(let j=0;j<=32;j++){const v=a+j*Math.PI/32;for(const [r,yy] of [[r0,y+h/2],[r1,y-h/2],[r0-th,y+h/2],[r1-th,y-h/2]])vs.push(r*Math.cos(v),yy,r*Math.sin(v));if(j>0){const k=j*4,b=k-4;for(const [m,n] of [[0,1],[3,2],[2,0],[1,3]])ix.push(b+m,b+n,k+m,k+m,b+n,k+n);}}for(const k of [0,128])ix.push(k,k+1,k+2,k+2,k+1,k+3);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals();return mesh(p,geo,c);}
function pair(p,y,h,r0,r1,th,c){shell(p,y,h,r0,r1,th,c,false);const q=sub(p,'metade_frontal');shell(q,y,h,r0,r1,th,c,true);covers.push(q);}
function ring(p,y,r,th,c){const q=mesh(p,new T.TorusGeometry(r,th,8,40),c,.55);q.rotation.x=Math.PI/2;q.position.y=y;return q;}
function poi(n,p,x,y,z){const q=new T.Object3D();q.name='poi_'+n;q.position.set(x,y,z);p.add(q);anchors[n]=q;}
const b=groups.corpo;pair(b,2.8,3.6,.30,.30,.045,C.body);pair(b,.78,.44,.30,.06,.025,C.metal);pair(b,1.34,.68,.325,.325,.052,C.dark);pair(b,4.76,.32,.30,.30,.045,C.metal);for(let i=0;i<7;i++){ring(b,1.06+.085*i,.325,.011,C.dark);}box(b,.33,4.14,-.04,.075,.86,.13,C.brass);box(b,.31,4.57,-.04,.21,.08,.13,C.brass);
const button=sub(groups.botao,'cursor');cyl(button,5.03,.22,.36,C.body);cyl(button,4.78,.125,.20,C.metal);ring(button,5.20,.20,.024,C.brass);
const spring=sub(groups.mola,'helice');spring.position.y=tipo==='caneta'?1.00:2.86;const pts=[];for(let i=0;i<=144;i++){const a=i/144*TAU*6;pts.push([.17*Math.cos(a),i/144*.52,.17*Math.sin(a)]);}tube(spring,pts,.021,C.metal);let rotor,refill,ball,lead,jaws=[],collar,tank,ink;
if(tipo==='caneta'){rotor=sub(groups.came,'rotor');cyl(rotor,4.27,.17,.29,C.brass);for(let i=0;i<4;i++){const a=i*TAU/4;const q=box(rotor,.17*Math.cos(a),4.36,.17*Math.sin(a),.13,.20,.09,C.cream);q.rotation.y=-a;q.rotation.z=.27;}for(let i=0;i<4;i++){const a=i*TAU/4;box(groups.came,.23*Math.cos(a),4.52,.23*Math.sin(a),.075,.30,.075,C.dark);}refill=sub(groups.refil,'cartucho');pair(refill,2.75,2.88,.108,.108,.020,C.cream);ink=cyl(refill,2.75,.072,2.70,C.ink);cyl(refill,1.24,.12,.14,C.metal);cyl(refill,.85,.085,.60,C.brass,0,0,.046);ball=sub(groups.esfera,'portador');ball.position.y=.65;const sphere=mesh(ball,new T.SphereGeometry(.052,20,12),C.metal,.8);const dot=mesh(ball,new T.SphereGeometry(.017,12,8),C.ink);dot.position.set(0,-.046,.023);poi('ponta',ball,0,0,0);}else{tank=sub(groups.reservatorio,'tanque');pair(tank,3.55,2.05,.15,.15,.025,C.cream);for(let i=0;i<5;i++)cyl(tank,3.55,.025,1.65,C.graph,.07*Math.cos(i*TAU/5),.07*Math.sin(i*TAU/5));const chuck=sub(groups.pinca,'cursor');cyl(chuck,2.35,.10,1.1,C.brass);for(let i=0;i<3;i++){const a=i*TAU/3,q=sub(chuck,'mandibula_'+i);q.rotation.y=-a;box(q,.06,1.61,0,.08,.37,.068,C.brass);jaws.push(q);}rotor=chuck;collar=sub(groups.anel,'anel_fixo');pair(collar,1.66,.22,.20,.20,.055,C.metal);lead=sub(groups.grafite,'mina');cyl(lead,1.325,.024,1.45,C.graph);cyl(groups.anel,.57,.052,.25,C.metal);poi('ponta',lead,0,.53,0);}
const trace=box(groups.escrita,0,.13,0,1,.022,.09,tipo==='caneta'?C.ink:C.graph);const paper=box(groups.escrita,0,.08,0,2.5,.07,1.6,0xf8f1db);poi('centro',g,0,2.65,0);for(const [n,p,y] of [['corpo',b,2.8],['botao',groups.botao,5],['mola',groups.mola,tipo==='caneta'?1.26:3.12],...(tipo==='caneta'?[['came',groups.came,4.38],['refil',groups.refil,2.6],['esfera',groups.esfera,.65]]:[['reservatorio',groups.reservatorio,3.5],['pinca',groups.pinca,1.7],['anel',groups.anel,1.66],['grafite',groups.grafite,1.3]]),['escrita',groups.escrita,.12]])poi(n,p,0,y,0);
const base=Object.fromEntries(Object.entries(groups).map(([n,p])=>[n,p.position.clone()]));function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,[n,p]] of Object.entries(Object.entries(groups))){p.position.copy(base[n]).addScaledVector(V((Number(i)%2?1:-1)*(.28+.23*Number(i)),0,Number(i)*.08),o.explodido);p.visible=o.isolamento===null||o.isolamento===n;}button.position.y=-.33*s.pressao;spring.scale.y=Math.max(.25,1-s.curso/.62);if(refill){refill.position.y=-s.curso;rotor.position.y=-s.curso;rotor.rotation.y=s.anguloCame;ball.position.y=.65-s.curso;ball.rotation.x=s.anguloEsfera;ink.scale.y=s.tintaRestante;ink.position.y=1.40+1.35*s.tintaRestante;ink.visible=s.tintaRestante>0;}else{tank.position.y=-s.curso;rotor.position.y=-s.curso;jaws.forEach(q=>{q.scale.x=1+s.aberturaPinca*.7;});lead.position.y=-Math.min(.35,s.grafiteExpostoMm*.025);lead.visible=o.falha!=='sem_consumivel'&&o.estoqueMm>0;}
trace.scale.x=Math.max(.001,Math.min(2,s.linha*.08));trace.position.x=o.direcao*(-1+trace.scale.x/2);trace.visible=s.linha>0;paper.visible=o.modo==='escrita'||o.isolamento==='escrita';for(const p of covers)p.visible=!o.corte||o.transparencia>0||o.explodido>0;for(const {mat,part} of mats){mat.opacity=['corpo','refil','reservatorio','anel'].includes(part)?1-.88*o.transparencia:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===part?0x463317:0);}g.updateMatrixWorld(true);return s;}
function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function pontoInteresse(id){if(!Object.hasOwn(anchors,id))throw RangeError(id);g.updateWorldMatrix(true,true);return anchors[id].getWorldPosition(V());}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(anchors),portas:[],atualizar,componente,pontoInteresse,descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02099EscritaV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02099EscritaV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02099EscritaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02099EscritaV1",true);

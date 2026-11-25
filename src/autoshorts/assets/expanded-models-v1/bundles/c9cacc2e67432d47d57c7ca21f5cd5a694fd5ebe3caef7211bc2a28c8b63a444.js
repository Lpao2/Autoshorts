;(function(){if(Object.hasOwn(K,"MPM02100TorneirasV1")||Object.hasOwn(window,"MPM02100TorneirasV1"))throw Error("Expanded namespace occupied: "+"MPM02100TorneirasV1");})();
/* M02.100 — hidráulica doméstica, modelo didático; não dimensionamento. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02100TorneirasV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
const tipos=Object.freeze(['ceramica','pressao','esfera']),falhas=Object.freeze(['nenhuma','vedacao','obstrucao','travado']);
const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,Object.freeze(['corpo','acionamento','vedacao',...(t==='ceramica'?['disco_fixo','disco_movel','bica']:t==='pressao'?['haste','obturador','assento']:['esfera','haste']), 'fluxo'])])));
const defaults=Object.freeze({abertura:0.7,modo:'manual',velocidade:1,direcao:1,pressaoKPa:100,diametroMm:12,coeficiente:.62,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'nenhuma'});
function normalizar(tipo,c={}){if(!tipos.includes(tipo))throw RangeError('tipo');const o={...defaults,...c};for(const [n,a,b] of [['abertura',0,1],['velocidade',0,30],['pressaoKPa',0,600],['diametroMm',3,30],['coeficiente',.1,1],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[n]))throw TypeError(n);o[n]=clamp(o[n],a,b);}if(![1,-1].includes(o.direcao)||!['manual','ciclo'].includes(o.modo)||!falhas.includes(o.falha)||typeof o.corte!=='boolean')throw RangeError('controle');for(const n of ['destaque','isolamento'])if(o[n]!==null&&!partes[tipo].includes(o[n]))throw RangeError(n);return o;}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t)||t<0)throw RangeError('tempo');const o=normalizar(tipo,c),time=t*o.velocidade;if(!Number.isFinite(time))throw RangeError('tempo excessivo');const a=o.falha==='travado'?0:o.modo==='ciclo'?.5-.5*Math.cos(Math.acos(1-2*o.abertura)+time*o.direcao*TAU/8):o.abertura;
// Cerâmica: setores iguais de 90°: sobreposição angular linear. Registro de pressão: área anular aproximada. Esfera: curva ilustrativa, não Cv medido.
const fr=tipo==='ceramica'?a:tipo==='pressao'?Math.min(1,1.6*a):Math.pow(Math.sin(a*Math.PI/2),2);const leak=o.falha==='vedacao'?.018*(1-fr):0,restriction=o.falha==='obstrucao'?.25:1;const area=Math.PI*(o.diametroMm/1000)**2/4;const effective=area*(fr+leak)*restriction;const q=o.coeficiente*effective*Math.sqrt(2*o.pressaoKPa*1000/998)*60000;
return {tipo,controles:o,abertura:a,angulo:(tipo==='pressao'?2:0.5)*Math.PI*a,curso:tipo==='pressao'?.44*a:0,fracaoArea:fr,areaEfetivaM2:effective,vazaoLMin:q,vazamentoLMin:o.coeficiente*area*leak*restriction*Math.sqrt(2*o.pressaoKPa*1000/998)*60000,estado:o.falha!=='nenhuma'?o.falha:a===0?'fechado':a===1?'aberto':'parcial',tempoVisual:time};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02100TorneirasV1&&K.MPM02100TorneirasV1!==api)throw Error('namespace ocupado');K.MPM02100TorneirasV1=api;return api;}
function criar({THREE:T,scene,tipo='ceramica',nome,escala=1,posicao=[0,0,0],rotacaoY=0,cor}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group();g.name=nome||'M02.100_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const groups={},anchors={},mats=[],geos=new Set(),covers=[];let dead=false;const C={body:cor??0xb5c3bd,brass:0xc7a268,steel:0xaebfc4,dark:0x394b4a,ceramic:0xf0dfbc,blue:0x5ba6ca,green:0x568b78};const V=(...x)=>new T.Vector3(...x);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const n of partes[tipo])groups[n]=sub(g,n);
function mesh(p,geo,c,metal=.25){const mat=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.48,side:T.DoubleSide});const m=new T.Mesh(geo,mat);p.add(m);geos.add(geo);let owner=p;while(owner&&!Object.values(groups).includes(owner))owner=owner.parent;mats.push({mat,part:owner?.name});return m;}
function cyl(p,x,y,z,r,h,c,axis='y'){const m=mesh(p,new T.CylinderGeometry(r,r,h,32),c);m.position.set(x,y,z);if(axis==='x')m.rotation.z=Math.PI/2;return m;}
function box(p,x,y,z,w,h,d,c){const m=mesh(p,new T.BoxGeometry(w,h,d),c);m.position.set(x,y,z);return m;}
function tube(p,pts,r,c){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>V(...v))),48,r,12,false),c);}
// Segmento anular fechado em todas as bordas (sem faces sólidas sobre o vão).
function sector(p,r1,r2,h,start,arc,c){const vs=[],ix=[],N=32;for(let j=0;j<=N;j++){const a=start+arc*j/N;for(const [r,y] of [[r2,h/2],[r2,-h/2],[r1,h/2],[r1,-h/2]])vs.push(r*Math.cos(a),y,r*Math.sin(a));if(j){const b=4*j-4,k=4*j;for(const [m,n] of [[0,1],[3,2],[2,0],[1,3]])ix.push(b+m,b+n,k+m,k+m,b+n,k+n);}}for(const k of [0,N*4])ix.push(k,k+1,k+2,k+2,k+1,k+3);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals();return mesh(p,geo,c);}
function shell(p,x,y,z,r,h,axis='y',c=C.body){for(let i=0;i<2;i++){const q=sub(p,'casca_'+i);q.position.set(x,y,z);if(axis==='x')q.rotation.z=Math.PI/2;sector(q,r-.09,r,h,Math.PI*i,Math.PI,c);if(i===0)covers.push(q);}}
function ring(p,x,y,z,r,th,c,axis='y'){const m=mesh(p,new T.TorusGeometry(r,th,10,40),c);m.position.set(x,y,z);m.rotation.x=Math.PI/2;if(axis==='x')m.rotation.set(0,Math.PI/2,0);return m;}
function flange(p,x,y,z,r,axis='y'){ring(p,x,y,z,r,.055,C.brass,axis);}
function poi(n,p,x,y,z){const q=new T.Object3D();q.name='poi_'+n;q.position.set(x,y,z);p.add(q);anchors[n]=q;}
const b=groups.corpo,act=sub(groups.acionamento,'rotor');let move,stem,ball;let path;
if(tipo==='ceramica'){shell(b,0,1.3,0,.66,2.6);shell(b,0,2.45,0,.78,.38);flange(b,0,.13,0,.63);cyl(act,0,3.10,0,.18,.75,C.brass);box(act,.40,3.43,0,1.13,.19,.32,C.green);ring(groups.vedacao,0,.75,0,.50,.07,C.dark);ring(groups.vedacao,0,1.19,0,.50,.06,C.dark);function disc(p,y){const d=sub(p,'disco');d.position.y=y;sector(d,.04,.51,.13,0,Math.PI/2,C.ceramic);sector(d,.04,.51,.13,Math.PI,Math.PI/2,C.ceramic);cyl(d,0,0,0,.10,.13,C.ceramic);sector(d,.49,.54,.13,0,TAU,C.ceramic);return d;}disc(groups.disco_fixo,1.0);move=disc(groups.disco_movel,1.13);cyl(groups.disco_movel,0,1.57,0,.13,.75,C.brass);shell(groups.bica,.68,2.12,0,.32,1.45,'x');shell(groups.bica,1.43,1.82,0,.32,.70);flange(groups.bica,1.43,1.49,0,.31);path=[[0,0,0],[0,.6,0],[0,1.07,.25],[0,1.65,0],[.15,2.12,0],[1.43,2.12,0],[1.43,1.5,0],[1.43,.35,0]];poi('entrada',g,0,0,0);poi('saida',g,1.43,1.45,0);}
else{shell(b,-1.23,1.18,0,.52,1.1,'x');shell(b,1.23,1.18,0,.52,1.1,'x');shell(b,0,1.18,0,.85,1.72,'x');flange(b,-1.79,1.18,0,.53,'x');flange(b,1.79,1.18,0,.53,'x');shell(b,0,2.12,0,.42,.78);ring(groups.vedacao,0,2.37,0,.30,.06,C.dark);
if(tipo==='pressao'){cyl(act,0,2.86,0,.13,.58,C.brass);ring(act,0,3.07,0,.58,.075,C.green);for(let i=0;i<4;i++){const a=i*TAU/4;const q=box(act,0,3.07,0,.98,.12,.10,C.green);q.rotation.y=a;}stem=sub(groups.haste,'cursor');cyl(stem,0,2.16,0,.16,1.38,C.brass);const pts=[];for(let i=0;i<=120;i++){let a=i/120*TAU*5;pts.push([.18*Math.cos(a),1.80+i/120*.62,.18*Math.sin(a)]);}tube(stem,pts,.027,C.steel);move=sub(groups.obturador,'cursor');cyl(move,0,1.37,0,.40,.19,C.dark);cyl(move,0,1.51,0,.27,.14,C.brass);sector(groups.assento,.24,.54,.12,0,TAU,C.brass).position.y=1.21;box(groups.assento,-.39,1.07,0,.68,.16,1.18,C.brass);box(groups.assento,.40,1.28,0,.65,.16,1.18,C.brass);path=[[-1.9,1.18,0],[-.62,.83,0],[-.25,.79,0],[0,1.2,0],[.25,1.54,0],[.65,1.5,0],[1.9,1.18,0]];}
else{cyl(act,0,2.69,0,.15,.5,C.brass);box(act,.49,2.89,0,1.33,.16,.27,C.green);stem=sub(groups.haste,'rotor');cyl(stem,0,2.0,0,.13,1.32,C.brass);ball=sub(groups.esfera,'rotor');ball.position.y=1.18;const R=.67,r=.30,y=Math.sqrt(R*R-r*r),pp=[new T.Vector2(r,-y)];for(let i=0;i<=40;i++){const z=-y+2*y*i/40;pp.push(new T.Vector2(Math.sqrt(R*R-z*z),z));}pp.push(new T.Vector2(r,y),new T.Vector2(r,-y));const m=mesh(ball,new T.LatheGeometry(pp,48),C.brass,.65);m.rotation.z=Math.PI/2;for(const x of [-.64,.64])ring(groups.vedacao,x,1.18,0,.43,.09,C.cream??0xf4e6c9,'x');path=[[-1.9,1.18,0],[-.65,1.18,0],[.65,1.18,0],[1.9,1.18,0]];}
poi('entrada',g,-1.9,1.18,0);poi('saida',g,1.9,1.18,0);}
const curve=new T.CatmullRomCurve3(path.map(v=>V(...v)));const drops=[];for(let i=0;i<30;i++){const d=mesh(groups.fluxo,new T.SphereGeometry(.065,10,8),C.blue,0);drops.push(d);}poi('centro',g,0,1.65,0);for(const n of partes[tipo])poi(n,groups[n],n==='acionamento'?.2:0,n==='acionamento'?3:n==='bica'?2.1:n==='disco_fixo'||n==='disco_movel'?1.1:1.2,0);
const base=Object.fromEntries(Object.entries(groups).map(([n,p])=>[n,p.position.clone()]));function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;Object.entries(groups).forEach(([n,p],i)=>{p.position.copy(base[n]).addScaledVector(V((i%2?1:-1)*(.35+i*.22),i*.11,i*.06),o.explodido);p.visible=o.isolamento===null||o.isolamento===n;});act.rotation.y=tipo==='pressao'?s.angulo:(1-s.abertura)*Math.PI/2;if(tipo==='ceramica'){groups.disco_movel.rotation.y=act.rotation.y;}if(tipo==='pressao'){move.position.y=s.curso;stem.position.y=s.curso;stem.rotation.y=s.angulo;act.position.y=s.curso;}if(ball){ball.rotation.y=(1-s.abertura)*Math.PI/2;stem.rotation.y=ball.rotation.y;}const count=s.vazaoLMin>0?Math.max(1,Math.min(30,Math.ceil(s.vazaoLMin/1.2))):0;drops.forEach((d,i)=>{d.visible=i<count;const phase=((i/Math.max(1,count)+s.tempoVisual*Math.min(1.5,s.vazaoLMin/20))%1+1)%1;d.position.copy(curve.getPointAt(phase));});for(const q of covers)q.visible=!o.corte||o.transparencia>0||o.explodido>0;for(const {mat,part} of mats){mat.opacity=['corpo','bica'].includes(part)?1-.86*o.transparencia:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===part?0x413119:0);}g.updateMatrixWorld(true);return s;}
function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function pontoInteresse(id){if(!Object.hasOwn(anchors,id))throw RangeError(id);g.updateWorldMatrix(true,true);return anchors[id].getWorldPosition(V());}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(anchors),portas:['entrada','saida'],atualizar,componente,pontoInteresse,descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02100TorneirasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02100TorneirasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02100TorneirasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02100TorneirasV1",true);

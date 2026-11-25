;(function(){if(Object.hasOwn(K,"MPM02132RespiratorioV1")||Object.hasOwn(window,"MPM02132RespiratorioV1"))throw Error("Expanded namespace occupied: "+"MPM02132RespiratorioV1");})();
(function(h,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else h.MPM02132RespiratorioV1=a;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['pulmoes','alveolos']),falhas=Object.freeze(['nenhuma','apneia','obstrucao','restricao','membrana_espessa']);
const defaults=Object.freeze({rpm:15,volumeCorrenteMl:500,espacoMortoMl:150,volumeBaseMl:2400,fracaoInspiratoria:.4,areaRelativa:1,espessuraRelativa:1,po2Alveolo:104,po2Sangue:40,pco2Alveolo:40,pco2Sangue:45,gravidade:.5,velocidade:1,direcao:1,tempoBase:0,explodido:0,transparencia:0,corte:true,mostrarFluxo:true,destaque:'',isolamento:'',falha:'nenhuma'});
const partes=Object.freeze({pulmoes:Object.freeze(['base','traqueia','bronquios','bronquiolos','pulmao_direito','pulmao_esquerdo','parede_anterior','diafragma','costelas','fluxo','obstrucao']),alveolos:Object.freeze(['base','bronquiolo','sacos_alveolares','parede_anterior','membrana','capilar_entrada','capilar_saida','hemacias','oxigenio','carbono'])});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(x,n)=>((x%n)+n)%n,smooth=x=>x*x*(3-2*x),der=x=>6*x*(1-x);
function normalizar(tipo,c={}){if(!tipos.includes(tipo))throw RangeError('tipo');const o={...defaults};for(const [k,[a,b]]of Object.entries({rpm:[4,45],volumeCorrenteMl:[0,1500],espacoMortoMl:[0,350],volumeBaseMl:[1000,4000],fracaoInspiratoria:[.2,.65],areaRelativa:[.1,2],espessuraRelativa:[.5,5],po2Alveolo:[0,160],po2Sangue:[0,160],pco2Alveolo:[0,100],pco2Sangue:[0,100],gravidade:[0,1],velocidade:[0,8],tempoBase:[-600,600],explodido:[0,1],transparencia:[0,1]}))o[k]=clamp(Number.isFinite(c[k])?c[k]:o[k],a,b);for(const k of ['corte','mostrarFluxo'])if(typeof c[k]==='boolean')o[k]=c[k];for(const [k,vs]of Object.entries({falha:falhas,destaque:partes[tipo],isolamento:partes[tipo]}))if(vs.includes(c[k]))o[k]=c[k];o.direcao=c.direcao===-1?-1:1;return o;}
function calcularEstado(tipo,t=0,c={}){if(!Number.isFinite(t))throw TypeError('tempo');c=normalizar(tipo,c);const tempo=c.tempoBase+t*c.velocidade*c.direcao,periodo=60/c.rpm,fase=mod(tempo/periodo,1),g=c.gravidade;let vt=c.volumeCorrenteMl,rpm=c.rpm,esp=c.espessuraRelativa;if(c.falha==='apneia'&&g>0){vt=0;rpm=0;}if(c.falha==='obstrucao')vt*=1-.9*g;if(c.falha==='restricao')vt*=1-.75*g;if(c.falha==='membrana_espessa')esp*=1+4*g;const insp=fase<c.fracaoInspiratoria, u=insp?fase/c.fracaoInspiratoria:(fase-c.fracaoInspiratoria)/(1-c.fracaoInspiratoria),frac=insp?smooth(u):1-smooth(u),fluxo=vt*(insp?1:-1)*der(u)/(periodo*(insp?c.fracaoInspiratoria:1-c.fracaoInspiratoria));const deltaO2=c.po2Alveolo-c.po2Sangue,deltaCO2=c.pco2Sangue-c.pco2Alveolo;return {tipo,tempo,controles:c,periodoS:periodo,fase,etapa:vt===0?'sem_ventilacao':insp?'inspiracao':'expiracao',rpmEfetiva:rpm,volumeCorrenteMl:vt,volumeMl:c.volumeBaseMl+vt*frac,expansao:vt*frac/1500,fluxoMlS:fluxo,ventilacaoMinL:rpm*vt/1000,ventilacaoAlveolarL:rpm*Math.max(0,vt-c.espacoMortoMl)/1000,deltaO2,deltaCO2,indiceO2:c.areaRelativa/esp*deltaO2/64,indiceCO2:c.areaRelativa/esp*deltaCO2/5,espessuraEfetiva:esp,estado:c.falha};}
function construir({THREE:T=globalThis.THREE,scene,tipo='pulmoes',nome='M02.132-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},meshes=[],V=a=>new T.Vector3(...a),parts=partes[tipo];let disposed=false;for(const id of parts){ps[id]=new T.Group();ps[id].name=id;g.add(ps[id]);}const pink=0xd89a94,bone=0xe6d4ae,air=0x70bfd1,red=0xcb7568,blue=0x789bb7;
function mesh(id,geo,col,p=[0,0,0],s=[1,1,1]){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.76,flatShading:true,side:T.DoubleSide}));m.position.set(...p);m.scale.set(...s);ps[id].add(m);meshes.push({m,id,col});return m;}const box=(id,p,s,col)=>mesh(id,new T.BoxGeometry(1,1,1),col,p,s),ball=(id,p,s,col)=>mesh(id,new T.SphereGeometry(1,16,12),col,p,s),curve=p=>new T.CatmullRomCurve3(p.map(V)),tube=(id,p,r,col,alpha=1)=>{const m=mesh(id,new T.TubeGeometry(curve(p),30,r,8,false),col);m.userData.alpha=alpha;return m;};box('base',[0,.07,0],[4.5,.14,2.8],0x88a997);
const moving=[],airPaths=[],ports={},gas=[],blood=[];let diaphragm,plug,membrane;
if(tipo==='pulmoes'){
const tr=[[0,4.6,0],[0,4.0,0],[0,3.4,0]];tube('traqueia',tr,.17,0xc6ad91,.45);ports.entrada={id:'traqueia',p:tr[0]};for(let i=0;i<8;i++){const r=mesh('traqueia',new T.TorusGeometry(.18,.032,6,18,Math.PI*1.7),bone,[0,3.48+i*.14,0]);r.rotation.x=Math.PI/2;}
for(const side of [-1,1]){const id=side===-1?'pulmao_direito':'pulmao_esquerdo',x=side*.96,y=2.23,z=0,sc=[side===-1?.91:.82,1.39,.66];const back=mesh(id,new T.SphereGeometry(1,18,14,Math.PI,Math.PI),pink,[x,y,z],sc);const front=mesh('parede_anterior',new T.SphereGeometry(1,18,14,0,Math.PI),pink,[x,y,z],sc);moving.push({m:back,s:sc},{m:front,s:sc});const trunk=[[0,3.4,0],[side*.50,3.02,0],[side*.94,2.65,0]];tube('bronquios',trunk,.117,0xc8aa92,.45);const ends=[[side*1.36,3.15,.06],[side*1.55,2.48,.13],[side*1.18,1.55,.14],[side*.65,1.74,-.10]];for(const end of ends){const branch=[trunk.at(-1),[side*(.94+Math.abs(end[0]))/2,(2.65+end[1])/2,.06],end];tube('bronquiolos',branch,.052,0xe7c6a9,.65);const p=curve([...tr,...trunk.slice(1),...branch.slice(1)]);airPaths.push({p,points:Array.from({length:8},()=>ball('fluxo',[0,0,0],[.045,.045,.045],air))});}
for(let i=0;i<6;i++){const yy=1.15+i*.41,ww=1.5-.065*i;tube('costelas',[[side*.22,yy,-.44],[side*ww,yy,-.58],[side*(ww+.23),yy,0],[side*ww,yy,.63],[side*.30,yy,.66]],.048,bone,.65);}}
diaphragm=ball('diafragma',[0,.72,0],[1.92,.29,.84],0xb86d65);plug=ball('obstrucao',[.51,3.01,0],[.17,.16,.17],0xe2ac62);
}else{
const tr=[[-1.9,3.55,0],[-1.32,3.22,0],[-.75,2.8,0]];tube('bronquiolo',tr,.18,0xc8ac91,.5);ports.entrada={id:'bronquiolo',p:tr[0]};for(const p of [[-.58,2.65,0],[.04,3.04,0],[.56,2.53,0],[.18,1.98,0],[-.52,1.92,0],[.02,2.55,-.48]]){tube('bronquiolo',[tr.at(-1),[(p[0]-.75)/2,(p[1]+2.8)/2,p[2]/2],p],.09,0xc8ac91,.5);const s=[.43,.43,.39];for(const [id,phi]of [['sacos_alveolares',Math.PI],['parede_anterior',0]]){const m=mesh(id,new T.SphereGeometry(1,16,12,phi,Math.PI),pink,p,s);moving.push({m,s});}}
membrane=ball('membrana',[.91,2.48,0],[.09,.54,.56],0xe2c49b);membrane.userData.alpha=.65;const p1=[[-1.9,1.05,.45],[-1.18,1.30,.53],[-.35,1.37,.58],[.40,1.52,.56],[.86,1.95,.55],[1.10,2.48,.52]],p2=[p1.at(-1),[1.40,2.93,.43],[1.70,3.4,.18],[1.93,3.7,0]];tube('capilar_entrada',p1,.115,blue,.44);tube('capilar_saida',p2,.115,red,.44);ports.sangue_entrada={id:'capilar_entrada',p:p1[0]};ports.sangue_saida={id:'capilar_saida',p:p2.at(-1)};const path=curve([...p1,...p2.slice(1)]);for(let i=0;i<14;i++)blood.push({m:ball('hemacias',[0,0,0],[.075,.035,.075],red),p:path});for(const [id,col,from,to]of [['oxigenio',0x7bc3d1,[.58,2.6,.20],[1.11,2.42,.52]],['carbono',0xd9a15e,[1.11,2.20,.52],[.58,2.24,.18]]]){const p=curve([from,[(from[0]+to[0])/2,(from[1]+to[1])/2,(from[2]+to[2])/2],to]);gas.push({id,p,points:Array.from({length:7},()=>ball(id,[0,0,0],[.045,.045,.045],col))});}}
function atualizar(t=0,c={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,c);c=s.controles;for(const {m,s:sc}of moving){const f=1+.15*s.expansao;m.scale.set(sc[0]*f,sc[1]*f,sc[2]*f);}if(diaphragm){diaphragm.position.y=.72-.22*s.expansao;diaphragm.scale.y=.29-.12*s.expansao;}if(plug)plug.scale.setScalar(.17*c.gravidade);if(membrane)membrane.scale.x=.09*Math.min(4,s.espessuraEfetiva);for(const [i,id]of parts.entries()){const p=ps[id];p.visible=(!c.isolamento||c.isolamento===id)&&(id!=='parede_anterior'||!c.corte||c.isolamento===id)&&(id!=='obstrucao'||c.falha==='obstrucao'&&c.gravidade>0)&&(!['fluxo','hemacias','oxigenio','carbono'].includes(id)||c.mostrarFluxo&&c.explodido<.01);p.position.set(id==='base'?0:((i%2)*2-1)*c.explodido*(.30+i%4*.12),id==='base'?0:c.explodido*(i%3-.7)*.18,id==='base'?0:c.explodido*((i%3)-1)*.42);}for(const seg of airPaths)for(const [i,p]of seg.points.entries()){p.visible=Math.abs(s.fluxoMlS)>1e-6;const q=mod(i/seg.points.length+(s.volumeMl-c.volumeBaseMl)/Math.max(1,s.volumeCorrenteMl)*.75,1);p.position.copy(seg.p.getPointAt(q));}for(const [i,b]of blood.entries()){const q=mod(i/blood.length+s.tempo*.16,1);b.m.position.copy(b.p.getPointAt(q));b.m.userData.blood=q;}for(const seg of gas){const ix=seg.id==='oxigenio'?s.indiceO2:s.indiceCO2;for(const [i,m]of seg.points.entries()){m.visible=Math.abs(ix)>1e-8;m.position.copy(seg.p.getPointAt(mod(i/seg.points.length+s.tempo*.45*Math.sign(ix)*Math.min(3,Math.abs(ix)),1)));}}for(const {m,id,col}of meshes){const mat=m.material;mat.color.setHex(id==='hemacias'?(m.userData.blood<.65?blue:red):col);mat.emissive.setHex(c.destaque===id?0x8c6b35:0);mat.emissiveIntensity=c.destaque===id?.65:0;mat.opacity=(c.corte?(m.userData.alpha||1):1)*(1-.8*c.transparencia);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}return s;}
const pois=['centro',...parts],portas=Object.keys(ports);function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro')return g.localToWorld(V([0,2.35,0]));const b=new T.Box3().setFromObject(ps[id]);return b.isEmpty()?ps[id].getWorldPosition(V([0,0,0])):b.getCenter(V([0,0,0]));}function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);return ps[ports[id].id].localToWorld(V(ports[id].p));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const {m}of meshes){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02132RespiratorioV1&&K.MPM02132RespiratorioV1!==api)throw Error('colisao');K.MPM02132RespiratorioV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02132RespiratorioV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02132RespiratorioV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02132RespiratorioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02132RespiratorioV1",true);

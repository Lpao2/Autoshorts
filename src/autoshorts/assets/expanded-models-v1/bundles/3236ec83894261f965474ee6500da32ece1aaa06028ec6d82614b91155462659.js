;(function(){if(Object.hasOwn(K,"MPM02116InstrumentosV1")||Object.hasOwn(window,"MPM02116InstrumentosV1"))throw Error("Expanded namespace occupied: "+"MPM02116InstrumentosV1");})();
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02116InstrumentosV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const tipos=Object.freeze(['violao','tambor','piano','caixa_musica']);
const partes=Object.freeze(Object.fromEntries(Object.entries({violao:['corpo','braco','tarraxas','ponte','cordas','palheta'],tambor:['corpo','aro','membrana','tensores','baqueta'],piano:['carcaca','teclas','alavanca','martelo','cordas','abafador'],caixa_musica:['carcaca','manivela','engrenagens','cilindro','pinos','pente']}).map(([k,v])=>[k,Object.freeze(v)])));
const falhas=Object.freeze(['nenhuma','corda_rompida','membrana_frouxa','abafador_travado','pino_ausente']);
const defaults=Object.freeze({comprimentoM:.65,tensaoN:70,densidadeLinear:.0005,raioM:.16,tensaoMembrana:900,densidadeSuperficial:.25,amortecimento:1.4,amplitude:.025,forca:1,modo:1,nota:0,acionamento:true,rpm:15,velocidade:1,direcao:1,duracao:120,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'nenhuma'});
const eventos=Object.freeze([0,2,4,1,5,3,6,7].map((nota,i)=>Object.freeze({nota,fase:i/8})));
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object')throw TypeError('tipo/controles');const o={...defaults};for(const [k,a,b] of [['comprimentoM',.1,2],['tensaoN',1,250],['densidadeLinear',.0001,.02],['raioM',.05,.6],['tensaoMembrana',10,3000],['densidadeSuperficial',.05,2],['amortecimento',0,15],['amplitude',0,.06],['forca',0,1],['rpm',0,60],['velocidade',0,8],['duracao',0,3600],['transparencia',0,1],['explodido',0,1]])if(Number.isFinite(c[k]))o[k]=clamp(c[k],a,b);for(const [k,a,b] of [['modo',1,5],['nota',0,7]])if(Number.isFinite(c[k]))o[k]=clamp(Math.round(c[k]),a,b);o.direcao=c.direcao===-1?-1:1;for(const k of ['acionamento','corte'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])if(partes[tipo].includes(c[k]))o[k]=c[k];if(falhas.includes(c.falha))o.falha=c.falha;return o;}
function freqCorda(L,T,mu,n=1){return n/(2*L)*Math.sqrt(T/mu);}
function freqMembrana(R,S,mu){return 2.4048255577/(TAU*R)*Math.sqrt(S/mu);}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),time=clamp(t*o.velocidade,0,o.duracao),tempo=o.direcao===-1?o.duracao-time:time;
const corda=tipo==='violao'||tipo==='piano',rompida=corda&&o.falha==='corda_rompida',f0=corda?freqCorda(o.comprimentoM,o.tensaoN,o.densidadeLinear):tipo==='tambor'?freqMembrana(o.raioM,o.tensaoMembrana*(o.falha==='membrana_frouxa'?.2:1),o.densidadeSuperficial):261.625565*2**([0,2,4,5,7,9,11,12][o.nota]/12);
const frequenciaHz=rompida?0:f0*(corda?o.modo:1),strike=tipo==='piano'?.22:.15,age=tempo-strike,ativo=o.acionamento&&o.forca>0,damper=tipo==='piano'&&(o.falha==='abafador_travado'||tempo>=1.1),envelope=ativo&&!rompida&&age>=0?o.amplitude*o.forca*Math.exp(-o.amortecimento*age-(tipo==='piano'?(o.falha==='abafador_travado'?9*age:9*Math.max(0,tempo-1.1)):0)):0;
const phase=TAU*frequenciaHz*Math.max(0,age)*.015, vibracao=envelope*Math.sin(phase);const turns=ativo?tempo*o.rpm/60:0;const dentes=eventos.map(e=>{const v=turns-e.fase,ultima=v>=0?Math.floor(v)+e.fase:null,dt=ultima===null||o.rpm===0?Infinity:(turns-ultima)*60/o.rpm,f=261.625565*2**([0,2,4,5,7,9,11,12][e.nota]/12),amp=ativo&&o.rpm>0&&!(o.falha==='pino_ausente'&&e.nota===2)&&dt>=0&&Number.isFinite(dt)?o.amplitude*o.forca*Math.exp(-o.amortecimento*dt):0;return {nota:e.nota,frequenciaHz:f,idadeS:Number.isFinite(dt)?dt:null,amplitude:amp,vibracao:amp?amp*Math.sin(TAU*f*dt*.015):0};});
const tecla=tipo==='piano'&&ativo?clamp(tempo/.12,0,1)*clamp((1.1-tempo)/.18,0,1):0;const golpe=ativo?Math.max(0,1-Math.abs(tempo-strike)/.16):0;
return {tipo,tempo,controles:o,frequenciaHz,frequenciaFundamentalHz:rompida?0:f0,amplitude:tipo==='caixa_musica'?Math.max(...dentes.map(d=>d.amplitude)):envelope,vibracao,tecla,golpe,abafador:damper?1:0,anguloCilindro:TAU*turns,dentes,estado:!ativo?'repouso':rompida?'corda_rompida':tipo==='caixa_musica'?(o.rpm===0?'parada':'girando'):tempo<strike?'acionando':envelope>1e-5?'vibrando':'repouso'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02116InstrumentosV1&&K.MPM02116InstrumentosV1!==api)throw Error('namespace ocupado');K.MPM02116InstrumentosV1=api;return api;}
function criar({THREE:T,scene,tipo='violao',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x719c88}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mats=[],geos=new Set(),pois={},ports={},covers=[],loc={},moving={};let dead=false;g.name=nome||'M02.116_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const C={green:cor,cream:0xf0e2c3,steel:0xb5c7c3,dark:0x364c45,copper:0xbf8553,black:0x34413c,red:0xc17b61,wood:0xb58d64};const V=(...a)=>new T.Vector3(...a);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.58,metalness:.18,side:T.DoubleSide});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,col});geos.add(geo);return m;}function box(p,x,y,z,w,h,d,col){const m=mesh(p,new T.BoxGeometry(w,h,d),col);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,col,axis='x',n=24){const m=mesh(p,new T.CylinderGeometry(r,r,h,n),col);m.position.set(x,y,z);if(axis==='x')m.rotation.z=-Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;return m;}function ring(p,x,y,z,r,t,col,axis='x',arc=TAU){const m=mesh(p,new T.TorusGeometry(r,t,8,48,arc),col);m.position.set(x,y,z);if(axis==='x')m.rotation.y=Math.PI/2;return m;}function part(id,p=[0,0,0]){loc[id]=p;const q=sub(groups[id],'movel');q.position.set(...p);moving[id]=q;return q;}

const wood=0xb78858,cream=0xf2e0b9,metal=C.steel, dark=C.dark;const lines=[], membranes=[];let hammer,key,damper,pick,stick,cylinder,pins,crank,gears=[],tines=[];
function rod(p,a,b,r,col){const v=V(...a),w=V(...b),d=w.clone().sub(v),m=mesh(p,new T.CylinderGeometry(r,r,d.length(),10),col);m.position.copy(v.add(w).multiplyScalar(.5));m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
function string(p,a,b,index){const group=sub(p,'corda_'+index),segments=[];for(let i=0;i<32;i++)segments.push(cyl(group,0,0,0,.009,1,metal,'y',8));lines.push({group,a,b,segments,index});return group;}
function segPose(m,a,b){const d=b.clone().sub(a);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.y=Math.max(.00001,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.lengthSq()>0?d.normalize():V(0,1,0));}
function toothed(p,x,y,z,r,n){const q=sub(p,'engrenagem');q.position.set(x,y,z);cyl(q,0,0,0,r,.12,metal,'z');for(let i=0;i<n;i++){const a=TAU*i/n;const m=box(q,r*Math.cos(a),r*Math.sin(a),0,.075,.075,.14,C.copper);m.rotation.z=a;}return q;}
if(tipo==='violao'){
 const body=part('corpo',[0,1.05,0]);for(let i=0;i<17;i++){const y=-.85+i*.1,w=.98-.28*Math.exp(-((y-.13)**2)/.07)-.38*(Math.abs(y)/.9)**4;box(body,0,y,-.15,w*2,.105,.06,wood);for(const sign of [-1,1])box(body,sign*(w-.035),y,0,.07,.105,.30,wood);covers.push(box(body,0,y,.17,w*2,.10,.065,cream));}cyl(body,0,.28,.215,.24,.025,dark,'z');ring(body,0,.28,.235,.27,.027,C.copper,'z');
 const neck=part('braco',[0,1.9,.12]);box(neck,0,.83,0,.28,1.7,.2,wood);box(neck,0,.83,.13,.27,1.7,.08,dark);for(let i=0;i<15;i++)box(neck,0,1.55-1.5*(1-2**(-i/12))/(1-2**(-14/12)),.186,.28,.018,.023,metal);box(neck,0,1.82,0,.38,.45,.18,wood);
 const tun=part('tarraxas',[0,3.72,.12]);for(let i=0;i<6;i++){const x=i<3?-.24:.24,y=(i%3-1)*.13;cyl(tun,x,y,0,.05,.14,metal,'x');box(tun,x*1.28,y,0,.085,.10,.09,cream);}
 const bridge=part('ponte',[0,.62,.22]);box(bridge,0,0,0,.52,.14,.10,dark);box(bridge,0,.02,.055,.42,.028,.025,cream);const strings=part('cordas');for(let i=0;i<6;i++){const x=(i-2.5)*.041;string(strings,[x,.65,.30],[x,3.50,.33],i);}pick=part('palheta',[.3,1.36,.40]);box(pick,0,0,0,.15,.20,.055,C.green).rotation.z=.4;
}else if(tipo==='tambor'){
 const body=part('corpo',[0,.65,0]);for(let i=0;i<24;i++){const a=i*TAU/24,m=box(body,.82*Math.cos(a),0,.82*Math.sin(a),.22,.90,.13,C.green);m.rotation.y=Math.PI/2-a;if(Math.sin(a)>.45)covers.push(m);}const aro=part('aro',[0,.65,0]);for(const y of [-.46,.48]){const m=ring(aro,0,y,0,.82,.065,metal,'z');m.rotation.x=Math.PI/2;}
 const ten=part('tensores',[0,.65,0]);for(let i=0;i<10;i++){const a=i*TAU/10;cyl(ten,.89*Math.cos(a),0,.89*Math.sin(a),.035,.95,metal,'y');}
 const mem=part('membrana',[0,1.13,0]);const geo=new T.BufferGeometry(),verts=[],idx=[],rad=12,ang=48;for(let j=0;j<=rad;j++)for(let i=0;i<=ang;i++){const a=i*TAU/ang,r=j/rad;verts.push(.79*r*Math.cos(a),0,.79*r*Math.sin(a));if(j<rad&&i<ang){const n=j*(ang+1)+i;idx.push(n,n+ang+1,n+1,n+1,n+ang+1,n+ang+2);}}geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();mesh(mem,geo,cream);membranes.push({geo,verts});stick=part('baqueta',[0,1.55,0]);rod(stick,[-.15,0,0],[.90,.60,.15],.065,wood);cyl(stick,-.14,0,0,.10,.12,cream,'x');
}else if(tipo==='piano'){
 const body=part('carcaca');box(body,0,.20,0,2.7,.35,.90,wood);box(body,0,1.25,-.37,2.7,2.0,.14,wood);for(const x of [-1.31,1.31])box(body,x,1.22,0,.13,2.0,.9,wood);box(body,0,2.30,0,2.7,.14,.90,wood);covers.push(box(body,0,1.28,.43,2.57,1.92,.09,wood));
 const keys=part('teclas',[0,.68,.55]);for(let i=0;i<8;i++){const q=sub(keys,'tecla_'+i);q.position.x=(i-3.5)*.30;box(q,0,0,.15,.28,.12,.62,cream);if(i===0)key=q;if(![2,6,7].includes(i))box(keys,(i-3.0)*.30,.085,-.045,.14,.12,.34,dark);}
 const lev=part('alavanca',[-1.05,.67,.12]);rod(lev,[0,0,.15],[0,.62,-.1],.045,C.copper);cyl(lev,0,.2,0,.075,.12,metal,'x');hammer=part('martelo',[-1.05,1.10,.12]);rod(hammer,[0,0,0],[0,.52,0],.035,wood);box(hammer,0,.52,-.04,.19,.17,.24,cream);
 const st=part('cordas');for(let i=0;i<8;i++){const x=(i-3.5)*.30;string(st,[x,.96,-.20],[x,2.20,-.20],i);}damper=part('abafador',[-1.05,1.80,-.06]);box(damper,0,0,0,.18,.16,.16,dark);rod(damper,[0,0,.08],[0,0,.36],.025,metal);
}else{
 const body=part('carcaca');box(body,0,.22,0,2.8,.25,1.65,wood);box(body,0,.65,-.78,2.8,.7,.12,wood);for(const x of [-1.35,1.35])box(body,x,.65,0,.12,.7,1.65,wood);covers.push(box(body,0,.65,.78,2.7,.7,.12,wood));covers.push(box(body,0,1.05,0,2.8,.12,1.65,wood));
 cylinder=part('cilindro',[0,.78,-.22]);cyl(cylinder,0,0,0,.34,1.75,C.copper,'x');for(const x of [-.95,.95])cyl(cylinder,x,0,0,.11,.25,metal,'x');pins=part('pinos',[0,.78,-.22]);eventos.forEach(e=>{const a=e.fase*TAU,m=box(pins,(e.nota-3.5)*.205,.36*Math.sin(a),.36*Math.cos(a),.07,.09,.09,metal);m.visible=true;m.name='pino_'+e.nota;});
 const comb=part('pente',[0,.78,.21]);box(comb,0,-.04,.38,1.78,.13,.20,metal);for(let i=0;i<8;i++){const q=sub(comb,'lamina_'+i);q.position.set((i-3.5)*.205,0,.35);box(q,0,0,-.18,.125,.045,.39-i*.018,metal);tines.push(q);}
 const tr=part('engrenagens',[1.03,.78,-.22]);const plane=sub(tr,'plano');plane.rotation.y=Math.PI/2;gears=[toothed(plane,0,0,0,.24,20),toothed(plane,0,-.36,0,.13,12)];crank=part('manivela',[1.50,.78,-.22]);rod(crank,[0,0,0],[.32,0,0],.055,metal);rod(crank,[.32,0,0],[.32,.30,0],.055,metal);cyl(crank,.42,.3,0,.075,.22,wood,'x');
}
function pt(map,id,p,a){const q=new T.Object3D();q.position.set(...a);q.name=id;p.add(q);map[id]=q;}pt(pois,'centro',g,[0,tipo==='violao'?1.9:tipo==='piano'?1.25:.8,0]);for(const id of ids)pt(pois,id,moving[id],id==='cordas'?[0,tipo==='violao'?1.9:1.55,.25]:[0,0,0]);pt(ports,'entrada',g,[0,0,0]);pt(ports,'saida',g,[0,tipo==='violao'?1.4:1.2,.5]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){const p=groups[id],m=moving[id];p.visible=o.isolamento===null||o.isolamento===id;p.position.set((i%3-1)*.15*i*o.explodido,.15*i*o.explodido,.20*i*o.explodido);m.position.set(...loc[id]);m.rotation.set(0,0,0);}for(const l of lines){l.group.visible=!(o.falha==='corda_rompida'&&l.index===0);const pos=u=>{const v=V(...l.a).lerp(V(...l.b),u);if(l.index===0)v.z+=s.vibracao*Math.sin(Math.PI*o.modo*u)*4;return v;};l.segments.forEach((m,i)=>segPose(m,pos(i/32),pos((i+1)/32)));}for(const {geo,verts} of membranes){const a=geo.attributes.position;for(let i=0;i<a.count;i++){const r=Math.hypot(verts[3*i],verts[3*i+2])/.79;a.setY(i,4*s.vibracao*Math.max(0,1-r*r));}a.needsUpdate=true;geo.computeVertexNormals();}if(pick)pick.position.x-=s.golpe*.31;if(stick){stick.rotation.z=-s.golpe*.45;stick.position.y-=s.golpe*.37;}if(key)key.rotation.x=-s.tecla*.16;if(hammer)hammer.rotation.x=-s.golpe*.55;if(damper)damper.position.z+=.16*(1-s.abafador);if(cylinder){cylinder.rotation.x=s.anguloCilindro;pins.rotation.x=s.anguloCilindro;for(const m of pins.children)m.visible=!(m.name==='pino_2'&&o.falha==='pino_ausente');crank.rotation.x=s.anguloCilindro*2;gears[0].rotation.z=s.anguloCilindro;gears[1].rotation.z=-s.anguloCilindro*20/12;for(const d of s.dentes)tines[d.nota].rotation.x=d.vibracao*8;}for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0;for(const {mat,id,col} of mats){mat.opacity=['corpo','carcaca'].includes(id)?1-.82*o.transparencia:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.color.setHex(col);mat.emissive.setHex(o.destaque===id?0x684323:0);}g.updateMatrixWorld(true);return s;}
function world(map,id){if(dead)throw Error('descartado');if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,freqCorda,freqMembrana,eventos,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02116InstrumentosV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02116InstrumentosV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02116InstrumentosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02116InstrumentosV1",true);

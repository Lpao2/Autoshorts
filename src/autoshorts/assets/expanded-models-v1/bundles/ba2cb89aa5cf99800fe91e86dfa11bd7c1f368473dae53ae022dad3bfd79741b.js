;(function(){if(Object.hasOwn(K,"MPM02119MicroscopiosV1")||Object.hasOwn(window,"MPM02119MicroscopiosV1"))throw Error("Expanded namespace occupied: "+"MPM02119MicroscopiosV1");})();
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02119MicroscopiosV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tipos=Object.freeze(['composto','bancada_optica']);
const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,Object.freeze(['base','suporte','iluminador','condensador','platina','amostra','revolver','objetiva','tubo','ocular','foco','raios','imagem'].filter(p=>t==='composto'||p!=='revolver'))])));
const falhas=Object.freeze(['nenhuma','lampada_apagada','objetiva_obstruida','foco_travado','condensador_desalinhado']);
const objetivas=Object.freeze([Object.freeze({x:4,na:.10,n:1}),Object.freeze({x:10,na:.25,n:1}),Object.freeze({x:40,na:.65,n:1}),Object.freeze({x:100,na:1.25,n:1.515})]);
const defaults=Object.freeze({objetiva:10,ocular:10,lambdaNm:550,campoOcularMm:18,oleo:true,aberturaCondensador:.9,luz:1,macroMm:0,microUm:0,amostraX:0,amostraZ:0,raios:true,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'nenhuma',velocidade:1,direcao:1,duracao:120});
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object')throw TypeError('tipo/controles');const o={...defaults};for(const [k,a,b]of [['ocular',5,25],['lambdaNm',380,750],['campoOcularMm',12,25],['aberturaCondensador',0,1],['luz',0,1],['macroMm',-.5,.5],['microUm',-100,100],['amostraX',-.5,.5],['amostraZ',-.5,.5],['velocidade',0,8],['duracao',0,3600],['transparencia',0,1],['explodido',0,1]])if(Number.isFinite(c[k]))o[k]=clamp(c[k],a,b);if(objetivas.some(x=>x.x===c.objetiva))o.objetiva=c.objetiva;for(const k of ['oleo','raios','corte'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])if(partes[tipo].includes(c[k]))o[k]=c[k];if(falhas.includes(c.falha))o.falha=c.falha;o.direcao=c.direcao===-1?-1:1;return o;}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),p=clamp(t*o.velocidade,0,o.duracao),tempo=o.direcao===-1?o.duracao-p:p,a=objetivas.find(a=>a.x===o.objetiva),semOleo=a.x===100&&!o.oleo,na=semOleo?.9:a.na,n=semOleo?1:a.n,lambda=o.lambdaNm/1000,def=o.falha==='foco_travado'?150:o.macroMm*1000+o.microUm,cond=o.aberturaCondensador*(o.falha==='condensador_desalinhado'?.25:1),transmite=o.falha!=='lampada_apagada'&&o.falha!=='objetiva_obstruida'&&o.luz>0&&cond>0,dif=.61*lambda/na,blur=2*Math.abs(def)*Math.tan(Math.asin(na/n)),luz=transmite?o.luz*cond*cond:0;return {tipo,tempo,controles:o,ampliacao:a.x*o.ocular,aberturaNumerica:na,indiceMeio:n,resolucaoRayleighUm:dif,desfocoUm:def,desfoqueGeometricoUm:blur,diametroCampoMm:o.campoOcularMm/a.x,luzRelativa:luz,transmite,semOleo,estado:!transmite?'sem_luz':o.falha!=='nenhuma'?o.falha:semOleo?'imersao_ausente':blur>dif?'desfocado':'em_foco',anguloConeRad:Math.asin(na/n),focalObjetivaMm:160/a.x};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02119MicroscopiosV1&&K.MPM02119MicroscopiosV1!==api)throw Error('namespace ocupado');K.MPM02119MicroscopiosV1=api;return api;}
function criar({THREE:T,scene,tipo='composto',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x83a998}={}){if(!T?.Group||!tipos.includes(tipo)||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(escala)||escala<=0||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mov={},mats=[],geos=new Set(),pois={},ports={},covers=[];let dead=false;g.name=nome||'M02.119_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;
const C={green:cor,cream:0xe5ddc7,steel:0xa5bcb6,dark:0x354e44,brass:0xbc9861,glass:0x86c4d8,ray:0xf2c270,cell:0xc1848d};const V=(...a)=>new T.Vector3(...a);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids){groups[id]=sub(g,id);mov[id]=sub(groups[id],'movel');}
function mesh(p,geo,col,alpha=1){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.6,metalness:.12,side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,col,alpha});geos.add(geo);return m;}
function box(p,x,y,z,w,h,d,col,alpha=1){const m=mesh(p,new T.BoxGeometry(w,h,d),col,alpha);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,col,alpha=1,r2=r){const m=mesh(p,new T.CylinderGeometry(r,r2,h,32),col,alpha);m.position.set(x,y,z);return m;}function ring(p,x,y,z,r,w,col){const m=mesh(p,new T.TorusGeometry(r,w,8,40),col);m.rotation.x=Math.PI/2;m.position.set(x,y,z);return m;}function lens(p,y,r){const m=mesh(p,new T.SphereGeometry(1,32,16),C.glass,.65);m.scale.set(r,.055,r);m.position.y=y;return m;}
function seg(m,a,b){const d=b.clone().sub(a);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.y=Math.max(1e-6,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.lengthSq()>0?d.normalize():V(0,1,0));}function rod(p,a,b,r,col){const m=cyl(p,0,0,0,r,1,col);seg(m,V(...a),V(...b));return m;}function pt(map,id,p,a){const q=new T.Object3D();q.position.set(...a);p.add(q);map[id]=q;return q;}
const full=tipo==='composto';box(mov.base,0,.16,0,2.3,.32,2.05,C.green);for(const x of [-.85,.85])for(const z of [-.72,.72])box(mov.base,x,.035,z,.32,.07,.32,C.dark);
if(full){box(mov.suporte,-.73,1.9,-.32,.38,3.18,.72,C.green);box(mov.suporte,-.28,3.42,-.32,1.04,.34,.72,C.green);}else{for(const x of [-.83,.83])rod(mov.suporte,[x,.32,-.35],[x,3.55,-.35],.075,C.steel);for(const y of [1.25,2.1,3.3])box(mov.suporte,0,y,-.4,1.8,.10,.15,C.dark);}
const lamp=cyl(mov.iluminador,0,.47,0,.35,.29,C.dark),bulb=mesh(mov.iluminador,new T.SphereGeometry(.21,24,16),0xffdda0);bulb.scale.y=.4;bulb.position.y=.64;ring(mov.iluminador,0,.61,0,.31,.035,C.brass);
cyl(mov.condensador,0,.91,0,.29,.36,C.dark);lens(mov.condensador,1.1,.25);const iris=[];for(let i=0;i<6;i++){const q=sub(mov.condensador,'lamina_'+i);q.rotation.y=i*TAU/6;const b=box(q,.16,1.14,0,.22,.025,.15,C.brass);iris.push(b);}
// A platina tem um orifício real, formado por quatro barras.
for(const x of [-.55,.55])box(mov.platina,x,1.32,0,.70,.14,1.60,C.dark);for(const z of [-.60,.60])box(mov.platina,0,1.32,z,.40,.14,.40,C.dark);for(const x of [-.55,.55])box(mov.platina,x,1.43,.05,.10,.06,.66,C.steel);
box(mov.amostra,0,1.43,0,.82,.035,.35,C.glass,.45);const sample=[];for(let i=0;i<9;i++){const a=i*2.4,r=.12*Math.sqrt(i/9),m=mesh(mov.amostra,new T.SphereGeometry(.026,12,8),C.cell);m.scale.y=.25;m.position.set(r*Math.cos(a),1.46,r*Math.sin(a));sample.push(m);}
// O revólver e a objetiva ativa são peças independentes. Os demais canhões são visuais.
let turret,spares=[];if(full){turret=sub(mov.revolver,'disco');turret.position.set(-.34,2.42,0);cyl(turret,0,0,0,.55,.16,C.brass);for(let i=1;i<4;i++){const a=i*TAU/4,q=sub(mov.revolver,'reserva_'+i);q.position.set(-.34+.34*Math.cos(a),2.15,.34*Math.sin(a));cyl(q,0,0,0,.105,.37,C.steel);ring(q,0,-.12,0,.105,.019,[0xcd7960,0xe9be69,0x82a6d0][i-1]);spares.push(q);}}
const active=mov.objetiva,body=cyl(active,0,2.18,0,.18,.45,C.steel),band=ring(active,0,2.00,0,.18,.028,0xe2b95a),front=lens(active,1.94,.12);const cap=cyl(active,0,1.90,0,.13,.04,C.dark);
for(let i=0;i<24;i++){const a=i*TAU/24,m=box(mov.tubo,.32*Math.cos(a),2.98,.32*Math.sin(a),.105,1.08,.075,C.green);m.rotation.y=-a;if(Math.sin(a)>.05)covers.push(m);}ring(mov.tubo,0,2.45,0,.32,.045,C.brass);ring(mov.tubo,0,3.51,0,.32,.045,C.dark);
const ey=mov.ocular;cyl(ey,0,3.63,0,.22,.24,C.dark);lens(ey,3.77,.18);ring(ey,0,3.82,0,.18,.037,C.steel);
const knobs=[];for(const [x,r]of [[-.76,.25],[.76,.17]]){const m=cyl(mov.foco,x,1.52,-.27,r,.22,C.brass);m.rotation.z=Math.PI/2;const q=box(mov.foco,x+(x<0?-.12:.12),1.52,-.27,.035,.13,.04,C.dark);knobs.push(q);}
const rays=[],pulses=[];for(let i=0;i<7;i++){rays.push(Array.from({length:5},()=>cyl(mov.raios,0,0,0,.009,1,C.ray)));pulses.push(mesh(mov.raios,new T.SphereGeometry(.028,12,8),0xffdea1));}
const view=sub(mov.imagem,'campo');view.position.set(1.34,2.95,0);const disk=cyl(view,0,0,0,.45,.065,C.dark);disk.rotation.x=Math.PI/2;const rim=ring(view,0,0,0,.45,.04,C.brass);rim.rotation.x=0;const image=[];for(let i=0;i<9;i++){const m=mesh(view,new T.SphereGeometry(.04,16,10),C.cell);m.scale.z=.15;m.position.z=.045;image.push(m);}for(const id of ids)pt(pois,id,mov[id],[0,({base:.16,suporte:2,iluminador:.55,condensador:1,platina:1.32,amostra:1.43,revolver:2.42,objetiva:2.15,tubo:3,ocular:3.75,foco:1.52,raios:2.45,imagem:2.95})[id],0]);pois.imagem.position.x=1.34;pt(pois,'centro',g,[.25,2,0]);pt(ports,'entrada_luz',mov.iluminador,[0,.65,0]);pt(ports,'amostra',mov.amostra,[0,1.46,0]);pt(ports,'saida_ocular',ey,[0,3.84,0]);pt(ports,'imagem_intermediaria',mov.tubo,[0,3.12,0]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles,ei=objetivas.findIndex(a=>a.x===o.objetiva),shift=clamp(-s.desfocoUm*.00035,-.21,.21);for(const [i,id]of ids.entries()){groups[id].visible=!o.isolamento||o.isolamento===id;groups[id].position.set((i%4-1.5)*.40*o.explodido,(i-4)*.17*o.explodido,.09*i*o.explodido);mov[id].position.set(0,0,0);}mov.platina.position.y=shift;mov.amostra.position.set(o.amostraX,shift,o.amostraZ);mov.condensador.position.x=o.falha==='condensador_desalinhado'?.16:0;if(turret){turret.rotation.y=ei*TAU/4;const rest=objetivas.filter(a=>a.x!==o.objetiva);for(const [i,q]of spares.entries()){const a=(i+1)*TAU/4;q.position.set(-.34+.34*Math.cos(a),2.15,.34*Math.sin(a));q.scale.y=1+.13*objetivas.indexOf(rest[i]);}}body.scale.y=1+.13*ei;body.position.y=2.18-.025*ei;band.position.y=2-.05*ei;front.position.y=1.94-.05*ei;cap.position.y=front.position.y-.04;cap.visible=o.falha==='objetiva_obstruida';for(const b of iris)b.position.x=.06+.20*o.aberturaCondensador;for(const [i,q]of knobs.entries())q.rotation.x=(i?o.microUm/100:o.macroMm)*TAU;for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0;
const sy=1.46+shift,oy=front.position.y,inter=3.12,eyY=3.77,spread=.12+.12*s.aberturaNumerica,offset=o.falha==='condensador_desalinhado'?.16:0;for(const [i,bs]of rays.entries()){const h=(i-3)/3,src=V(.13*h,.65,0),cond=V(.23*h*o.aberturaCondensador+offset,1.10,0),sample=V(o.amostraX,sy,o.amostraZ),obj=V(spread*h,oy,0),im=V(-o.amostraX*.55+(s.desfocoUm/600)*h*.16,inter,-o.amostraZ*.55),out=V(.11*h,eyY,0);const points=[src,cond,sample,obj,im,out];const visible=o.raios&&s.transmite&&o.explodido<.001;for(let j=0;j<5;j++){seg(bs[j],points[j],points[j+1]);bs[j].visible=visible;}const u=((s.tempo*1.6+i*.37)%5+5)%5,j=Math.floor(u);pulses[i].position.copy(points[j]).lerp(points[j+1],u-j);pulses[i].visible=visible;}
for(const [i,m]of image.entries()){const a=i*2.4,rad=.12*Math.sqrt(i/9),zoom=Math.min(3,o.objetiva/10),x=-(rad*Math.cos(a)-o.amostraX)*zoom,y=-(rad*Math.sin(a)-o.amostraZ)*zoom;m.position.set(x,y,.045);const r=1+Math.min(2,s.desfoqueGeometricoUm/40);m.scale.set(r,r,.15);m.visible=s.transmite&&Math.hypot(x,y)+.04*r<.42;}for(const {mat,id,col,alpha}of mats){mat.color.setHex(col);mat.opacity=id==='tubo'?1-.85*o.transparencia:alpha;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===id?0x624b2c:0);}bulb.material.emissive.setHex(o.falha==='lampada_apagada'||o.luz===0?0:0xc49a4e);bulb.material.emissiveIntensity=o.luz;band.material.color.setHex([0xc98061,0xe2b95a,0x7e9fc5,0xe4e2cc][ei]);g.updateMatrixWorld(true);return s;}
function world(map,id){if(dead)throw Error('descartado');if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat}of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,objetivas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02119MicroscopiosV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02119MicroscopiosV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02119MicroscopiosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02119MicroscopiosV1",true);

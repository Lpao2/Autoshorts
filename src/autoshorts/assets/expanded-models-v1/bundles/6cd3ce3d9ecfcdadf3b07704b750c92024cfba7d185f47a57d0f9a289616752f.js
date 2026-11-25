;(function(){if(Object.hasOwn(K,"MPM02107FerrosV1")||Object.hasOwn(window,"MPM02107FerrosV1"))throw Error("Expanded namespace occupied: "+"MPM02107FerrosV1");})();
/* M02.107 — ferro de passar, representação térmica didática. */
(function(h,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else{if(h.MPM02107FerrosV1&&h.MPM02107FerrosV1!==a)throw Error('namespace ocupado');h.MPM02107FerrosV1=a;}})(globalThis,function(){'use strict';
const tipos=Object.freeze(['seco','vapor']),falhas=Object.freeze(['nenhuma','resistencia_aberta','termostato_aberto','termostato_fechado','dutos_obstruidos']);const base=['carcaca','base','resistencia','termostato','seletor','indicador','tecido'];const partes=Object.freeze({seco:Object.freeze(base),vapor:Object.freeze([...base,'reservatorio','valvula','camara','vapor'])});
const defaults=Object.freeze({potenciaW:1400,alvoC:180,ambienteC:25,inicialC:25,capacidadeJK:650,perdaWK:3,contatoTecido:0,aguaMl:180,vaporGmin:20,ligado:true,falha:'nenhuma',velocidade:1,direcao:1,duracao:180,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,fluxoVisual:true});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=2*Math.PI,mod=(x,m)=>((x%m)+m)%m;
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object'||Array.isArray(c))throw TypeError('tipo/controles');for(const k of Object.keys(c))if(!Object.hasOwn(defaults,k))throw RangeError(k);const o={...defaults,...c};for(const [k,a,b] of [['potenciaW',300,2600],['alvoC',90,220],['ambienteC',5,40],['inicialC',5,240],['capacidadeJK',300,1500],['perdaWK',1,12],['contatoTecido',0,1],['aguaMl',0,350],['vaporGmin',0,45],['velocidade',0,120],['duracao',1,3600],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[k]))throw TypeError(k);o[k]=clamp(o[k],a,b);}if(!falhas.includes(o.falha)||![1,-1].includes(o.direcao))throw RangeError('enum');for(const k of ['ligado','corte','fluxoVisual'])if(typeof o[k]!=='boolean')throw TypeError(k);for(const k of ['destaque','isolamento'])if(o[k]!==null&&!partes[tipo].includes(o[k]))throw RangeError(k);return o;}
// Explicit energy balance at fixed 0.25 s, with partial last step. No state retained between calls.
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t)||t<0)throw RangeError('tempo');const o=normalizar(tipo,c),tempo=clamp(o.direcao===1?t*o.velocidade:o.duracao-t*o.velocidade,0,o.duracao);let temp=o.inicialC,agua=tipo==='vapor'?o.aguaMl:0,comando=temp<o.alvoC,cut=temp>=250,eletrica=0,ambiente=0,tecido=0,evaporacao=0,massa=0;const H=2257+4.18*(100-o.ambienteC),dt0=.25;function avaliar(){if(temp>=250)cut=true;if(temp>=o.alvoC+4)comando=false;else if(temp<=o.alvoC-4)comando=true;const contato=o.falha==='termostato_aberto'?false:o.falha==='termostato_fechado'?true:comando;const p=o.ligado&&contato&&!cut&&o.falha!=='resistencia_aberta'?o.potenciaW:0;const loss=o.perdaWK*(temp-o.ambienteC),cloth=5*o.contatoTecido*Math.max(0,temp-o.ambienteC);return {contato,p,loss,cloth};}for(let elapsed=0;elapsed<tempo-1e-10;){const dt=Math.min(dt0,tempo-elapsed),{p,loss,cloth}=avaliar(),energy=(p-loss-cloth)*dt;const available=Math.max(0,o.capacidadeJK*(temp-120)+energy);const grams=tipo==='vapor'&&temp>=120&&o.falha!=='dutos_obstruidos'?Math.min(agua,o.vaporGmin/60*dt,available/H):0;agua-=grams;massa+=grams;eletrica+=p*dt;ambiente+=loss*dt;tecido+=cloth*dt;evaporacao+=grams*H;temp+=(energy-grams*H)/o.capacidadeJK;elapsed+=dt;}const {contato,p,loss,cloth}=avaliar();const steam=tipo==='vapor'&&temp>=120&&agua>1e-9&&o.falha!=='dutos_obstruidos'?Math.min(o.vaporGmin,agua/dt0*60,Math.max(0,o.capacidadeJK*(temp-120)/dt0+p-loss-cloth)/H*60):0;return {tipo,tempo,controles:o,temperaturaC:temp,aguaMl:agua,vaporTotalG:massa,vaporGmin:steam,potenciaW:p,contato,protecao:cut,energiaJ:eletrica,energiaKWh:eletrica/3600000,calorAmbienteJ:ambiente,calorTecidoJ:tecido,calorVaporJ:evaporacao,deltaInternaJ:o.capacidadeJK*(temp-o.inicialC),estado:cut?'protecao_termica':p>0?'aquecendo':steam>0?'vaporizando':o.ligado?'aquecimento_inativo':'desligado'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02107FerrosV1&&K.MPM02107FerrosV1!==api)throw Error('namespace ocupado');K.MPM02107FerrosV1=api;return api;}
function criar({THREE:T,scene,tipo='vapor',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0xe9e6d5}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group();g.name=nome||'M02.107_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ids=partes[tipo],groups={},points={},ports={},mats=[],geos=new Set(),covers=[],particles=[],V=(...a)=>new T.Vector3(...a);let dead=false;const C={cream:cor,green:0x709b8c,steel:0xb1c4c1,dark:0x425853,copper:0xbf8058,brass:0xd4b376,blue:0x79bad4,steam:0xddebf0};
function sub(p,n){const a=new T.Group();a.name=n;p.add(a);return a;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col,metal=.1,opacity=1){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.62,metalness:metal,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,opacity});geos.add(geo);return m;}
function box(p,x,y,z,w,h,d,c){const m=mesh(p,new T.BoxGeometry(w,h,d),c);m.position.set(x,y,z);return m;}
function cyl(p,x,y,z,r,h,c,r2=r,op=1){const m=mesh(p,new T.CylinderGeometry(r,r2,h,32),c,.15,op);m.position.set(x,y,z);return m;}
function tube(p,pts,r,c,steps=48){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),steps,r,8,false),c);}
function shape(s=1){const sh=new T.Shape();sh.moveTo(-.72*s,1.15*s);sh.lineTo(.72*s,1.15*s);sh.quadraticCurveTo(.9*s,.7*s,.86*s,-.05*s);sh.quadraticCurveTo(.74*s,-.83*s,0,-1.48*s);sh.quadraticCurveTo(-.74*s,-.83*s,-.86*s,-.05*s);sh.quadraticCurveTo(-.9*s,.7*s,-.72*s,1.15*s);return sh;}
function plate(p,y,depth,col,s=1,holes=[]){const sh=shape(s);for(const [x,z] of holes){const hole=new T.Path();hole.absarc(x,-z,.044,0,TAU,true);sh.holes.push(hole);}const m=mesh(p,new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:20}),col,.25);m.rotation.x=-Math.PI/2;m.position.y=y;return m;}
const holes=[];if(tipo==='vapor')for(const z of [-.65,-.3,.05,.4,.75,1.05])for(const x of [-.48,.48])if(z<.9||Math.abs(x)<.5)holes.push([z>1?x*.55:x,z]);
let p=groups.base;const sole=plate(p,.4,.13,C.steel,1,holes);plate(p,.53,.08,C.dark,.97,holes);p=groups.carcaca;covers.push(plate(p,.63,.45,C.cream,.98));const handle=tube(p,[[0,1.0,-1.04],[0,1.57,-.8],[0,1.68,-.25],[0,1.58,.37],[0,1.08,.83]],.16,C.green);tube(p,[[0,.91,-1.1],[0,1.02,-1.42],[0,1.05,-1.8],[.22,.88,-2.0]],.045,C.dark);box(p,0,.88,-1.13,.42,.46,.12,C.green);
p=groups.resistencia;const heater=tube(p,[[-.39,.67,-.88],[-.56,.67,-.30],[-.50,.67,.42],[0,.67,1.06],[.50,.67,.42],[.56,.67,-.30],[.39,.67,-.88]],.065,C.copper,72);for(const x of [-.39,.39])cyl(p,x,.78,-.88,.065,.17,C.brass);
p=groups.termostato;box(p,0,.73,-.42,.56,.09,.34,C.dark);box(p,-.21,.86,-.42,.10,.18,.20,C.brass);box(p,.22,.91,-.42,.10,.07,.18,C.brass);const strip=sub(p,'lamina_movel');strip.position.set(-.19,.92,-.42);box(strip,.205,0,0,.41,.028,.16,C.brass);box(strip,.205,-.035,0,.41,.028,.16,C.steel);box(strip,.38,.025,0,.07,.045,.12,C.copper);
p=groups.seletor;cyl(p,0,1.15,.10,.27,.10,C.green);const knob=sub(p,'ponteiro');knob.position.set(0,1.21,.10);box(knob,0,0,.13,.055,.045,.16,C.cream);for(let i=0;i<7;i++){const a=i*TAU/9;box(p,.32*Math.sin(a),1.12,.10+.32*Math.cos(a),.035,.025,.045,C.brass);}p=groups.indicador;const led=cyl(p,.44,1.09,-.55,.065,.04,0x966646);
p=groups.tecido;box(p,0,.28,.05,2.1,.06,3.1,0xa7bdac);for(let i=0;i<12;i++)box(p,-.91+i*.165,.316,.05,.017,.012,3.05,0xcbd6bd);
let water,valve;if(tipo==='vapor'){p=groups.reservatorio;const tank=box(p,0,1.0,.52,1.10,.38,1.08,C.blue);tank.material.opacity=.24;tank.material.transparent=true;tank.material.depthWrite=false;mats.find(x=>x.mat===tank.material).opacity=.24;water=box(p,0,.94,.52,1.02,.28,.97,C.blue);box(p,0,1.23,.77,.28,.08,.20,C.green);p=groups.valvula;valve=cyl(p,0,.88,.53,.085,.19,C.brass);tube(p,[[0,.86,.53],[0,.79,.53],[0,.70,.42]],.04,C.blue);p=groups.camara;box(p,0,.63,.45,.70,.045,.95,C.steel);for(const x of [-.34,.34])box(p,x,.71,.45,.045,.14,.95,C.steel);p=groups.vapor;for(const [x,z] of holes)for(let j=0;j<3;j++)particles.push({x,z,j,m:mesh(p,new T.SphereGeometry(.055,10,8),C.steam,0,.48)});}
const loc={carcaca:[0,1.1,.4],base:[0,.48,.5],resistencia:[0,.67,.5],termostato:[0,.9,-.42],seletor:[0,1.2,.1],indicador:[.44,1.1,-.55],tecido:[0,.3,.5],reservatorio:[0,1,.52],valvula:[0,.88,.53],camara:[0,.65,.45],vapor:[0,.25,.75]};function point(map,id,p,a){const obj=new T.Object3D();obj.name=id;obj.position.set(...a);p.add(obj);map[id]=obj;}point(points,'centro',g,[0,.85,.0]);for(const id of ids)point(points,id,groups[id],loc[id]);if(tipo==='vapor')point(ports,'saida_vapor',groups.base,[0,.4,.6]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){const q=groups[id];q.visible=o.isolamento===null||o.isolamento===id;q.position.set((i%2?1:-1)*.12*i*o.explodido,.24*(i-2)*o.explodido,.12*(i%3-1)*o.explodido);}for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0||o.isolamento==='carcaca';strip.rotation.z=s.contato?0:.22;knob.rotation.y=-(o.alvoC-90)/130*Math.PI*1.4;heater.material.color.setHex(s.potenciaW>0?0xe6a45e:C.copper);sole.material.color.setHex(s.temperaturaC>100?0xc8b39a:C.steel);led.material.color.setHex(s.potenciaW>0?0xe8bc6a:0x966646);groups.tecido.visible=groups.tecido.visible&&(o.contatoTecido>0||o.isolamento==='tecido');if(water){const fr=s.aguaMl/350;water.visible=fr>0;water.scale.y=Math.max(.0001,fr);water.position.y=.80+.14*fr;valve.position.y=s.vaporGmin>0?.92:.88;for(const {x,z,j,m} of particles){const f=mod(j/3+s.tempo*.75,1);m.visible=o.fluxoVisual&&s.vaporGmin>0;m.position.set(x*(1+.5*f),.39-.32*f,z+.12*f);m.scale.setScalar(.5+1.35*f);}}for(const {mat,id,opacity} of mats){mat.opacity=opacity*(['carcaca','reservatorio'].includes(id)?1-.82*o.transparencia:1);mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===id?0x493e24:0);}g.updateMatrixWorld(true);return s;}
function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function world(map,id){if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(points),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(points,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02107FerrosV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02107FerrosV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02107FerrosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02107FerrosV1",true);

;(function(){if(Object.hasOwn(K,"MPM02115FerramentasEletricasV1")||Object.hasOwn(window,"MPM02115FerramentasEletricasV1"))throw Error("Expanded namespace occupied: "+"MPM02115FerramentasEletricasV1");})();
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02115FerramentasEletricasV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const tipos=Object.freeze(['furadeira','parafusadeira','esmerilhadeira','serra_circular']);
const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,Object.freeze(['carcaca','gatilho','alimentacao','estator','rotor','transmissao','eixo','protecao','acessorio','peca',...(t==='parafusadeira'?['embreagem']:[])])])));
const falhas=Object.freeze(['nenhuma','sem_alimentacao','motor_travado','transmissao_rompida','acessorio_travado']);
const defaults=Object.freeze({gatilho:0.8,cargaNm:0.35,eficiencia:.88,limiteEmbreagemNm:3,marcha:1,sentido:1,velocidade:1,direcao:1,duracao:120,falha:'nenhuma',corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null});
const specs=Object.freeze({furadeira:{n0:18000,stall:.85,ratio:[12,6],radius:.005},parafusadeira:{n0:16000,stall:.8,ratio:[32,12],radius:.003},esmerilhadeira:{n0:21000,stall:1.4,ratio:[2,2],radius:.0625},serra_circular:{n0:18000,stall:2.2,ratio:[3,3],radius:.0925}});
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object')throw TypeError('tipo/controles');const o={...defaults};for(const [k,a,b] of [['gatilho',0,1],['cargaNm',0,80],['eficiencia',.1,1],['limiteEmbreagemNm',.1,30],['velocidade',0,8],['duracao',0,3600],['transparencia',0,1],['explodido',0,1]])if(Number.isFinite(c[k]))o[k]=clamp(c[k],a,b);for(const k of ['sentido','direcao'])o[k]=c[k]===-1?-1:1;o.marcha=c.marcha===2?2:1;if(falhas.includes(c.falha))o.falha=c.falha;if(typeof c.corte==='boolean')o.corte=c.corte;for(const k of ['destaque','isolamento'])if(partes[tipo].includes(c[k]))o[k]=c[k];if(tipo==='esmerilhadeira'||tipo==='serra_circular')o.sentido=1;return o;}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),sp=specs[tipo],time=clamp(t*o.velocidade,0,o.duracao),tempo=o.direcao===-1?o.duracao-time:time,ratio=sp.ratio[o.marcha-1],energizado=o.gatilho>0&&o.falha!=='sem_alimentacao',n0=energizado?sp.n0*o.gatilho:0,stall=energizado?sp.stall*o.gatilho:0,cap=stall*ratio*o.eficiencia;
const motorTravado=o.falha==='motor_travado',rompido=o.falha==='transmissao_rompida',acessTravado=o.falha==='acessorio_travado',demanda=acessTravado?Infinity:o.cargaNm,clutch=tipo==='parafusadeira'&&energizado&&!motorTravado&&!rompido&&demanda>o.limiteEmbreagemNm&&o.limiteEmbreagemNm<cap;
const carga=rompido?0:clutch?o.limiteEmbreagemNm:Math.min(cap,demanda);const torqueMotor=energizado?(motorTravado?stall:carga/(ratio*o.eficiencia)):0;const rpmMotor=energizado&&!motorTravado?Math.max(0,n0*(1-torqueMotor/stall)):0;const rpmEntrada=rpmMotor/ratio;const rpmSaida=rompido||clutch||acessTravado?0:rpmEntrada;const torqueSaida=energizado&&!rompido&&!motorTravado?carga:0;
const pMotor=torqueMotor*rpmMotor*TAU/60,pSaida=torqueSaida*rpmSaida*TAU/60,pPerda=Math.max(0,pMotor-pSaida),s=o.sentido;
return {tipo,tempo,controles:o,relacao:ratio,energizado,embreagemPatinando:clutch,rpmMotor,rpmEntrada,rpmSaida,torqueMotorNm:torqueMotor,torqueSaidaNm:torqueSaida,torqueLimiteNm:cap,potenciaMotorW:pMotor,potenciaSaidaW:pSaida,perdaMecanicaW:pPerda,velocidadePontaMs:sp.radius*rpmSaida*TAU/60,anguloMotor:s*rpmMotor*TAU/60*tempo,anguloEntrada:s*rpmEntrada*TAU/60*tempo,anguloSaida:s*rpmSaida*TAU/60*tempo,estado:!energizado?'desligado':rompido?'transmissao_rompida':motorTravado?'motor_travado':clutch?'embreagem_patinando':rpmMotor===0?'bloqueado':'normal'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02115FerramentasEletricasV1&&K.MPM02115FerramentasEletricasV1!==api)throw Error('namespace ocupado');K.MPM02115FerramentasEletricasV1=api;return api;}
function criar({THREE:T,scene,tipo='furadeira',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x719c88}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mats=[],geos=new Set(),pois={},ports={},covers=[],loc={},moving={};let dead=false;g.name=nome||'M02.115_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const C={green:cor,cream:0xf0e2c3,steel:0xb5c7c3,dark:0x364c45,copper:0xbf8553,black:0x34413c,red:0xc17b61,wood:0xb58d64};const V=(...a)=>new T.Vector3(...a);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.58,metalness:.18,side:T.DoubleSide});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,col});geos.add(geo);return m;}function box(p,x,y,z,w,h,d,col){const m=mesh(p,new T.BoxGeometry(w,h,d),col);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,col,axis='x',n=24){const m=mesh(p,new T.CylinderGeometry(r,r,h,n),col);m.position.set(x,y,z);if(axis==='x')m.rotation.z=-Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;return m;}function ring(p,x,y,z,r,t,col,axis='x',arc=TAU){const m=mesh(p,new T.TorusGeometry(r,t,8,48,arc),col);m.position.set(x,y,z);if(axis==='x')m.rotation.y=Math.PI/2;return m;}function part(id,p=[0,0,0]){loc[id]=p;const q=sub(groups[id],'movel');q.position.set(...p);moving[id]=q;return q;}
function gear(p,x,y,z,r,w,n,axis='x'){const a=sub(p,'roda_dentada');a.position.set(x,y,z);if(axis==='x')a.rotation.y=Math.PI/2;cyl(a,0,0,0,r,w,C.copper,'z');for(let i=0;i<n;i++){const t=i*TAU/n,m=box(a,(r+.025)*Math.cos(t),(r+.025)*Math.sin(t),0,.08,.065,w,C.steel);m.rotation.z=t;}return a;}
const handheld=tipo==='furadeira'||tipo==='parafusadeira',saw=tipo==='serra_circular',y=1.25,body=part('carcaca',[0,y,0]);box(body,-.43,-.34,0,1.75,.16,.66,C.green);box(body,-.43,.34,0,1.75,.16,.66,C.green);box(body,-1.28,0,0,.18,.65,.64,C.green);box(body,-.43,0,-.34,1.72,.58,.12,C.green);covers.push(box(body,-.43,0,.34,1.72,.58,.12,C.green));for(let i=0;i<6;i++)box(body,-1.12+i*.12,.43,0,.045,.025,.45,C.dark);
if(handheld){const grip=box(body,-.65,-.72,0,.42,.88,.55,C.green);grip.rotation.z=-.14;for(let i=0;i<5;i++)box(body,-.85,-.47-i*.1,0,.055,.045,.52,C.dark);}else{box(body,-1.5,0,0,.38,.48,.58,C.dark);if(saw){box(body,-.65,.70,0,.95,.18,.48,C.green);for(const x of [-1.1,-.2])box(body,x,.48,0,.16,.46,.46,C.green);}}
const trig=part('gatilho',handheld?[-.33,.82,.01]:[-1.38,1.04,0]);box(trig,0,0,0,.17,.28,.37,C.red);const supply=part('alimentacao',handheld?[-.73,.23,0]:[-1.8,1.25,0]);box(supply,0,0,0,.83,.24,.67,C.dark);box(supply,0,.13,0,.65,.09,.60,C.green);for(let i=0;i<3;i++)box(supply,.23-i*.14,-.13,.22,.10,.022,.1,C.cream);
const st=part('estator',[-.65,y,0]);for(let i=0;i<10;i++){const a=i*TAU/10,m=box(st,0,.25*Math.cos(a),.25*Math.sin(a),.66,.12,.14,C.copper);m.rotation.x=a;}for(const x of [-.37,.37])ring(st,x,0,0,.26,.042,C.steel);
const rot=part('rotor',[-.65,y,0]);cyl(rot,0,0,0,.15,.90,C.steel);cyl(rot,0,0,0,.05,1.1,C.dark);for(let i=0;i<8;i++){const a=i*TAU/8,m=box(rot,0,.15*Math.cos(a),.15*Math.sin(a),.58,.035,.075,C.copper);m.rotation.x=a;}
const trans=part('transmissao',[.34,y,0]);ring(trans,0,0,0,.29,.065,C.steel);const input=gear(trans,-.20,0,0,.12,.13,12),output=gear(trans,.12,0,0,.22,.14,24);const planets=[];if(handheld){for(let i=0;i<3;i++){const a=i*TAU/3;planets.push(gear(trans,-.07,.19*Math.cos(a),.19*Math.sin(a),.083,.105,10));}}else{const bevel=gear(trans,.3,0,.16,.17,.13,18,'z');planets.push(bevel);}
const shaft=part('eixo',[.72,y,0]);cyl(shaft,0,0,0,.105,.42,C.steel);const guard=part('protecao',[1.02,y,0]);const acc=part('acessorio',[1.02,y,0]);let clutchPart;
if(handheld){cyl(guard,-.18,0,0,.25,.22,C.dark);cyl(acc,0,0,0,.15,.32,C.steel);for(let i=0;i<6;i++){const a=i*TAU/6;box(acc,0,.15*Math.cos(a),.15*Math.sin(a),.30,.06,.06,C.dark).rotation.x=a;}cyl(acc,.50,0,0,tipo==='furadeira'?.065:.046,.76,C.steel);if(tipo==='furadeira'){for(let i=0;i<24;i++){const a=i*.6,m=box(acc,.16+i*.027,.066*Math.cos(a),.066*Math.sin(a),.045,.045,.055,C.dark);m.rotation.x=a;}}else{box(acc,.88,0,0,.10,.08,.08,C.dark);clutchPart=part('embreagem',[.62,y,0]);ring(clutchPart,0,0,0,.23,.06,C.copper);for(let i=0;i<8;i++){const a=i*TAU/8;cyl(clutchPart,0,.19*Math.cos(a),.19*Math.sin(a),.035,.09,C.steel);}}}
else{const r=saw?.78:.58;cyl(acc,0,0,0,r,.075,C.steel,'z',48);cyl(acc,0,0,.06,.14,.10,C.dark,'z');for(let i=0;i<(saw?32:16);i++){const a=i*TAU/(saw?32:16);const m=box(acc,r*Math.cos(a),r*Math.sin(a),0,saw?.095:.035,saw?.055:.035,.075,saw?C.dark:C.cream);m.rotation.z=a;}const shield=ring(guard,0,0,-.07,r+.035,.085,C.green,'z',Math.PI*1.1);shield.rotation.z=-.15;if(saw)box(guard,-.12,-r-.06,0,1.85,.10,.79,C.steel);}
const work=part('peca',handheld?[2.3,y,0]:[1.1,.30,0]);box(work,0,0,0,handheld?.32:1.45,handheld?.85:.20,.75,C.wood);for(let i=0;i<5;i++)box(work,handheld?-.17:-.6+i*.25,handheld?-.3+i*.15:.11,-.22,.025,.025,.34,C.cream);if(tipo==='parafusadeira')cyl(work,-.21,0,0,.065,.27,C.steel);
function pt(map,id,p,a){const q=new T.Object3D();q.position.set(...a);q.name=id;p.add(q);map[id]=q;}pt(pois,'centro',g,[.15,1.17,0]);for(const id of ids)pt(pois,id,moving[id],[0,0,0]);pt(ports,'entrada',supply,[0,0,0]);pt(ports,'saida',acc,handheld?[.86,0,0]:[0,-(saw?.78:.58),0]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){const p=groups[id],m=moving[id];p.visible=o.isolamento===null||o.isolamento===id;p.position.set((i%3-1)*.12*i*o.explodido,.085*i*o.explodido,.15*i*o.explodido);m.position.set(...loc[id]);m.rotation.set(0,0,0);}trig.position.x-=.09*o.gatilho;rot.rotation.x=s.anguloMotor;shaft.rotation.x=s.anguloEntrada*(o.falha==='transmissao_rompida'?0:1);acc.rotation[handheld?'x':'z']=s.anguloSaida;input.rotation.z=s.anguloMotor;output.rotation.z=o.falha==='transmissao_rompida'?0:s.anguloEntrada;planets.forEach((p,i)=>p.rotation.z=(handheld?-1:1)*s.anguloEntrada*(i%2?1.2:1.5));if(clutchPart)clutchPart.rotation.x=s.anguloEntrada-s.anguloSaida;for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0;for(const {mat,id,col} of mats){mat.opacity=id==='carcaca'?1-.82*o.transparencia:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.color.setHex(col);mat.emissive.setHex(o.destaque===id?0x684323:id==='estator'&&s.energizado?0x231407:0);}g.updateMatrixWorld(true);return s;}
function world(map,id){if(dead)throw Error('descartado');if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02115FerramentasEletricasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02115FerramentasEletricasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02115FerramentasEletricasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02115FerramentasEletricasV1",true);

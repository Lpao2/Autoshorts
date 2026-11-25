;(function(){if(Object.hasOwn(K,"MPM02106ChuveirosV1")||Object.hasOwn(window,"MPM02106ChuveirosV1"))throw Error("Expanded namespace occupied: "+"MPM02106ChuveirosV1");})();
/* M02.106 — modelo didático de chuveiros; nenhuma conexão elétrica real. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{if(root.MPM02106ChuveirosV1&&root.MPM02106ChuveirosV1!==api)throw Error('namespace ocupado');root.MPM02106ChuveirosV1=api;}})(globalThis,function(){'use strict';
const tipos=Object.freeze(['convencional','eletronico']),falhas=Object.freeze(['nenhuma','resistencia_aberta','diafragma','sem_energia','espalhador_obstruido']);
const common=['carcaca','entrada','camara','diafragma','contatos','resistencia','espalhador','agua','jatos','seletor'];const partes=Object.freeze({convencional:Object.freeze([...common]),eletronico:Object.freeze([...common,'controle'])});
const defaults=Object.freeze({vazaoLmin:5,tensaoV:220,potenciaNominalW:5500,ajuste:1,temperaturaEntradaC:22,eficiencia:.95,ligado:true,falha:'nenhuma',velocidade:1,direcao:1,duracao:120,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,fluxoVisual:true});
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,m)=>((x%m)+m)%m;
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object'||Array.isArray(c))throw TypeError('tipo/controles');for(const k of Object.keys(c))if(!Object.hasOwn(defaults,k))throw RangeError(k);const o={...defaults,...c};for(const [k,a,b] of [['vazaoLmin',0,15],['potenciaNominalW',1000,8000],['ajuste',0,1],['temperaturaEntradaC',5,45],['eficiencia',0,1],['velocidade',0,120],['duracao',1,86400],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[k]))throw TypeError(k);o[k]=clamp(o[k],a,b);}if(![127,220].includes(o.tensaoV)||![1,-1].includes(o.direcao)||!falhas.includes(o.falha))throw RangeError('enum');for(const k of ['ligado','corte','fluxoVisual'])if(typeof o[k]!=='boolean')throw TypeError(k);for(const k of ['destaque','isolamento'])if(o[k]!==null&&!partes[tipo].includes(o[k]))throw RangeError(k);return o;}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t)||t<0)throw RangeError('tempo');const o=normalizar(tipo,c),tempo=clamp(o.direcao===1?t*o.velocidade:o.duracao-t*o.velocidade,0,o.duracao),vazao=o.vazaoLmin*(o.falha==='espalhador_obstruido'?.35:1),diafragma=vazao>=.8&&o.falha!=='diafragma',fracao=tipo==='convencional'?[0,.5,.75,1][Math.round(o.ajuste*3)]:o.ajuste,contato=diafragma&&o.ligado,ativo=contato&&!['resistencia_aberta','sem_energia'].includes(o.falha)&&fracao>0,potencia=ativo?o.potenciaNominalW*fracao:0,calor=potencia*o.eficiencia,perdas=potencia-calor,delta=vazao>0?calor/(vazao/60*4180):null,estimativa=delta===null?null:o.temperaturaEntradaC+delta,foraFaixa=estimativa!==null&&estimativa>=90;return {tipo,controles:o,tempo,vazaoLmin:vazao,fracao,diafragma,contato,ativo,potenciaW:potencia,calorAguaW:calor,perdasW:perdas,correnteRmsA:potencia===0?0:tipo==='convencional'?potencia/o.tensaoV:o.potenciaNominalW/o.tensaoV*Math.sqrt(fracao),resistenciaEquivalenteOhm:tipo==='convencional'&&fracao>0?o.tensaoV**2/(o.potenciaNominalW*fracao):null,deltaC:delta,temperaturaSaidaC:foraFaixa?null:estimativa,foraFaixa,alertaTemperatura:estimativa!==null&&estimativa>=45,energiaKWh:potencia*tempo/3600000,volumeL:vazao*tempo/60,estado:foraFaixa?'fora_da_faixa':vazao===0?'sem_fluxo':ativo?'aquecendo':!diafragma?'sem_acionamento':'agua_sem_aquecimento'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02106ChuveirosV1&&K.MPM02106ChuveirosV1!==api)throw Error('namespace ocupado');K.MPM02106ChuveirosV1=api;return api;}
function criar({THREE:T,scene,tipo='convencional',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0xe6e4d5}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group();g.name=nome||'M02.106_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ids=partes[tipo],groups={},points={},ports={},matList=[],geos=new Set(),covers=[],jatos=[],agua=[],V=(...x)=>new T.Vector3(...x);let dead=false;const C={cream:cor,green:0x71988a,steel:0x9cafaf,dark:0x384c4b,brass:0xc8a367,copper:0xc0805a,blue:0x81c6df,hot:0xe9a06a};
function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col,metal=.12,opacity=1){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.63,metalness:metal,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});const m=new T.Mesh(geo,mat);p.add(m);matList.push({mat,id:q?.name,opacity});geos.add(geo);return m;}
function cyl(p,x,y,z,r,h,c,r2=r,open=false,start=0,len=TAU,op=1){const m=mesh(p,new T.CylinderGeometry(r,r2,h,40,1,open,start,len),c,.1,op);m.position.set(x,y,z);return m;}
function box(p,x,y,z,w,h,d,c){const m=mesh(p,new T.BoxGeometry(w,h,d),c);m.position.set(x,y,z);return m;}
function ring(p,x,y,z,r,t,c){const m=mesh(p,new T.TorusGeometry(r,t,8,48),c);m.position.set(x,y,z);m.rotation.x=Math.PI/2;return m;}
function tube(p,pts,r,c,steps=64){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),steps,r,8,false),c);}
function point(map,id,p,a){const q=new T.Object3D();q.name=id;q.position.set(...a);p.add(q);map[id]=q;}const loc={carcaca:[0,1.82,0],entrada:[0,2.17,-1.1],camara:[0,1.42,0],diafragma:[-.58,1.94,0],contatos:[-.58,2.12,0],resistencia:[.43,1.52,0],espalhador:[0,1.13,0],agua:[0,1.45,0],jatos:[0,.5,0],seletor:[.56,2.27,0],controle:[.45,2.03,-.2]};
let p=groups.carcaca; // Cylinder theta uses +Z as front; split front/rear halves.
cyl(p,0,1.78,0,1.03,.96,C.cream,1.03,true,Math.PI/2,Math.PI);covers.push(cyl(p,0,1.78,0,1.03,.96,C.cream,1.03,true,-Math.PI/2,Math.PI));ring(p,0,1.30,0,1.03,.055,C.green);ring(p,0,2.26,0,1.03,.055,C.green);covers.push(cyl(p,0,2.26,0,1.03,.08,C.cream));
p=groups.entrada;tube(p,[[0,2.04,-.72],[0,2.13,-1.13],[0,2.13,-1.55],[0,2.13,-1.95]],.12,C.steel);const nut=cyl(p,0,2.13,-1.74,.18,.17,C.brass);nut.rotation.x=Math.PI/2;box(p,0,2.13,-1.99,.48,.52,.09,C.cream);
p=groups.camara;cyl(p,0,1.50,0,.91,.31,C.steel,.91,true,Math.PI/2,Math.PI);covers.push(cyl(p,0,1.50,0,.91,.31,C.steel,.91,true,-Math.PI/2,Math.PI));ring(p,0,1.67,0,.89,.04,C.green);ring(p,0,1.34,0,.89,.04,C.green);
p=groups.diafragma;cyl(p,-.58,1.82,0,.27,.13,C.steel,.27,true);const membrane=cyl(p,-.58,1.88,0,.25,.07,C.dark);const stem=cyl(p,-.58,1.97,0,.045,.20,C.brass);
p=groups.contatos;box(p,-.81,2.11,0,.15,.10,.18,C.brass);box(p,-.35,2.11,0,.15,.10,.18,C.brass);const bridge=box(p,-.58,2.0,0,.48,.05,.10,C.copper);
p=groups.resistencia;const pts=[];for(let i=0;i<=640;i++){const a=.18+5.65*i/640,b=i/640*TAU*38,R=.65+.075*Math.cos(b);pts.push([R*Math.cos(a),1.50+.075*Math.sin(b),R*Math.sin(a)]);}const coil=tube(p,pts,.025,C.copper,640);for(const a of [.18,5.83])cyl(p,.65*Math.cos(a),1.68,.65*Math.sin(a),.045,.23,C.brass);
p=groups.espalhador;const shape=new T.Shape();shape.absarc(0,0,.99,0,TAU,false);const holes=[];for(const [r,n] of [[0,1],[.30,9],[.58,15],[.82,22]])for(let i=0;i<n;i++){const a=i*TAU/n,x=r*Math.cos(a),z=r*Math.sin(a),path=new T.Path();path.absarc(x,-z,.035,0,TAU,true);shape.holes.push(path);holes.push([x,z]);}const plate=mesh(p,new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:false,curveSegments:32}),C.cream);plate.rotation.x=-Math.PI/2;plate.position.y=1.12;ring(p,0,1.12,0,1,.035,C.green);
p=groups.seletor;const dial=cyl(p,.56,2.33,0,.23,.12,C.green);const knob=sub(p,'ponteiro');knob.position.set(.56,2.40,0);box(knob,0,0,.10,.045,.035,.17,C.cream);for(let i=0;i<4;i++){const a=i*Math.PI/2;box(p,.56+.29*Math.sin(a),2.32,.29*Math.cos(a),.045,.045,.045,C.brass);}
if(tipo==='eletronico'){p=groups.controle;box(p,.44,1.99,-.20,.65,.09,.52,C.green);for(let i=0;i<6;i++)box(p,.20+i*.09,2.07,-.31,.045,.08,.075,C.dark);box(p,.55,2.10,-.04,.24,.15,.16,C.dark);for(let i=0;i<5;i++)box(p,.44+i*.055,2.21,-.04,.018,.12,.19,C.steel);}
p=groups.agua;const water=cyl(p,0,1.49,0,.84,.25,C.blue,.84,false,0,TAU,.20);for(let i=0;i<36;i++)agua.push(cyl(p,0,1.50,0,.018,.052,C.blue));p=groups.jatos;for(const [x,z] of holes)for(let j=0;j<4;j++)jatos.push({x,z,j,m:cyl(p,0,0,0,.019,.14,C.blue)});
point(points,'centro',g,[0,1.47,0]);for(const id of ids)point(points,id,groups[id],loc[id]);point(ports,'entrada_agua',groups.entrada,[0,2.13,-1.95]);point(ports,'saida_agua',groups.espalhador,[0,1.12,0]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){const q=groups[id];q.visible=o.isolamento===null||o.isolamento===id;q.position.set((i%2?1:-1)*.15*i*o.explodido,.20*(i-3)*o.explodido,.10*(i%3-1)*o.explodido);}membrane.scale.y=s.diafragma?1.4:1;membrane.position.y=s.diafragma?1.92:1.88;stem.position.y=s.diafragma?2.03:1.97;bridge.position.y=s.contato?2.06:2.0;knob.rotation.y=s.fracao*1.5*Math.PI;coil.material.color.setHex(s.ativo?0xd29b60:C.copper);for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0||o.isolamento===m.parent.name;water.visible=s.vazaoLmin>0;const hot=s.ativo&&!s.foraFaixa?C.hot:C.blue;water.material.color.setHex(s.ativo?0xa1c7ca:C.blue);for(const [i,m] of agua.entries()){const a=(i*.53+s.tempo*s.vazaoLmin*.14)%TAU,r=.28+.50*((i*7)%35)/35;m.position.set(r*Math.cos(a),1.46+.10*Math.sin(i),r*Math.sin(a));m.visible=o.fluxoVisual&&s.vazaoLmin>0;m.material.color.setHex(hot);}for(const {x,z,j,m} of jatos){const f=mod(j/4+s.tempo*(.35+s.vazaoLmin*.12),1);m.visible=o.fluxoVisual&&s.vazaoLmin>0;m.position.set(x*(1+.18*f),1.10-f*1.24,z*(1+.18*f));m.scale.y=.5+.1*s.vazaoLmin;m.material.color.setHex(hot);}for(const {mat,id,opacity} of matList){mat.opacity=opacity*(['carcaca','camara'].includes(id)?1-.85*o.transparencia:1);mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===id?0x494021:0);}g.updateMatrixWorld(true);return s;}
function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function world(map,id){if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of matList)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(points),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(points,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02106ChuveirosV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02106ChuveirosV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02106ChuveirosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02106ChuveirosV1",true);

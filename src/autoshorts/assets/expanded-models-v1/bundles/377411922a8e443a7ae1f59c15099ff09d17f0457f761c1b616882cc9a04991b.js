;(function(){if(Object.hasOwn(K,"MPM02111MicroondasV1")||Object.hasOwn(window,"MPM02111MicroondasV1"))throw Error("Expanded namespace occupied: "+"MPM02111MicroondasV1");})();
/* M02.111 — visualização didática. Não é esquema de construção ou reparo. */
(function(h,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else{if(h.MPM02111MicroondasV1&&h.MPM02111MicroondasV1!==a)throw Error('namespace ocupado');h.MPM02111MicroondasV1=a;}})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,m)=>((x%m)+m)%m;
const tipos=Object.freeze(['forno','cavidade']),falhas=Object.freeze(['nenhuma','sem_energia','magnetron_parado','prato_travado','ventilador_parado']);
const comuns=['cavidade','porta','prato','motor_prato','alimento','campo','intertravamento'];const partes=Object.freeze({forno:Object.freeze(['carcaca','painel',...comuns,'magnetron','guia','fonte','ventilador']),cavidade:Object.freeze([...comuns,'guia'])});
const defaults=Object.freeze({ligado:true,porta:0,potenciaRF:800,ciclo:.7,eficiencia:.65,absorcao:.8,massaKg:.5,calorEspecifico:3500,temperaturaInicial:22,rpm:6,contraste:.65,tempoPrograma:120,falha:'nenhuma',velocidade:1,direcao:1,duracao:600,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,fluxoVisual:true});
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object'||Array.isArray(c))throw TypeError('tipo/controles');for(const k of Object.keys(c))if(!Object.hasOwn(defaults,k))throw RangeError(k);const o={...defaults,...c};for(const [k,a,b] of [['porta',0,1],['potenciaRF',0,1200],['ciclo',0,1],['eficiencia',.2,1],['absorcao',0,1],['massaKg',0,2],['calorEspecifico',1000,4200],['temperaturaInicial',5,40],['rpm',0,12],['contraste',0,.95],['tempoPrograma',0,600],['velocidade',0,20],['duracao',1,600],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[k]))throw TypeError(k);o[k]=clamp(o[k],a,b);}for(const k of ['ligado','corte','fluxoVisual'])if(typeof o[k]!=='boolean')throw TypeError(k);if(!falhas.includes(o.falha)||![1,-1].includes(o.direcao))throw RangeError('enum');for(const k of ['destaque','isolamento'])if(o[k]!==null&&!partes[tipo].includes(o[k]))throw RangeError(k);return o;}
// Janela de potência de 12 s, com integração analítica do contraste senoidal em cada intervalo ligado.
function exposicao(t,duty,rpm){let ligado=0,contraste=0;const w=TAU*rpm/60;for(let a=0;a<t;a+=12){const b=Math.min(t,a+12*duty);if(b<=a)continue;ligado+=b-a;contraste+=w===0?b-a:(Math.sin(w*b)-Math.sin(w*a))/w;}return {ligado,contraste:clamp(contraste,-ligado,ligado)};}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),tempo=clamp(o.direcao===1?t*o.velocidade:o.duracao-t*o.velocidade,0,o.duracao),bloqueio=!o.ligado||o.porta>0||o.massaKg===0||o.falha==='sem_energia'||o.falha==='magnetron_parado'||o.falha==='ventilador_parado',habilitado=!bloqueio&&o.potenciaRF>0&&o.ciclo>0,decorrido=habilitado?Math.min(tempo,o.tempoPrograma):0,rpm=o.falha==='prato_travado'?0:o.rpm,rodando=habilitado&&tempo<o.tempoPrograma,ativo=rodando&&mod(tempo,12)<12*o.ciclo,e=exposicao(decorrido,o.ciclo,rpm),rf=o.potenciaRF*e.ligado,entrada=rf/o.eficiencia,abs=rf*o.absorcao,C=o.massaKg*o.calorEspecifico/2,lim=C*(95-o.temperaturaInicial),d=o.potenciaRF*o.absorcao*o.contraste*e.contraste/2,zonas=[abs/2+d,abs/2-d].map(E=>({energiaJ:E,armazenadaJ:Math.min(E,lim),naoModeladaJ:Math.max(0,E-lim),temperatura:C?o.temperaturaInicial+Math.min(E,lim)/C:o.temperaturaInicial}));return {tipo,tempo,controles:o,ativo,rodando,bloqueio,rpmEfetivo:rodando?rpm:0,anguloPrato:TAU*rpm*decorrido/60,potenciaRFW:ativo?o.potenciaRF:0,potenciaEntradaW:ativo?o.potenciaRF/o.eficiencia:0,energiaEntradaJ:entrada,energiaRFJ:rf,energiaPerdasFonteJ:entrada-rf,energiaNaoAbsorvidaJ:rf-abs,energiaAbsorvidaJ:abs,energiaArmazenadaJ:zonas.reduce((s,z)=>s+z.armazenadaJ,0),energiaNaoModeladaJ:zonas.reduce((s,z)=>s+z.naoModeladaJ,0),zonas,temperaturaMedia:zonas.reduce((s,z)=>s+z.temperatura,0)/2,estado:bloqueio?'bloqueado':!habilitado?'desligado':tempo>=o.tempoPrograma?'concluido':ativo?'aquecendo':'pausa_potencia'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02111MicroondasV1&&K.MPM02111MicroondasV1!==api)throw Error('namespace ocupado');K.MPM02111MicroondasV1=api;return api;}
function criar({THREE:T,scene,tipo='forno',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x789d8b}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mats=[],geos=new Set(),covers=[],pois={},ports={};let dead=false;g.name=nome||'M02.111_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;
const C={cream:0xf0ead8,green:cor,steel:0xb5c6c4,dark:0x344b47,copper:0xb97f51,brass:0xd3b474,glass:0xa1ced5,blue:0x75abed,food:0xd5b879};const V=(...a)=>new T.Vector3(...a);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);
function mesh(p,geo,col,opacity=1,metal=.1){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.5,metalness:metal,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,opacity,col});geos.add(geo);return m;}
function box(p,x,y,z,w,h,d,c,op=1){const m=mesh(p,new T.BoxGeometry(w,h,d),c,op);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,c,r2=r,op=1,open=false){const m=mesh(p,new T.CylinderGeometry(r,r2,h,40,1,open),c,op);m.position.set(x,y,z);return m;}function tor(p,x,y,z,r,t,c,op=1){const m=mesh(p,new T.TorusGeometry(r,t,12,56),c,op);m.position.set(x,y,z);m.rotation.x=Math.PI/2;return m;}
const full=tipo==='forno',cx=full?-.48:0;let p=groups.cavidade;box(p,cx,.25,0,2.7,.12,2.12,C.steel);box(p,cx,1.25,-1.02,2.7,2,.10,C.steel);for(const x of [cx-1.3,cx+1.3]){const m=box(p,x,1.25,0,.10,2,2.1,C.steel);if(x>cx)covers.push(m);}covers.push(box(p,cx,2.27,0,2.7,.10,2.12,C.steel));
if(full){p=groups.carcaca;box(p,0,.10,0,3.95,.18,2.35,C.dark);box(p,0,1.28,-1.16,3.95,2.3,.13,C.green);covers.push(box(p,0,2.48,0,3.95,.13,2.35,C.green));covers.push(box(p,1.93,1.28,0,.11,2.30,2.35,C.green));box(p,-1.93,1.28,0,.11,2.30,2.35,C.green);for(const x of [-1.5,1.5])for(const z of [-.8,.8])box(p,x,-.04,z,.30,.15,.30,C.dark);p=groups.painel;box(p,1.40,1.30,1.11,.93,2.25,.12,C.cream);box(p,1.40,2.05,1.19,.70,.28,.07,C.dark);for(let i=0;i<9;i++)box(p,1.16+i%3*.24,1.66-Math.floor(i/3)*.22,1.19,.16,.13,.07,C.green);const knob=cyl(p,1.4,.69,1.23,.24,.09,C.green);knob.rotation.x=Math.PI/2;}
p=groups.porta;const hinge=sub(p,'dobradica');hinge.position.set(cx-1.34,1.25,1.13);for(const x of [.08,2.60])box(hinge,x,0,0,.16,2.15,.13,C.green);for(const y of [-1.0,1.0])box(hinge,1.34,y,0,2.65,.17,.13,C.green);const glass=box(hinge,1.34,0,0,2.42,1.83,.06,C.glass,.28);covers.push(glass);for(let i=0;i<13;i++){const m=box(hinge,.23+i*.185,0,.04,.022,1.78,.016,C.dark,.50);covers.push(m);}for(let i=0;i<10;i++){const m=box(hinge,1.34,-.81+i*.18,.04,2.42,.022,.016,C.dark,.50);covers.push(m);}box(hinge,2.47,0,.15,.12,.8,.14,C.brass);
p=groups.prato;const plate=sub(p,'rotacao_prato');plate.position.set(cx,.43,0);cyl(plate,0,0,0,.92,.07,C.glass,.92,.65);tor(plate,0,.04,0,.89,.025,C.glass,.7);cyl(plate,0,-.07,0,.16,.12,C.dark);for(let i=0;i<3;i++){const a=i*TAU/3;box(plate,.62*Math.cos(a),-.09,.62*Math.sin(a),.14,.10,.14,C.dark);}
p=groups.motor_prato;cyl(p,cx,.10,0,.19,.17,C.brass);cyl(p,cx,.25,0,.06,.15,C.steel);
p=groups.alimento;const food=sub(p,'rotacao_alimento');food.position.set(cx,.53,0);cyl(food,0,.02,0,.65,.09,C.cream);const zones=[];for(const x of [-.29,.29]){const m=box(food,x,.19,0,.51,.26,.75,C.food);zones.push(m);for(let j=0;j<3;j++)box(food,x,.33,-.22+j*.22,.12,.025,.13,0x819a65);}
p=groups.intertravamento;for(const y of [.65,1.78]){box(p,cx+1.34,y,1.08,.16,.17,.16,C.dark);box(p,cx+1.28,y,1.20,.10,.09,.10,C.brass);}
p=groups.guia;for(const y of [1.75,2.05])box(p,cx+1.31,y,-.35,.46,.05,.50,C.steel);for(const z of [-.60,-.10])box(p,cx+1.31,1.9,z,.46,.30,.05,C.steel);
let fan=null;if(full){p=groups.magnetron;box(p,1.43,1.73,-.38,.67,.79,.66,C.dark);for(let i=0;i<7;i++)box(p,1.43,1.45+i*.09,-.38,.82,.035,.78,C.steel);box(p,1.43,2.15,-.38,.43,.10,.43,C.brass);p=groups.fonte;box(p,1.43,.75,-.52,.73,.60,.75,C.dark);box(p,1.43,.75,-.09,.50,.40,.13,C.copper);p=groups.ventilador;fan=sub(p,'rotor');fan.position.set(1.44,1.10,.46);const m=cyl(fan,0,0,0,.095,.10,C.dark);m.rotation.x=Math.PI/2;for(let i=0;i<5;i++){const q=sub(fan,'pa'+i);q.rotation.z=i*TAU/5;box(q,0,.18,0,.13,.26,.06,C.green);}}
p=groups.campo;const dots=[];for(let i=0;i<48;i++){const m=mesh(p,new T.SphereGeometry(.037,8,6),C.blue,.72);dots.push(m);}
const loc={carcaca:[0,1.3,0],painel:[1.4,1.4,1.16],cavidade:[cx,1.25,0],porta:[cx,1.25,1.13],prato:[0,0,0],motor_prato:[cx,.1,0],alimento:[0,.2,0],campo:[cx,1.25,0],intertravamento:[cx+1.34,1.78,1.08],magnetron:[1.43,1.79,-.38],guia:[cx+1.31,1.9,-.35],fonte:[1.43,.75,-.52],ventilador:[1.44,1.1,.46]};function pt(map,id,parent,a){const q=new T.Object3D();q.position.set(...a);q.name=id;parent.add(q);map[id]=q;}pt(pois,'centro',g,[0,1.25,0]);for(const id of ids)pt(pois,id,id==='prato'?plate:id==='alimento'?food:groups[id],loc[id]);pt(ports,'interface_rf',groups.guia,[cx+1.31,1.9,-.35]);if(full)pt(ports,'energia_eletrica',groups.fonte,[1.43,.75,-.90]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){const q=groups[id];q.visible=(o.isolamento===null||o.isolamento===id)&&(id!=='alimento'||o.massaKg>0||o.isolamento===id);q.position.set((i%2?1:-1)*.10*i*o.explodido,.12*i*o.explodido,.12*(i%3-1)*o.explodido);}for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0||o.isolamento===mats.find(x=>x.mat===m.material)?.id;hinge.rotation.y=-o.porta*Math.PI*.57;plate.rotation.y=food.rotation.y=s.anguloPrato;food.scale.setScalar(.6+.4*Math.sqrt(o.massaKg/.5));if(fan)fan.rotation.z=s.rodando?s.tempo*TAU*8:0;for(const [i,m] of dots.entries()){const x=mod(i*.618+s.tempo*.55,1),z=mod(i*.381,1),y=.65+1.36*mod(i*.231,1);m.position.set(cx-1.13+2.26*x,y,-.87+1.74*z);m.visible=s.ativo&&o.fluxoVisual;m.scale.setScalar(.55+.45*Math.abs(Math.sin(x*TAU*2)*Math.sin(z*TAU*1.5)));}for(const {mat,id,opacity,col} of mats){const fade=['carcaca','porta','cavidade'].includes(id)?1-.85*o.transparencia:1;mat.opacity=opacity*fade;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.color.setHex(col);mat.emissive.setHex(o.destaque===id?0x684323:0);}zones.forEach((m,i)=>m.material.color.setHex(0xd5b879).lerp(new T.Color(0xd47b43),clamp((s.zonas[i].temperatura-o.temperaturaInicial)/65,0,1)));g.updateMatrixWorld(true);return s;}
function world(map,id){if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,falhas,partes,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02111MicroondasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02111MicroondasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02111MicroondasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02111MicroondasV1",true);

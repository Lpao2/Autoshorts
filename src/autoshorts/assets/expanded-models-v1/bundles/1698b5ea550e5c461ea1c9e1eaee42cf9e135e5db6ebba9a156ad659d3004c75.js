;(function(){if(Object.hasOwn(K,"MPM02101CaixasV1")||Object.hasOwn(window,"MPM02101CaixasV1"))throw Error("Expanded namespace occupied: "+"MPM02101CaixasV1");})();
/* M02.101 — cisterna didática, sem dimensionamento ou instruções de instalação. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02101CaixasV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['simples','dupla']),falhas=Object.freeze(['nenhuma','vedacao','boia_aberta','boia_fechada','sem_abastecimento','saida_travada']);
const ids=Object.freeze(['reservatorio','tampa','botao','entrada','boia','valvula_descarga','vedacao','extravasor','agua','fluxo_entrada','fluxo_saida','fluxo_excesso']);
const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,ids]))),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const defaults=Object.freeze({capacidadeL:7.5,volumeAlvoL:6,fracaoParcial:.5,nivelInicial:1,vazaoEntradaLMin:12,vazaoDescargaLMin:120,vazamentoLMin:.6,descarga:'total',instanteAcionamento:2,velocidade:1,direcao:1,duracao:90,falha:'nenhuma',corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null});
function normalizar(tipo,c={}){if(!tipos.includes(tipo))throw RangeError('tipo');const o={...defaults,...c};for(const [n,a,b] of [['capacidadeL',3,15],['volumeAlvoL',1,14],['fracaoParcial',.1,.9],['nivelInicial',0,1],['vazaoEntradaLMin',0,40],['vazaoDescargaLMin',0,300],['vazamentoLMin',0,5],['instanteAcionamento',0,600],['velocidade',0,30],['duracao',1,600],['transparencia',0,1],['explodido',0,1]]){if(!Number.isFinite(o[n]))throw TypeError(n);o[n]=clamp(o[n],a,b);}o.volumeAlvoL=Math.min(o.volumeAlvoL,.9*o.capacidadeL);if(!['nenhuma','parcial','total'].includes(o.descarga)||!falhas.includes(o.falha)||![1,-1].includes(o.direcao)||typeof o.corte!=='boolean')throw RangeError('controle');for(const n of ['destaque','isolamento'])if(o[n]!==null&&!ids.includes(o[n]))throw RangeError(n);return o;}
// Integração analítica de segmentos de entrada/escape; unidades L e s.
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t)||t<0)throw RangeError('tempo');const o=normalizar(tipo,c),raw=t*o.velocidade;if(!Number.isFinite(raw))throw RangeError('tempo');const time=o.direcao===1?raw:Math.max(0,o.duracao-raw),cap=o.capacidadeL,target=o.volumeAlvoL,initial=target*o.nivelInicial;const qi=['boia_fechada','sem_abastecimento'].includes(o.falha)?0:o.vazaoEntradaLMin/60,ql=o.falha==='vedacao'?o.vazamentoLMin/60:0,lim=o.falha==='boia_aberta'?cap:target;let v=initial,entrada=0,descarga=0,escape=0,excesso=0,inNow=0,leakNow=0,overflowNow=0,outNow=0,active=false,button=0;
function repouso(dt){if(dt<0)throw Error('intervalo');const net=qi-ql;let iv=0,lv=0,ov=0;if(v>lim){throw Error('estado impossível');}if(net>0){const a=Math.min(dt,(lim-v)/net);iv=qi*a;lv=ql*a;v+=net*a;const b=dt-a;if(o.falha==='boia_aberta'){iv+=qi*b;lv+=ql*b;ov=net*b;}else{iv+=ql*b;lv+=ql*b;}}else if(net<0){const a=Math.min(dt,v/(-net));iv=qi*dt;lv=ql*a+qi*(dt-a);v+=net*a;}else{iv=qi*dt;lv=ql*dt;}v=clamp(v,0,lim);entrada+=iv;escape+=lv;excesso+=ov;inNow=v<lim-1e-9?qi:o.falha==='boia_aberta'?qi:Math.min(qi,ql);leakNow=v>1e-9?ql:Math.min(qi,ql);overflowNow=o.falha==='boia_aberta'&&v>=cap-1e-9?Math.max(0,qi-ql):0;}
const start=o.instanteAcionamento,evento=o.descarga!=='nenhuma';repouso(evento?Math.min(start,time):time);if(evento&&time>=start){const elapsed=time-start;button=elapsed<.6?Math.sin(Math.PI*elapsed/.6):0;const goal=tipo==='dupla'&&o.descarga==='parcial'?target*(1-o.fracaoParcial):0;const k=o.vazaoDescargaLMin/60/Math.sqrt(target);if(o.falha!=='saida_travada'&&k>0&&v>goal){const duration=2*(Math.sqrt(v)-Math.sqrt(goal))/k;const used=Math.min(duration,elapsed),after=clamp(Math.pow(Math.max(0,Math.sqrt(v)-k*used/2),2),goal,v);descarga+=v-after;v=after;active=elapsed<duration;if(active){inNow=leakNow=overflowNow=0;outNow=k*Math.sqrt(v);}else repouso(elapsed-used);}else repouso(elapsed);}
const estado=active?'descargando':overflowNow>0?'extravasando':leakNow>0?'vazamento':inNow>0?'enchendo':v>=target-1e-8?'cheio':'em_espera';return {tipo,controles:o,tempoVisual:time,estado,volumeL:v,volumeInicialL:initial,entradaL:entrada,descargaL:descarga,vazamentoL:escape,excessoL:excesso,saldoL:initial+entrada-descarga-escape-excesso-v,nivel:v/cap,boia:v/cap,botao:button,valvulaAberta:active,entradaLMin:inNow*60,descargaLMin:outNow*60,vazamentoLMin:leakNow*60,excessoLMin:overflowNow*60};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02101CaixasV1&&K.MPM02101CaixasV1!==api)throw Error('namespace ocupado');K.MPM02101CaixasV1=api;return api;}
function criar({THREE:T,scene,tipo='dupla',nome,escala=1,posicao=[0,0,0],rotacaoY=0,cor=0xe8e3d5}={}){if(!T?.Group||!tipos.includes(tipo)||!Number.isFinite(escala)||escala<=0||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group();g.name=nome||'M02.101_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const groups={},anchors={},materials=[],geometries=new Set(),V=(...v)=>new T.Vector3(...v);let dead=false;function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids)groups[id]=sub(g,id);const C={plastic:0x85b4aa,steel:0xb2c1c3,seal:0x3f4e4b,blue:0x58b5d8,brass:0xc2a36b,cream:cor};
function mesh(p,geo,color,metalness=.05,water=false){const mat=new T.MeshStandardMaterial({color,metalness,roughness:water?.16:.55,transparent:water,opacity:water?.38:1,depthWrite:!water,side:T.DoubleSide});const m=new T.Mesh(geo,mat);p.add(m);geometries.add(geo);let owner=p;while(owner&&!ids.includes(owner.name))owner=owner.parent;materials.push({mat,id:owner?.name,water});return m;}
function box(p,x,y,z,w,h,d,c,water=false){const m=mesh(p,new T.BoxGeometry(w,h,d),c,0,water);m.position.set(x,y,z);return m;}
function cyl(p,x,y,z,r,h,c,r2=r){const m=mesh(p,new T.CylinderGeometry(r,r2,h,28),c,.1);m.position.set(x,y,z);return m;}
function ring(p,x,y,z,r,th,c){const m=mesh(p,new T.TorusGeometry(r,th,10,32),c,.15);m.rotation.x=Math.PI/2;m.position.set(x,y,z);return m;}
function pipe(p,x,y,z,r,h,c){const pts=[new T.Vector2(r-.045,-h/2),new T.Vector2(r,-h/2),new T.Vector2(r,h/2),new T.Vector2(r-.045,h/2),new T.Vector2(r-.045,-h/2)];const m=mesh(p,new T.LatheGeometry(pts,32),c);m.position.set(x,y,z);return m;}
function line(p,pts,r,c){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>V(...v))),32,r,8,false),c);}
function poi(n,p,x,y,z){const q=new T.Object3D();q.name='poi_'+n;q.position.set(x,y,z);p.add(q);anchors[n]=q;}
const b=groups.reservatorio;for(const [x1,x2] of [[-1.8,-1.32],[-.92,.06],[.64,1.8]])box(b,(x1+x2)/2,.12,0,x2-x1,.24,1.9,C.cream);for(const [x,w,z1,z2] of [[-1.12,.4,-.95,-.47],[-1.12,.4,-.05,.95],[.35,.58,-.95,-.29],[.35,.58,.29,.95]])box(b,x,.12,(z1+z2)/2,w,.24,z2-z1,C.cream);box(b,-1.72,1.32,0,.16,2.5,1.9,C.cream);box(b,1.72,1.32,0,.16,2.5,1.9,C.cream);box(b,0,1.32,-.87,3.3,2.5,.16,C.cream);const frente=box(b,0,1.32,.87,3.3,2.5,.16,C.cream);box(groups.tampa,0,2.64,0,3.74,.20,2.02,C.cream);
const button=sub(groups.botao,'cursor');let small=null,large=null;if(tipo==='dupla'){small=cyl(button,-.23,2.81,0,.18,.13,C.steel);large=cyl(button,.25,2.81,0,.25,.13,C.steel);}else large=cyl(button,0,2.81,0,.28,.13,C.steel);
const inlet=groups.entrada;pipe(inlet,-1.12,1.35,-.26,.18,2.18,C.steel);cyl(inlet,-1.12,2.42,-.26,.28,.16,C.plastic);cyl(inlet,-1.12,-.13,-.26,.16,.42,C.brass);line(inlet,[[-1.12,2.36,-.26],[-.78,2.31,-.26],[-.62,2.05,-.26]],.075,C.plastic);const float=sub(groups.boia,'cursor');pipe(float,-1.12,0,-.26,.34,.36,C.plastic);ring(float,-1.12,-.16,-.26,.29,.06,C.plastic);cyl(float,-.78,.12,-.26,.065,.55,C.steel);
const valve=groups.valvula_descarga;pipe(valve,.35,.50,0,.33,.62,C.steel);for(let i=0;i<4;i++){const a=i*Math.PI/2;box(valve,.35+.30*Math.cos(a),1.13,.30*Math.sin(a),.09,1.05,.09,C.plastic);}pipe(valve,.35,1.70,0,.36,.32,C.plastic);const lift=sub(valve,'cursor');cyl(lift,.35,1.50,0,.10,1.62,C.steel);cyl(lift,.35,.48,0,.30,.13,C.plastic);if(tipo==='dupla'){box(valve,.72,1.38,0,.17,.38,.22,C.brass);box(valve,-.03,1.11,0,.17,.31,.22,C.plastic);}ring(groups.vedacao,.35,.43,0,.31,.075,C.seal);pipe(groups.extravasor,.98,1.36,-.38,.15,1.96,C.steel);line(groups.extravasor,[[.98,.4,-.38],[.98,.27,-.38],[.35,.10,0]],.10,C.steel);pipe(valve,.35,-.19,0,.27,.6,C.brass);
const water=box(groups.agua,0,.27,0,3.27,1,1.55,C.blue,true);water.renderOrder=5;const tracks=[['fluxo_entrada',[[ -1.12,2.38,-.26],[-.72,2.27,-.26],[-.62,1.8,-.26],[-.62,.3,-.26]]],['fluxo_saida',[[.35,.65,0],[.35,.1,0],[.35,-.55,0]]],['fluxo_excesso',[[.98,2.34,-.38],[.98,1.4,-.38],[.98,.30,-.38],[.35,.08,0],[.35,-.55,0]]]];const streams=tracks.map(([id,pts])=>({id,curve:new T.CatmullRomCurve3(pts.map(v=>V(...v))),drops:Array.from({length:18},()=>{const m=mesh(groups[id],new T.SphereGeometry(.052,8,6),C.blue);m.renderOrder=6;return m;})}));
poi('centro',g,0,1.25,0);poi('conexao_entrada',g,-1.12,-.34,-.26);poi('conexao_saida',g,.35,-.52,0);const coords=[[0,1.4,0],[0,2.64,0],[0,2.8,0],[-1.12,2.2,-.26],[-1.12,0,-.26],[.35,1.15,0],[.35,.44,0],[.98,2.34,-.38],[0,.6,0],[-.62,1.6,0],[.35,-.2,0],[.98,1.4,0]];ids.forEach((id,i)=>poi(id,id==='boia'?float:groups[id],...coords[i]));
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;ids.forEach((id,i)=>{const q=groups[id];q.position.set((i%2?1:-1)*(.2+.12*i)*o.explodido,(i===1?1.15:.10*i)*o.explodido,.05*i*o.explodido);q.visible=o.isolamento===null||o.isolamento===id;});frente.visible=!o.corte||o.transparencia>0||o.explodido>0;groups.tampa.visible=groups.tampa.visible&&(!o.corte||o.transparencia>0||o.explodido>0||o.isolamento==='tampa'||o.destaque==='tampa');float.position.y=.39+1.79*s.nivel;if(small)small.position.y=2.81-(o.descarga==='parcial'?.075*s.botao:0);large.position.y=2.81-((!small||o.descarga==='total')?.075*s.botao:0);lift.position.y=s.valvulaAberta?.28:0;const h=2.08*s.nivel;water.visible=h>1e-7;water.scale.y=Math.max(1e-7,h);water.position.y=.24+h/2;const rates=[s.entradaLMin,s.descargaLMin+s.vazamentoLMin,s.excessoLMin];streams.forEach((stream,j)=>{const q=rates[j],count=q>0?Math.min(18,Math.max(1,Math.ceil(q/(j===1?8:2)))):0;stream.drops.forEach((m,i)=>{m.visible=i<count;const p=(i/Math.max(1,count)+s.tempoVisual*Math.min(2,.3+q/40))%1;m.position.copy(stream.curve.getPointAt(p));});});for(const {mat,id,water:w} of materials){mat.opacity=w?.38:['reservatorio','tampa'].includes(id)?1-.82*o.transparencia:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===id?0x514022:0);}g.updateMatrixWorld(true);return s;}
function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function pontoInteresse(id){if(!Object.hasOwn(anchors,id))throw RangeError(id);g.updateWorldMatrix(true,true);return anchors[id].getWorldPosition(V());}function descartar(){if(dead)return;dead=true;g.removeFromParent();materials.forEach(x=>x.mat.dispose());geometries.forEach(x=>x.dispose());}const inst={grupo:g,g,partes:groups,pois:Object.keys(anchors),portas:['conexao_entrada','conexao_saida'],atualizar,componente,pontoInteresse,descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02101CaixasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02101CaixasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02101CaixasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02101CaixasV1",true);

;(function(){if(Object.hasOwn(K,"MPM02126OndasV1")||Object.hasOwn(window,"MPM02126OndasV1"))throw Error("Expanded namespace occupied: "+"MPM02126OndasV1");})();
(function(h,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else h.MPM02126OndasV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['transversal','longitudinal','interferencia','estacionaria']);
const ids=Object.freeze(['base','fonte','meio','equilibrio','incidente','secundaria','resultado','limite','marcadores']);
const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,ids]))),falhas=Object.freeze(['nenhuma','fonte_parada','amortecimento_alto','reflexao_perdida','defasagem']);
const defaults=Object.freeze({amplitudeM:.18,frequenciaHz:1,ondaVelMps:2,comprimentoM:4,faseGraus:0,amplitude2:.18,atenuacao:0,reflexao:false,coefReflexao:1,modo:2,velocidade:1,direcao:1,mostrarComponentes:true,corte:false,transparencia:0,explodido:0,destaque:'',isolamento:'',falha:'nenhuma'});
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function normalizar(c={}){const o={...defaults};for(const [k,a,b]of [['amplitudeM',0,.5],['amplitude2',0,.5],['frequenciaHz',.2,4],['ondaVelMps',.5,8],['comprimentoM',2,8],['faseGraus',-360,360],['atenuacao',0,1],['coefReflexao',0,1],['modo',1,6],['velocidade',0,8],['transparencia',0,1],['explodido',0,1]])o[k]=clamp(Number.isFinite(c[k])?c[k]:o[k],a,b);o.modo=Math.round(o.modo);for(const k of ['reflexao','mostrarComponentes','corte'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])o[k]=ids.includes(c[k])?c[k]:'';o.direcao=c.direcao===-1?-1:1;o.falha=falhas.includes(c.falha)?c.falha:'nenhuma';return o;}
function calcularEstado(tipo,t=0,controles={}){if(!tipos.includes(tipo))throw RangeError('tipo');if(!Number.isFinite(t))throw TypeError('tempo');const c=normalizar(controles),tempo=t*c.velocidade*c.direcao,L=c.comprimentoM,v=c.ondaVelMps,standing=tipo==='estacionaria',long=tipo==='longitudinal',inter=tipo==='interferencia',freq=standing?c.modo*v/(2*L):c.frequenciaHz,lambda=v/freq,k=TAU/lambda,omega=TAU*freq,alpha=c.falha==='amortecimento_alto'?1:c.atenuacao,phase=(c.faseGraus+(c.falha==='defasagem'?180:0))*Math.PI/180,active=c.falha!=='fonte_parada',r=c.falha==='reflexao_perdida'?0:c.coefReflexao,ref=!standing&&!inter&&c.reflexao;
// A derivada espacial de cada componente é limitada no caso longitudinal para evitar cruzamento de partículas.
const cap=long?.8/((k+alpha)*(1+(ref?r:0))):Infinity,A=active?Math.min(c.amplitudeM,cap):0,A2=active?c.amplitude2:0,env=Math.exp(-alpha*v*Math.abs(tempo));
function amostra(x){x=clamp(x,0,L);let u1,u2;if(standing){u1=.5*A*env*Math.sin(k*x-omega*tempo);u2=.5*A*env*Math.sin(k*x+omega*tempo);}else{u1=A*Math.exp(-alpha*x)*Math.sin(k*x-omega*tempo);u2=inter?A2*Math.exp(-alpha*x)*Math.sin(k*x-omega*tempo+phase):ref?-r*A*Math.exp(-alpha*(2*L-x))*Math.sin(k*(2*L-x)-omega*tempo):0;}return {x,incidente:u1,secundaria:u2,deslocamento:u1+u2,posicao:long?x+u1+u2:x};}
const pontos=Array.from({length:97},(_,i)=>amostra(L*i/96)),nos=standing?Array.from({length:c.modo+1},(_,i)=>L*i/c.modo):[],ventres=standing?Array.from({length:c.modo},(_,i)=>L*(i+.5)/c.modo):[];
const amplitudeResultante=inter?Math.hypot(A+A2*Math.cos(phase),A2*Math.sin(phase)):standing?A*env:null;
return {tipo,tempo,controles:c,comprimentoM:L,ondaVelMps:v,frequenciaHz:freq,lambdaM:lambda,periodoS:1/freq,k,omega,amplitudeEfetivaM:A,amplitudeResultanteM:amplitudeResultante,amplitudeLimitada:active&&A+1e-12<c.amplitudeM,atenuacaoEfetiva:alpha,refletindo:ref&&r>0,coefReflexaoEfetivo:r,ativo:active,estado:!active?'fonte_desligada':standing&&c.falha==='reflexao_perdida'?'modo_prescrito_sem_simular_perda':c.falha,amostra,pontos,nos,ventres};}
function construir({THREE:T=globalThis.THREE,scene,tipo='transversal',nome='M02.126-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x719c86}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},mats=new Map(),vec=(x,y,z)=>new T.Vector3(x,y,z),long=tipo==='longitudinal',inter=tipo==='interferencia',standing=tipo==='estacionaria';let disposed=false,last;for(const id of ids){const p=new T.Group();p.name=id;g.add(p);ps[id]=p;}
function mesh(id,geo,col,opacity=1){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.65,flatShading:true,opacity,transparent:opacity<1,depthWrite:opacity===1}));ps[id].add(m);mats.set(m,{id,col,opacity});return m;}
function box(id,col,x,y,z,l,h,d,opacity=1){const m=mesh(id,new T.BoxGeometry(1,1,1),col,opacity);m.position.set(x,y,z);m.scale.set(l,h,d);return m;}
function dot(id,col,r=.04){return mesh(id,new T.SphereGeometry(r,8,6),col);}
const X=2.6,Y=1.18,dx=x=>-X+2*X*x/last.comprimentoM;box('base',0xa48b68,0,.09,0,6,.18,1.6);box('base',0xd2be94,0,.21,0,5.9,.07,1.48);for(let i=0;i<=20;i++)box('base',0x827d66,-X+i*2*X/20,.255,.65,.012,.02,i%5===0?.17:.08);
for(const x of [-X,X])box('base',cor,x,.46,0,.43,.42,.5);const motor=box('fonte',cor,-X,.81,0,.28,.35,.28),piston=box('fonte',0xd0b27d,-X,Y,0,.19,.23,.26),wall=box('limite',cor,X,Y,0,.14,1.36,.65,.88),wallHalf=box('limite',cor,X,Y,-.14,.14,1.36,.32,.88);
const eq=box('equilibrio',0x879c91,0,Y,0,5.2,.016,.016,.65),guides=[];for(let i=0;i<3;i++)guides.push(box('equilibrio',0x879c91,0,Y,0,5.2,.012,.012,.6));
const lanes={};for(const [id,col]of [['incidente',0x6fabc6],['secundaria',0xcead69],['resultado',0x62987e]]){lanes[id]=Array.from({length:96},()=>box(id,col,0,Y,0,1,.027,.027));}
const particles=Array.from({length:97},()=>dot('meio',long?0x779f90:0x91b6a0,long?.021:.035)),nodeDots=Array.from({length:7},()=>dot('marcadores',0xe1b96b,.055)),antiDots=Array.from({length:6},()=>dot('marcadores',0x9cc4d2,.045));const tracer=dot('marcadores',0xe6b86f,.065);
const offsets={base:[0,-.3,0],fonte:[-.55,0,0],meio:[0,.3,.3],equilibrio:[0,-.25,-.25],incidente:[0,.6,-.35],secundaria:[0,.35,-.55],resultado:[0,0,.4],limite:[.55,0,0],marcadores:[0,.4,.5]},pois=['centro',...ids],portas=['entrada','extremidade'];
function segment(m,a,b){const d=b.clone().sub(a);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.set(Math.max(d.length(),1e-8),.027,.027);if(d.length()>1e-10)m.quaternion.setFromUnitVectors(vec(1,0,0),d.normalize());else m.quaternion.identity();}
function atualizar(t=0,controles={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,controles),c=s.controles;last=s;for(const [id,p]of Object.entries(ps)){p.position.set(...offsets[id].map(v=>v*c.explodido));p.visible=!c.isolamento||id===c.isolamento;}
const comps=c.mostrarComponentes&&(inter||standing||c.reflexao);const resultY=comps?.75:Y,visScale=Math.min(1.3,1.8/s.comprimentoM+.35),componentY1=2.45,componentY2=1.62;eq.position.y=resultY;guides.forEach((m,i)=>{m.position.y=i===0?componentY1:i===1?componentY2:resultY;m.visible=comps&&i<2;});
for(const [id,key,y,enabled]of [['incidente','incidente',componentY1,comps],['secundaria','secundaria',componentY2,comps],['resultado','deslocamento',resultY,!long]]){for(let i=0;i<96;i++){const m=lanes[id][i],a=s.pontos[i],b=s.pontos[i+1];m.visible=enabled;segment(m,vec(dx(a.x),y+a[key]*visScale,.05),vec(dx(b.x),y+b[key]*visScale,.05));}}
for(let i=0;i<particles.length;i++){const p=s.pontos[i],m=particles[i];m.visible=long||i%6===0;m.position.set(dx(long?p.posicao:p.x),resultY+(long?0:p.deslocamento*visScale),.06);}
piston.position.set(dx(long?s.pontos[0].posicao:0),resultY+(long?0:s.pontos[0].deslocamento*visScale),0);motor.position.y=resultY-.38;wall.position.y=wallHalf.position.y=resultY;wall.visible=(standing||c.reflexao)&&!c.corte;wallHalf.visible=(standing||c.reflexao)&&c.corte;
nodeDots.forEach((m,i)=>{m.visible=i<s.nos.length;m.position.set(dx(s.nos[i]??0),resultY,.14);});antiDots.forEach((m,i)=>{m.visible=i<s.ventres.length;m.position.set(dx(s.ventres[i]??0),resultY-.35,.12);});const mark=s.amostra(s.comprimentoM*.375);tracer.visible=!standing;tracer.position.set(dx(long?mark.posicao:mark.x),resultY+(long?0:mark.deslocamento*visScale),.14);
for(const [m,b]of mats){const mat=m.material,hi=c.destaque===b.id;mat.color.setHex(b.col);mat.emissive.setHex(hi?0x73551f:0);mat.emissiveIntensity=hi?.4:0;mat.opacity=b.opacity*(1-c.transparencia*.72);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}return s;}
function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro')return g.localToWorld(vec(0,1.35,0));const b=new T.Box3().setFromObject(ps[id]);return b.isEmpty()?g.localToWorld(vec(0,Y,0)):b.getCenter(vec(0,Y,0));}
function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);return g.localToWorld(vec(id==='entrada'?-X:X,Y,0).add(ps[id==='entrada'?'fonte':'limite'].position));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const m of mats.keys()){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02126OndasV1&&K.MPM02126OndasV1!==api)throw Error('colisão');K.MPM02126OndasV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02126OndasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02126OndasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02126OndasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02126OndasV1",true);

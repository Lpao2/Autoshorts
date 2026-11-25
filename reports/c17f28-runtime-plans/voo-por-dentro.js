/* Trusted reusable cinematic executor. All episode decisions are declarative. */
(function(){'use strict';
const P={"version":1,"title":"Ensaio de runtime","cover":"Teste de composi\u00e7\u00e3o","shots":[{"id":"s0","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"ator","action":"default","gesture":"explicar","target":"hangar","events":[]},{"id":"s1","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"curiosidade","target":"aviao","events":[]},{"id":"s2","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"descoberta","target":"fuselagem","events":[]},{"id":"s3","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"conjunto","action":"default","gesture":"explicar","target":"cabine","events":[]},{"id":"s4","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"curiosidade","target":"asas","events":[]},{"id":"s5","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"descoberta","target":"cauda","events":[]},{"id":"s6","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"conjunto","action":"default","gesture":"explicar","target":"leme","events":[]},{"id":"s7","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"curiosidade","target":"trem","events":[]},{"id":"s8","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"descoberta","target":"helice","events":[]},{"id":"s9","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"cta","action":"default","gesture":"explicar","target":"hangar","events":[]}],"adapter":"native-library-v1","native":{"slug":"voo-por-dentro","channel_id":"6b731389-e4fc-5751-a4b8-6031a2e91878","name":"Voo por Dentro","namespace":"K.MPAviacaoV1","assignment_id":"C12-P1","actor_namespace":"K.MPCozyPilotoAeronauticoV1","environment_mode":"outdoor","registry_resource":"C12-P1","manuals":["/home/lpao/Desktop/Biblioteca-Visual-3D/Canais/C12-voo-por-dentro/P01-hangar-e-aviao-seccionado/canal/pecas/MP-AVIACAO-V1.md"],"runtime_files":[{"path":"/home/lpao/Desktop/maquina-preguica-3d/canal/pecas/mp-aviacao-v1.js","sha256":"35e11569c5195f3ee9992d8c6ec029664519a998c3d823f428252c48c9a2c617"}],"actor_runtime_files":[{"path":"/home/lpao/Desktop/maquina-preguica-3d/canal/pecas/mp-cozy-atores-nucleo-v1.js","sha256":"41df760d92d64918b02ca868be495729e7f37bde5c3840fd12e394f35bfa6314"},{"path":"/home/lpao/Desktop/maquina-preguica-3d/canal/pecas/mp-cozy-piloto-aeronautico-v1.js","sha256":"9a8b6cc1dfc40ddd51045180ad2fbec894a0738b03b2979a740450678a15e413"}],"status":"READY","targets":[{"id":"hangar","keys":["pecas","hangar"],"bounds":{"min":[-3.1500000953674316,-0.14000000029802323,-2.950000047683716],"max":[3.1500000953674316,3.950000000298023,2.950000047683716]},"name":""},{"id":"aviao","keys":["pecas","aviao"],"bounds":{"min":[-1.7929999986588954,0.002999994754791402,-1.7599999904632568],"max":[1.924999998807907,2.107500000447035,1.7599999904632568]},"name":""},{"id":"fuselagem","keys":["pecas","fuselagem"],"bounds":{"min":[-1.6299999713897706,0.9650000107288361,-0.3651999980211258],"max":[1.5899999982118607,1.7809999978542328,0.3651999980211258]},"name":""},{"id":"cabine","keys":["pecas","cabine"],"bounds":{"min":[-0.4900000017881393,1.077500001192093,-0.25],"max":[0.7060000003725291,1.5199999928474426,0.25]},"name":""},{"id":"asas","keys":["pecas","asas"],"bounds":{"min":[-0.7950000014901161,1.172700774750206,-1.7599999904632568],"max":[0.25999999046325684,1.4790000000521542,1.7599999904632568]},"name":""},{"id":"cauda","keys":["pecas","cauda"],"bounds":{"min":[-1.7929999986588954,1.3674999994039536,-0.8199999928474426],"max":[-1.2000000476837158,2.050000023841858,0.8199999928474426]},"name":""},{"id":"leme","keys":["pecas","leme"],"bounds":{"min":[-1.7929999986588954,1.519999997019768,-0.02500000037252903],"max":[-1.6730000013411044,1.9200000029802324,0.02500000037252903]},"name":""},{"id":"trem","keys":["pecas","trem"],"bounds":{"min":[-0.6254019600152969,0.002999994754791402,-0.8160000017285347],"max":[1.115401960015297,1.0060982486273664,0.830322040043854]},"name":""},{"id":"helice","keys":["pecas","helice"],"bounds":{"min":[1.545,0.5324999995529652,-0.12999999523162842],"max":[1.924999998807907,2.107500000447035,0.12999999523162842]},"name":""}],"model_keys":["g","versao","unidade","dimensoes","limites","ancoras","pecas","cameras","indicadores","atualizar","camera","aplicarIluminacao","dispose"],"actor_position":[3.9500000953674315,0,2.950000047683716],"gestures":["explicar","curiosidade","descoberta"],"width":6.300000190734863,"height":4.090000000596047,"depth":5.900000095367432,"floor_coverage":[{"point":[-2.433427220652656,-0.002999999701977174,6.032088164399319],"inside":true},{"point":[4.985771389704985,-0.002999999701976286,4.177288511810001],"inside":true},{"point":[0.7233264273224478,-0.002999999701977174,13.069786711480491],"inside":true},{"point":[5.512258663647441,-0.002999999701977174,11.872553652399183],"inside":true}],"errors":[]},"channelName":"voo-por-dentro","handle":"@teste","logo":null},T=window.THREE,C={},clamp=x=>Math.max(0,Math.min(1,x));
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
let model,detail,actor,tl,shots,poses,card,room,targets;
function named(id,obj){if(!obj?.isObject3D)throw Error('Invalid library binding '+id);C[id]=obj;K.nomear(id,obj);}
// Resource-specific bindings are reusable across all episodes about this family.
function ref(object,keys){for(const key of keys){if(['__proto__','constructor','prototype'].includes(String(key)))throw Error('Unsafe target path');object=object?.[key];}return object?.g||object;}
const adapters={
 'native-library-v1':{
  create(){const name=P.native.namespace.replace(/^K\./,'');if(typeof K[name]?.criar!=='function')throw Error('Native factory missing');const a=K[name].criar();const g=a.g||a.grupo||a.root;if(!g?.isObject3D||typeof a.atualizar!=='function')throw Error('Native contract changed');if(!g.parent)K.scene.add(g);return a;},
  bindings(a){const parts=Object.fromEntries(P.native.targets.map(t=>[t.id,ref(a,t.keys)]));for(const [id,g] of Object.entries(parts))named(id,g);const focus=[...new Set(P.shots.filter(s=>!['ator','cta'].includes(s.camera)).map(s=>parts[s.target]))];const root=a.g||a.grupo||a.root;return {mecanismo:focus[0]||root,conjunto:focus.length?focus:[root],rodas:focus,interior:focus,esquerda:focus[0]||root,direita:focus.at(-1)||root,targets:parts};},
  update(t){model.atualizar(t);}
 },
 'transmission-differential-v1':{
  create(){
   const a=K.MPTransmissaoV1.criar({marcha:'4',rpm:60,ambiente:true,mostrarGuias:false});
   if(P.detailed){
    detail=K.MPM02DiferenciaisV1.criarAberto({escala:4.8,posicao:[.55,1.54,-1.02],rotacaoY:Math.PI/2,rpm:60/3.4});K.scene.add(detail.g);
    a.pecas.diferencial.coroa.visible=false;a.pecas.diferencial.cesta.visible=false;a.pecas.diferencial.capa.visible=false;
   }
   return a;
  },
  bindings(a){const d=a.pecas;return {mecanismo:detail?.g||d.diferencial.g,rodas:[d.rodaEsquerda.g,d.rodaDireita.g],
   conjunto:[d.diferencial.g,d.rodaEsquerda.g,d.rodaDireita.g,detail?.g].filter(Boolean),
   interior:detail?[detail.pecas.planetariaDireita,detail.pecas.planetariaEsquerda,detail.pecas.satelite1,detail.pecas.satelite2]:[d.diferencial.cesta],
   esquerda:d.rodaEsquerda.g,direita:d.rodaDireita.g};},
  update(t,action){
   const motion=window.AutoShortsLibraryTiming.curveSchedule(shots,t),curve=motion.value;
   model.atualizar(t,{marcha:'4',rpm:60,embreagem:1,curva:curve,corte:action==='montado'?0:1,mostrarGuias:false});
   if(detail){
    const state=detail.atualizar(t,{rpm:60/3.4,modo:'manual',deltaRpm:t>1e-8?(60/3.4)*motion.integral/t:0,vista:action==='montado'?'montado':'corte',ocultar:action==='montado'?[]:['janelaTraseira']});
    // Wheels use exactly the same ideal output angles as the detailed mechanism.
    model.pecas.rodaEsquerda.g.rotation.x=state.thetaEsquerda;
    model.pecas.rodaDireita.g.rotation.x=state.thetaDireita;
   }
  }
 }
};
function montar(timeline){
 tl=timeline;if(!Number.isFinite(tl.total)||tl.total<60||tl.total>150||tl.frases.length!==P.shots.length)throw Error('Invalid cinematic timeline');
 const V=K.direcaoVisualV1;if(!V?.planPose||!K.ambienteSeguroV1)throw Error('Native cinematic/environment APIs unavailable');
 const adapter=adapters[P.adapter];if(!adapter)throw Error('Unknown trusted adapter');
 model=adapter.create();actor=P.native?K[P.native.actor_namespace.replace(/^K\./,'')].criar({posicao:P.native.actor_position}):K.MPCozyMecanicaManutencaoV1.criar({figurino:'oficina',posicao:[3.55,0,1.6],rotacaoY:-.18,escala:.97});K.scene.add(actor.g);
 named('personagem',actor.juntas.cabeca);const b=adapter.bindings(model);named('mecanismo',b.mecanismo);named('esquerda',b.esquerda);named('direita',b.direita);
 window.CENA.atoresNarrativos={protagonista:actor};
 window.CENA.espaco={version:1,pairs:[],supports:[]};
 room=K.ambienteSeguroV1.create({scene:K.scene,source:P.native?(model.g||model.grupo||model.root):model.pecas.ambiente.g,floor:P.native?.floor_keys?ref(model,P.native.floor_keys):undefined,actors:{protagonista:actor},subjects:b.conjunto,mode:P.native?.environment_mode||'workshop',padding:3,grid:false,sky:P.native?.environment_mode==='outdoor'?'day':'none'});
 window.CENA.environmentLayout=room;room.bind(window.CENA);
 shots=P.shots.map((s,i)=>{const f=tl.frases[i],st=i?f.inicio:0,end=tl.frases[i+1]?.inicio??tl.total;if(f.plano!==s.id)throw Error('Shot identity changed');
  const events=s.events.map(e=>{const matches=f.palavras.filter(w=>norm(w.texto)===norm(e.word));if(matches.length!==1)throw Error('Ambiguous cue '+e.word);
   return {...e,at:matches[0].inicio??matches[0].t??K.quando(e.word,f.inicio),label:K.etiqueta(e.label,'laranja')};});
  if(s.camera!=='cta'){
   const cue=f.palavras[Math.floor(f.palavras.length*.72)];
   const title=P.native?s.target.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ').toUpperCase():s.action==='curva'?'ROTAÇÕES DIFERENTES':s.action==='reta'?'ROTAÇÕES IGUAIS':'ENGRENAGENS LATERAIS';
   events.push({at:cue.inicio,label:K.etiqueta(title,'laranja')});events.sort((a,b)=>a.at-b.at);
  }
  return {...s,st,end,events};});
 const bounds=xs=>V.frameBounds(xs,{padding:[.06,.06,.06]}),head=new T.Box3(),body=new T.Box3();
 for(const gesture of new Set(P.shots.map(s=>s.gesture)))for(const t of [0,.7,1.4,2.1,2.8]){actor.atuar(gesture,t,{duracao:2.8,intensidade:.8});head.union(bounds([actor.juntas.cabeca]));body.union(bounds([actor.g]));}actor.restaurarPose();
 const portrait=body.clone();portrait.min.y=Math.max(body.min.y,head.min.y-.3);portrait.max.y=head.max.y+.04;portrait.min.x=head.min.x-.12;portrait.max.x=head.max.x+.12;portrait.min.z=head.min.z-.04;portrait.max.z=head.max.z+.04;
 targets={ator:portrait,cta:portrait,conjunto:bounds(b.conjunto),diferencial:bounds([b.mecanismo]),rodas:bounds(b.rodas),interior:bounds(b.interior)};
 if(b.targets){
  for(const id of Object.keys(b.targets))targets[id]=new T.Box3();
  const whole=new T.Box3();for(let i=0;i<=10;i++){adapter.update(tl.total*i/10,'default');
   for(const [id,g]of Object.entries(b.targets))targets[id].union(bounds([g]));
   whole.union(bounds(b.conjunto));}
  targets.conjunto=whole;adapter.update(0,'default');
 }

 poses=shots.map((s,index)=>{const person=['ator','cta'].includes(s.camera),wide=['conjunto','rodas'].includes(s.camera);
  const rect=s.camera==='cta'?(P.native?[.05,.43,.95,.65]:[.05,.48,.95,.84]):person?[.08,.18,.92,.66]:[.07,.23,.93,.65],tight=[rect[0]+.025,rect[1]+.015,rect[2]-.025,rect[3]-.015];
  const direction=P.native&&!person?(s.camera==='conjunto'?[index%2?.5:-.35,.4,1]:[index%2?.5:-.4,.25,1]):person?[.03,.03,1]:s.camera==='interior'?[(index%2?-.3:.3),.25,1]:s.camera==='rodas'?[.02,.12,1]:s.camera==='conjunto'?[.5,.48,1]:[.22,.3,1],fov=s.camera==='interior'?(index%2?34:39):wide?43:37;
  return {from:V.planPose(K.camera,[targets[P.native&&s.camera==='detalhe'?s.target:s.camera]],{direction,rect:tight,fov,maxDistance:250}),to:V.planPose(K.camera,[targets[P.native&&s.camera==='detalhe'?s.target:s.camera]],{direction,rect,fov,maxDistance:250})};});
 window.LOGO=P.logo||null;card=K.cartaoSeguir(P.handle||P.channelName);
 const cardElement=Array.from(K.palco.querySelectorAll('.seguir')).at(-1);
 if(P.handle&&cardElement){
  const title=document.createElement('div');title.textContent=P.channelName;
  title.style.cssText='font-size:30px;font-weight:800;color:#333;margin-top:18px';
  const name=cardElement.querySelector('.nome');name.style.marginTop='8px';
  cardElement.insertBefore(title,name);
 }

}
function cena(tc,t,cover=false){
 if(!shots)throw Error('Scene not initialized');
 const x=cover===true?0:Math.max(0,Math.min(tl.total,tc));let i=shots.findLastIndex(s=>x>=s.st);if(i<0)i=0;
 const s=shots[i],dt=x-s.st,d=s.end-s.st,p=poses[i],V=K.direcaoVisualV1;
 adapters[P.adapter].update(x,s.action);if(P.native){if(typeof model.aplicarIluminacao==='function')model.aplicarIluminacao();K.hemi.intensity=Math.max(.8,K.hemi.intensity);}else model.aplicarIluminacao({principal:3.4,preenchimento:2.2,recorte:1.5,ambiente:1.1});K.renderer.toneMappingExposure=1.15;
 const half=d*.5,second=dt>=half,cycle=half;actor.atuar(second?'explicar':s.gesture,dt-(second?half:0),{duracao:cycle,intensidade:.9});
 const trans=Math.min(2.5,d*.28);
 if(i&&dt<trans)V.transition(K.camera,poses[i-1].to,p.from,clamp(dt/trans));else V.transition(K.camera,p.from,p.to,clamp((dt-(i?trans:0))/Math.max(.1,d-(i?trans:0))));
 room.frame(K.camera);
 const events=s.events.filter(e=>x>=e.at),e=events.at(-1);
 if(!cover&&e)e.label.em({tela:[540,290]},x-e.at);
 if(!cover&&s.camera==='cta')card.em(Math.max(0,dt-1.2));
 window.AUTOSHORTS_LIBRARY_DEBUG={shot:s.id,camera:s.camera,action:s.action,time:x,outputs:model.indicadores?.()||model.estado?.()||{},floorCoverage:room.stats.floorCoverage};
}
window.CENA={montar,cena,capa:()=>cena(0,0,true),objetosNarrativos:C};
})();

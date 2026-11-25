/* Trusted reusable cinematic executor. All episode decisions are declarative. */
(function(){'use strict';
const P={"version":1,"title":"Ensaio de runtime","cover":"Teste de composi\u00e7\u00e3o","shots":[{"id":"s0","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"ator","action":"default","gesture":"explicar","target":"tanqueEntrada","events":[]},{"id":"s1","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"apontar","target":"bomba","events":[]},{"id":"s2","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"curiosidade","target":"homogeneizador","events":[]},{"id":"s3","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"conjunto","action":"default","gesture":"descoberta","target":"aquecedor","events":[]},{"id":"s4","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"explicar","target":"retencao","events":[]},{"id":"s5","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"apontar","target":"resfriador","events":[]},{"id":"s6","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"conjunto","action":"default","gesture":"curiosidade","target":"tanqueSaida","events":[]},{"id":"s7","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"descoberta","target":"tubulacoes","events":[]},{"id":"s8","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"detalhe","action":"default","gesture":"explicar","target":"indicadores","events":[]},{"id":"s9","text":"Observe como o movimento passa por este componente do sistema e chega ao pr\u00f3ximo conjunto, enquanto as partes trabalham juntas para realizar uma fun\u00e7\u00e3o importante.","camera":"cta","action":"default","gesture":"apontar","target":"tanqueEntrada","events":[]}],"adapter":"native-library-v1","native":{"slug":"prato-limpo","channel_id":"8e1686fc-99f5-5319-9e1d-ed2ae5093bc0","name":"Prato Limpo","namespace":"K.MPLeiteV1","assignment_id":"C14-P1","actor_namespace":"K.MPCozyTecnicoAlimentosV1","environment_mode":"workshop","registry_resource":"C14-P1","manuals":["/home/lpao/Desktop/Biblioteca-Visual-3D/Canais/C14-prato-limpo/P01-processamento-de-leite/canal/pecas/MP-LEITE-V1.md","/home/lpao/Desktop/Biblioteca-Visual-3D/Canais/C14-prato-limpo/P01-processamento-de-leite/canal/pecas/MP-PROCESSAMENTO-LEITE-V1.md"],"runtime_files":[{"path":"/home/lpao/Desktop/maquina-preguica-3d/canal/pecas/mp-leite-v1.js","sha256":"e43d4e869dd762c57eb0501dd017dfb6167a1dee2034ac1d990b795bc7fc1e63"},{"path":"/home/lpao/Desktop/maquina-preguica-3d/canal/pecas/mp-processamento-leite-v1.js","sha256":"e698bff362ce3a2710051ff078059c134af87b82ba1f67ebfff91da54a4201ad"}],"actor_runtime_files":[{"path":"/home/lpao/Desktop/maquina-preguica-3d/canal/pecas/mp-cozy-atores-nucleo-v1.js","sha256":"41df760d92d64918b02ca868be495729e7f37bde5c3840fd12e394f35bfa6314"},{"path":"/home/lpao/Desktop/maquina-preguica-3d/canal/pecas/mp-cozy-tecnico-alimentos-v1.js","sha256":"a8ed384416bda8c2c0c9dbe30dfd2fe04e0f3e37f002d4c48a843b295245930a"}],"status":"READY","targets":[{"id":"tanqueEntrada","keys":["pecas","tanqueEntrada"],"bounds":{"min":[-3.357000014781952,0.8919999982118607,-0.6370000147819519],"max":[-2.460000002682209,2.3819999998807906,0.1990000003799796]},"name":""},{"id":"bomba","keys":["pecas","bomba"],"bounds":{"min":[-2.239999998807907,0.9144999985098838,-0.059999993443489],"max":[-1.5469999980926512,1.6350000019073487,0.5149999994039536]},"name":""},{"id":"homogeneizador","keys":["pecas","homogeneizador"],"bounds":{"min":[-1.4250000131130218,0.8894999985098839,-0.14499998807907105],"max":[-0.5149999868869781,1.8620000014901161,0.6207975431084634]},"name":""},{"id":"aquecedor","keys":["pecas","aquecedor"],"bounds":{"min":[-0.00999998569488525,0.8955000005364419,-0.325],"max":[0.7699999856948853,2.0594999998509884,0.425]},"name":""},{"id":"retencao","keys":["pecas","retencao"],"bounds":{"min":[0.9049999916553497,1.485000010728836,-1.1449999988079071],"max":[1.5750000083446503,2.2799999952316283,-0.45500000119209294]},"name":""},{"id":"resfriador","keys":["pecas","resfriador"],"bounds":{"min":[1.5800000143051147,0.8955000005364419,-0.325],"max":[2.359999985694885,2.0594999998509884,0.425]},"name":""},{"id":"tanqueSaida","keys":["pecas","tanqueSaida"],"bounds":{"min":[2.460000002682209,0.8919999982118607,-0.6370000147819519],"max":[3.357000014781952,2.3819999998807906,0.1990000003799796]},"name":""},{"id":"tubulacoes","keys":["pecas","tubulacoes"],"bounds":{"min":[-2.51799999833107,1.3140000016689302,-0.8551612786948681],"max":[2.51799999833107,2.21799999833107,0.4151612786948681]},"name":""},{"id":"indicadores","keys":["pecas","indicadores"],"bounds":{"min":[-3.260000001192093,1.1099999985098838,1.3675000011920928],"max":[3.2400000011920924,1.310000001490116,1.4656407074332238]},"name":""}],"model_keys":["g","versao","unidade","dimensoes","modelo","limites","ancoras","pecas","cameras","aplicarIluminacao","atualizar","camera","indicadores","dispose"],"actor_position":[4.157000014781952,0,1.4656407074332238],"gestures":["explicar","apontar","curiosidade","descoberta"],"width":6.714000029563904,"height":1.4925000013709067,"depth":2.610640706241131,"floor_coverage":[{"point":[-2.0965823650712414,-0.002999999254940988,5.50006338029284],"inside":true},{"point":[4.362745863759436,-0.0029999992549418764,3.8852313230852467],"inside":true},{"point":[0.6517613605386163,-0.0029999992549418764,11.627248711023588],"inside":true},{"point":[4.821118026212259,-0.0029999992549418764,10.58490954460523],"inside":true}],"errors":[]},"channelName":"prato-limpo","handle":"@teste","logo":null},T=window.THREE,C={},clamp=x=>Math.max(0,Math.min(1,x));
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

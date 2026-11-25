/* Trusted reusable cinematic executor. All episode decisions are declarative. */
(function(){'use strict';
const P=__LIBRARY_PLAN__,T=window.THREE,C={},clamp=x=>Math.max(0,Math.min(1,x));
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
let model,detail,actor,tl,shots,poses,card,room,targets,expanded,focusAnchor,interior;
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

 const cameraKinds=new Set(['camera_push','camera_pull','camera_arc']);
 const cameraChoices=new Map((P.expandedEffects||[]).filter(e=>cameraKinds.has(e.kind)).map(e=>[e.shot_id,e.kind]));
 const projected=(camera,box)=>{camera.updateMatrixWorld(true);const points=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const q=new T.Vector3(x,y,z).project(camera);points.push(q.toArray());}return points;};
 const fits=(camera,box)=>projected(camera,box).every(q=>q.every(Number.isFinite)&&Math.abs(q[0])<=.97&&q[1]>=-.79&&q[1]<=.86&&q[2]>-1&&q[2]<1);
 window.AUTOSHORTS_DIRECTION_PLAN=[];
 poses=shots.map((s,index)=>{const person=['ator','cta'].includes(s.camera),wide=['conjunto','rodas'].includes(s.camera);
  const rect=s.camera==='cta'?(P.native?[.05,.43,.95,.65]:[.05,.48,.95,.84]):person?[.08,.18,.92,.66]:[.07,.23,.93,.65],tight=[rect[0]+.025,rect[1]+.015,rect[2]-.025,rect[3]-.015];
  const direction=P.interiorBindings?.some(b=>b.shot_id===s.id)?[.02,.25,1]:P.native&&!person?(s.camera==='conjunto'?[index%2?.5:-.35,.4,1]:[index%2?.5:-.4,.25,1]):person?[.03,.03,1]:s.camera==='interior'?[(index%2?-.3:.3),.25,1]:s.camera==='rodas'?[.02,.12,1]:s.camera==='conjunto'?[.5,.48,1]:[.22,.3,1],fov=s.camera==='interior'?(index%2?34:39):wide?43:37;
  const box=targets[P.native&&s.camera==='detalhe'?s.target:s.camera];
  const fit=(direction,rect)=>V.planPose(K.camera,[box],{direction,rect,fov,maxDistance:250});
  const baseline={from:fit(direction,tight),to:fit(direction,rect)};
  const kind=cameraChoices.get(s.id);if(!kind)return baseline;
  try{
   if(!P.native||!['detalhe','conjunto'].includes(s.camera)||s.end-s.st<4||!box?.isBox3||box.isEmpty())throw Error('Unsuitable camera shot');
   const loose=[.14,.27,.86,.61],close=[.07,.23,.93,.65],arcRect=[.10,.25,.90,.63];
   const turn=angle=>new T.Vector3(...direction).applyAxisAngle(new T.Vector3(0,1,0),angle*Math.PI/180).toArray();
   let chosen=kind==='camera_push'?{from:fit(direction,loose),to:fit(direction,close)}:kind==='camera_pull'?{from:fit(direction,close),to:fit(direction,loose)}:{from:fit(turn(-8),arcRect),to:fit(turn(8),arcRect)};
   const scratch=K.camera.clone();for(let j=0;j<=12;j++){V.transition(scratch,chosen.from,chosen.to,j/12);if(!fits(scratch,box))throw Error('Unsafe interpolated framing');}
   window.AUTOSHORTS_DIRECTION_PLAN.push({shot:s.id,kind,status:'APPLIED',start:s.st,end:s.end});return {...chosen,kind,box};
  }catch(err){window.AUTOSHORTS_DIRECTION_PLAN.push({shot:s.id,kind,status:'FALLBACK',reason:String(err.message)});return baseline;}
 });
 if(P.expandedEffects?.some(e=>e.kind==='focus')){
  if(!P.native||P.expandedEffects.filter(e=>e.kind==='focus').length!==1)throw Error('Candidate supports one admitted native focus cue');
  const e=P.expandedEffects.find(e=>e.kind==='focus');if(Object.keys(e).sort().join(',')!=='kind,shot_id,word'||e.kind!=='focus')throw Error('Unsupported effect');
  const s=shots.find(s=>s.id===e.shot_id);if(!s||s.camera!=='detalhe')throw Error('Focus requires an admitted detail shot');
  const f=tl.frases[shots.indexOf(s)],matches=f.palavras.filter(w=>norm(w.texto)===norm(e.word));
  window.AUTOSHORTS_CANDIDATE_WINDOWS=[];
  const cue=matches.length===1?matches[0].inicio:NaN;
  const at=Math.max(cue,s.st+Math.min(2.5,(s.end-s.st)*.28)+.1),end=Math.min(s.end-.12,at+2.8);
  const box=targets[s.target];
  // A missing/short optional cue or unusable geometry does not invalidate narration.
  if(Number.isFinite(at)&&Number.isFinite(end)&&end-at>=.25&&box?.isBox3&&!box.isEmpty()&&[...box.min.toArray(),...box.max.toArray()].every(v=>Number.isFinite(v)&&Math.abs(v)<9990)&&Math.max(...box.getSize(new T.Vector3()).toArray())>=.03){
   const arrow=K.AutoShortsEffectsCandidateV1.focus({shot:s.id,box,at,end});
   expanded=K.AutoShortsEffectsCandidateV1.bind({arrows:[arrow]});focusAnchor={target:s.target,tip:new T.Vector3(...arrow.keyframes[0].tip),origin:new T.Vector3(...arrow.keyframes[0].origin),at,end};
   window.AUTOSHORTS_CANDIDATE_WINDOWS=[{start:at,end,shot:s.id,target:s.target,kind:'focus'}];
  }
 }
 if(P.interiorBindings?.length)interior=window.AutoShortsInteriorV1.make(P.interiorBindings,shots,C);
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
 interior?.restore();adapters[P.adapter].update(x,s.action);if(P.native){if(typeof model.aplicarIluminacao==='function')model.aplicarIluminacao();K.hemi.intensity=Math.max(.8,K.hemi.intensity);}else model.aplicarIluminacao({principal:3.4,preenchimento:2.2,recorte:1.5,ambiente:1.1});K.renderer.toneMappingExposure=1.15;
 const half=d*.5,second=dt>=half,cycle=half;actor.atuar(second?'explicar':s.gesture,dt-(second?half:0),{duracao:cycle,intensidade:.9});
 const trans=Math.min(2.5,d*.28);
 if(i&&dt<trans)V.transition(K.camera,poses[i-1].to,p.from,clamp(dt/trans));else V.transition(K.camera,p.from,p.to,clamp((dt-(i?trans:0))/Math.max(.1,d-(i?trans:0))));
 room.frame(K.camera);interior?.apply(x,s.id,cover);
 window.AUTOSHORTS_DIRECTION_FRAME=null;
 if(p.kind&&!cover){
   K.camera.updateMatrixWorld(true);const q=[];
   for(const x0 of [p.box.min.x,p.box.max.x])for(const y0 of [p.box.min.y,p.box.max.y])for(const z0 of [p.box.min.z,p.box.max.z])q.push(new T.Vector3(x0,y0,z0).project(K.camera).toArray());
   window.AUTOSHORTS_DIRECTION_FRAME={shot:s.id,kind:p.kind,time:x,afterBlend:!i||dt>=trans,position:K.camera.position.toArray(),quaternion:K.camera.quaternion.toArray(),fov:K.camera.fov,fill:Math.max(...q.map(v=>v[0]))-Math.min(...q.map(v=>v[0])),safe:q.every(v=>v.every(Number.isFinite)&&Math.abs(v[0])<=.97&&v[1]>=-.79&&v[1]<=.86&&v[2]>-1&&v[2]<1)};
 }
 if(expanded){
   let show=!cover&&x>=focusAnchor.at&&x<focusAnchor.end;
   if(show){const live=new T.Box3().setFromObject(C[focusAnchor.target]);const tip=focusAnchor.tip;const size=live.getSize(new T.Vector3());const q=[tip,focusAnchor.origin].map(v=>v.clone().project(K.camera));
    show=!live.isEmpty()&&live.distanceToPoint(tip)<=Math.max(.04,.08*Math.max(size.x,size.y,size.z))&&q.every(v=>Math.abs(v.x)<.93&&v.y>-.75&&v.y<.85&&v.z>-1&&v.z<1);
    const obj=C[focusAnchor.target];for(let n=obj;n;n=n.parent)if(!n.visible)show=false;
   }
   window.AUTOSHORTS_CANDIDATE_EFFECTS=expanded.apply(show?x:0);
 }
 const events=s.events.filter(e=>x>=e.at),e=events.at(-1);
 if(!cover&&e)e.label.em({tela:[540,290]},x-e.at);
 if(!cover&&s.camera==='cta')card.em(Math.max(0,dt-1.2));
 window.AUTOSHORTS_LIBRARY_DEBUG={shot:s.id,camera:s.camera,action:s.action,time:x,outputs:model.indicadores?.()||model.estado?.()||{},floorCoverage:room.stats.floorCoverage};
}
window.CENA={montar,cena,capa:()=>cena(0,0,true),objetosNarrativos:C};
})();

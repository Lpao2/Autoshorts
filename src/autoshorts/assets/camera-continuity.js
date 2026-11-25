// Future episodes: smooth state-to-state camera moves, deterministic under random seek.
(function(root){
'use strict';
function closingTail(timeline,index){
 const script=timeline.roteiro,phrases=timeline.frases,c=script?.cauda,f=phrases?.[index];
 if(!script||!Array.isArray(script.frases)||!Array.isArray(phrases)||index<1||index!==script.frases.length||phrases.length!==index+1||!c||!f)return false;
 return [c.segundos,f.inicio,f.fim,timeline.total].every(n=>typeof n==='number'&&Number.isFinite(n))&&
  c.segundos>=0&&c.segundos<=5&&f.inicio>=phrases[index-1].fim&&
  Math.abs(f.fim-timeline.total)<=1e-6&&Math.abs(f.fim-f.inicio-c.segundos)<=1e-6&&
  f.plano===c.plano&&f.texto===''&&Array.isArray(f.palavras)&&f.palavras.length===0;
}
function createAPI(T){
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const categories=['tempo_local','revelacao_oculta','comparacao_incompativel','trajeto_obstruido'];
 function pose(camera){camera.updateMatrixWorld(true);return {position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,near:camera.near,far:camera.far};}
 function plan(timeline,editing={}){
  const allPhrases=timeline.frases||[],total=timeline.total;
  const phrases=Array.isArray(allPhrases)?allPhrases.filter((f,i)=>!(closingTail(timeline,i)&&Math.abs(f.fim-f.inicio)<=1e-6)):allPhrases;
  if(!Array.isArray(phrases)||!finite(total)||total<=0)throw Error('Invalid camera timeline');
  const approved=[],converted=[],issues=[];
  if(!Array.isArray(editing.cuts||[]))throw Error('Camera cuts must be an array');
  if(phrases.some((f,i)=>!finite(f.inicio)||f.inicio<0||f.inicio>=total||(i&&f.inicio<=phrases[i-1].inicio)))throw Error('Camera phrase times must be sorted');
  for(const c of editing.cuts||[]){
   if(!finite(c.time)||c.time<=0||c.time>=total){issues.push({kind:'camera_cut_contract',detail:'Cut time outside timeline'});continue;}
   if(c.kind==='strategic'&&categories.includes(c.category)&&typeof c.reason==='string'&&c.reason.trim().length>=20){
    if(approved.some(a=>Math.abs(a.time-c.time)<1e-5)){issues.push({kind:'camera_cut_contract',detail:'Ambiguous duplicate cut'});continue;}
    approved.push({time:c.time,kind:'strategic',category:c.category,reason:c.reason});
   }else converted.push({time:c.time,reason:c.reason||'',correction:'smooth_transition'});
  }
  approved.sort((a,b)=>a.time-b.time);
  const anchored=timeline.roteiro?.direcaoVisual?.cameraPath==='shot-anchors-v1';
  const groups=[];
  if(anchored){
   for(const f of phrases){
    const shot=editing.plans?.[f.plano]?.shot||f.plano;
    const last=groups[groups.length-1];
    if(!last||last.shot!==shot)groups.push({shot,start:f.inicio,end:total});
   }
   groups.forEach((g,i)=>{g.end=groups[i+1]?.start??total;});
   // A justified cut inside a shot still partitions its trajectory.
   for(const c of approved){
    const g=groups.find(g=>c.time>g.start+1e-5&&c.time<g.end);
    if(g&&!groups.some(x=>Math.abs(x.start-c.time)<1e-5)){const end=g.end;g.end=c.time;groups.push({shot:g.shot,start:c.time,end});}
   }
   groups.sort((a,b)=>a.start-b.start);
   groups.forEach((g,i)=>{g.end=groups[i+1]?.start??total;});
  }
  const times=[...(anchored?groups.slice(1).map(g=>g.start):phrases.slice(1).map(f=>f.inicio)),...approved.map(c=>c.time),...converted.map(c=>c.time)]
    .filter(finite).filter(t=>t>0&&t<total).sort((a,b)=>a-b).filter((t,i,a)=>i===0||t-a[i-1]>1e-5);
  const segments=times.map((at,i)=>{
   const cut=approved.find(c=>Math.abs(c.time-at)<1e-5);
   if(cut)return {at,mode:'cut',time:cut.time,category:cut.category,reason:cut.reason};
   const half=Math.min(anchored?1.2:.6,(at-(times[i-1]??0))*.35,((times[i+1]??total)-at)*.35);
   if(half<.12)issues.push({kind:'camera_transition_contract',detail:'Insufficient time for a smooth camera move',at});
   return {at,mode:'smooth',start:at-half,end:at+half};
  });
  const plans={};
  for(const f of phrases){
   if(plans[f.plano]&&closingTail(timeline,allPhrases.indexOf(f)))continue;
   const cutsBefore=approved.filter(c=>c.time<=f.inicio+1e-5).length;
   const requested=editing.plans?.[f.plano]||{};
   const spec=(timeline.roteiro?.frases||[]).find(p=>p.plano===f.plano)||f;
   const hold=requested.hold===true||spec.hold===true;
   const intent=requested.intent||spec.camera?.intent;
   const reason=requested.reason||spec.camera?.reason;
   plans[f.plano]={hold,shot:anchored?'anchor_'+groups.findIndex(g=>f.inicio>=g.start&&f.inicio<g.end):'continuous_'+cutsBefore,
    intent:approved.some(c=>Math.abs(c.time-f.inicio)<1e-5)?'corte':hold?'manter':['manter','continuar','aproximar'].includes(intent)?intent:'aproximar',
    reason:typeof reason==='string'&&reason.trim().length>=20?reason:'A câmera acompanha a mudança de estado mantendo a orientação espacial.'};
  }
  return {version:1,anchored,groups,segments,approved_cuts:approved,converted_cuts:converted,issues,effective_editing:{version:1,plans,cuts:approved}};
 }
 function mix(a,b,u){
  const t=Math.max(0,Math.min(1,u)),e=t*t*t*(t*(t*6-15)+10);
  return {position:new T.Vector3(...a.position).lerp(new T.Vector3(...b.position),e).toArray(),
   quaternion:new T.Quaternion(...a.quaternion).slerp(new T.Quaternion(...b.quaternion),e).toArray(),
   fov:a.fov+(b.fov-a.fov)*e,near:Math.min(a.near,b.near),far:Math.max(a.far,b.far)};
 }
 function trajectory(plan,time){
  const g=plan.groups.find(g=>time>=g.start&&time<g.end)||plan.groups[plan.groups.length-1];
  return g?mix(g.from,g.to,(time-g.start)/(g.end-g.start)):null;
 }
 function active(plan,time){return plan.segments.find(s=>s.mode==='smooth'&&time>=s.start&&time<=s.end);}
 return Object.freeze({version:1,categories,pose,plan,active,mix,trajectory,closingTail});
}
if(typeof module!=='undefined')module.exports={createAPI,closingTail};
if(root.K&&root.THREE){
 const K=root.K,A=createAPI(root.THREE),raw=K.quadro,prepare=K.preparar;
 const blocks=K.blocos;
 if(typeof blocks==='function')K.blocos=function(timeline,...args){
  const last=timeline.frases?.length-1,f=timeline.frases?.[last];
  // A zero-second closing marker has no screen time. Passing it to the legacy
  // block helper would produce 0/0 progress and poison camera/animation poses.
  if(f&&closingTail(timeline,last)&&Math.abs(f.fim-f.inicio)<=1e-6)
   return blocks.call(this,{...timeline,frases:timeline.frases.slice(0,-1)},...args);
  return blocks.call(this,timeline,...args);
 };
 let cache=null,sampling=false;
 const stats={issues:[],precompute_frames:0,plan:null};
 K.cameraContinuityV1=Object.freeze({...A,stats});
 K.preparar=function(...args){cache=null;stats.issues=[];stats.precompute_frames=0;stats.plan=null;return prepare.apply(this,args);};
 K.quadro=function(time,...args){
  if(K.tl?.roteiro?.direcaoVisual?.transitions!=='continuous-v1'||sampling)return raw.call(this,time,...args);
  const V=K.direcaoVisualV1;
  if(!V)throw Error('Continuous camera needs visual direction extension');
  if(!cache){
   const planned=A.plan(K.tl,root.CENA?.cameraEditing||{});
   cache=planned;stats.plan=planned;stats.issues=planned.issues.slice();
   const draw=K.render;sampling=true;K.render=function(){};
   try{
    for(const g of cache.groups){
     raw.call(this,g.start);g.from=A.pose(K.camera);stats.precompute_frames++;
     raw.call(this,Math.max(g.start,g.end-1e-4));g.to=A.pose(K.camera);stats.precompute_frames++;
    }
    for(const segment of cache.segments){
     if(segment.mode!=='smooth')continue;
     if(cache.anchored){segment.from=A.trajectory(cache,segment.start);segment.to=A.trajectory(cache,segment.end);}
     else{
      raw.call(this,segment.start);segment.from=A.pose(K.camera);stats.precompute_frames++;
      raw.call(this,segment.end);segment.to=A.pose(K.camera);stats.precompute_frames++;
     }
    }
   }catch(e){stats.issues.push({kind:'camera_transition_contract',detail:e.message});throw e;}
   finally{K.render=draw;sampling=false;}
  }
  const draw=K.render;
  K.render=function(...renderArgs){
   const segment=A.active(cache,time);
   if(cache.anchored&&!segment){
    const target=A.trajectory(cache,time);
    if(target)V.transition(K.camera,target,target,0);
   }
   if(segment){
    if(K.dividida)throw Error('Continuous camera does not support split-screen camera changes');
    V.transition(K.camera,segment.from,segment.to,(time-segment.start)/(segment.end-segment.start));
   }
   return draw.apply(this,renderArgs);
  };
  try{return raw.call(this,time,...args);}finally{K.render=draw;}
 };
}
})(typeof window==='undefined'?globalThis:window);

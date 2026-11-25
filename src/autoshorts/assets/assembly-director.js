// Approved guided-construction standard; no change to vendor engine or legacy scenes.
(function(root){'use strict';
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function compile(spec,tl){
 if(!spec||spec.version!==1)throw Error('Invalid assembly version');
 const ids=new Set(),objects=new Set(),result=[];
 const final=tl.roteiro?.frases?.at(-1)?.plano;
 for(const c of spec.components){
  if(ids.has(c.id)||objects.has(c.object_id))throw Error('Duplicate assembly component/object');
  const phrase=tl.frases.find(p=>p.plano===c.cue.plan);
  const hits=phrase?.palavras.filter(w=>normal(w.texto)===normal(c.cue.word));
  const cue=hits?.[c.cue.occurrence||0],duration=c.duration;
  if(!cue||!finite(cue.inicio)||!finite(duration)||duration<=0||duration>3||phrase.plano===final)throw Error('Missing/invalid measured installation cue');
  if(cue.inicio+duration>phrase.fim+.15)throw Error('Installation extends past its spoken scene: '+c.id);
  if(!Array.isArray(c.offset)||c.offset.length!==3||!c.offset.every(finite))throw Error('Invalid installation offset');
  for(const d of c.dependencies){const dep=result.find(p=>p.id===d);if(!dep||dep.end>cue.inicio+1e-6)throw Error('Uninstalled assembly dependency: '+d+' -> '+c.id);}
  result.push({...c,start:cue.inicio,end:cue.inicio+duration});ids.add(c.id);objects.add(c.object_id);
 }
 const beat=spec.narrativeBeat;
 if(beat?.kind==='contrast_rewind'){
  const part=result.find(p=>p.id===beat.missing_component),trial=tl.frases.find(p=>p.plano===beat.trial_plan);
  const event=tl.roteiro.rewindDirector?.events.find(e=>e.id===beat.rewind_event_id);
  const rewindPhrase=event&&tl.frases.find(p=>p.plano===event.at.plano);
  const rewindCue=rewindPhrase?.palavras.filter(w=>normal(w.texto)===normal(event.at.word))[event.at.occurrence||0];
  if(!part||!trial||!rewindCue||part.start<rewindCue.inicio+event.duration||trial.inicio>=part.start)throw Error('Contrast solution must be installed after its real rewind');
 }
 return result;
}
function create(T,spec,tl,objects){
 const rows=compile(spec,tl).map(c=>{
  const object=objects[c.object_id];
  if(!object?.isObject3D||object.isScene)throw Error('Assembly object absent: '+c.object_id);
  object.updateWorldMatrix(true,true);
  return {...c,object,base:object.position.clone(),offset:new T.Vector3(...c.offset),finalBounds:new T.Box3().setFromObject(object)};
 });
 if(spec.system_object_id){
  const system=objects[spec.system_object_id];if(!system?.isObject3D||system.isScene)throw Error('Missing complete assembly mechanism root');
  const covered=new Set();for(const r of rows){let belongs=false;for(let p=r.object;p;p=p.parent)if(p===system)belongs=true;if(!belongs)throw Error('Assembly component outside declared mechanism: '+r.id);r.object.traverse(o=>{if(o.isMesh)covered.add(o);});}
  const omitted=[];system.traverse(o=>{if(o.isMesh&&!covered.has(o))omitted.push(o.name||o.type);});
  if(omitted.length)throw Error('Ready-made mechanism geometry omitted from construction: '+omitted.slice(0,8).join(', '));
 }
 for(const a of rows)for(const b of rows)if(a!==b){for(let p=a.object.parent;p;p=p.parent)if(p===b.object)throw Error('Assembly components cannot contain one another');}
 function apply(t){
  if(!finite(t)||t<0)throw Error('Assembly uses nonnegative absolute time');
  for(const r of rows){const p=Math.max(0,Math.min(1,(t-r.start)/r.duration)),u=p*p*(3-2*p);r.object.visible=t>=r.start;r.object.position.copy(r.base).addScaledVector(r.offset,1-u);}
 }
 const row=id=>{const r=rows.find(r=>r.id===id);if(!r)throw Error('Unknown assembly component '+id);return r;};
 function bounds(id){const r=row(id);r.object.updateWorldMatrix(true,true);const box=r.finalBounds.clone();const shift=r.offset.clone().transformDirection(r.object.parent?.matrixWorld||new T.Matrix4());
  // Parent scale/rotation must be applied as a vector, without translation.
  if(r.object.parent){const m=r.object.parent.matrixWorld.elements,x=r.offset.x,y=r.offset.y,z=r.offset.z;shift.set(m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z);}else shift.copy(r.offset);
  return box.clone().union(box.clone().translate(shift));
 }
 return {version:1,spec,rows,apply,systemRoot:spec.system_object_id?objects[spec.system_object_id]:null,THREE:T,
 expected:(objectId,t)=>{const r=rows.find(r=>r.object_id===objectId);return !r||t>=r.start;},
 pendingSupport:(object,t)=>{for(let p=object;p;p=p.parent){const r=rows.find(r=>r.object===p);if(r)return t<r.end;}return false;},
 ready:(id,t)=>t>=row(id).end,elapsed:(id,t)=>Math.max(0,t-row(id).end),bounds};
}

// Conservative and independent scene-graph check. This does NOT prove semantic
// completeness; it rejects obvious unassembled geometry occupying the build.
function inspectScope(T,system,rows,scene,actorRoots=[]){
 const issue=(reason)=>({kind:'assembly_scope_unverified',reason});
 if(!system?.isObject3D||!scene?.isScene||!T?.Box3)
  return {status:'inconclusive',issues:[issue('No independent world-scene scope')],candidates:[]};
 function belongs(obj,ancestor){for(let p=obj;p;p=p.parent)if(p===ancestor)return true;return false;}
 if(!belongs(system,scene))
  return {status:'inconclusive',issues:[issue('System root is detached from scene')],candidates:[]};
 scene.updateWorldMatrix(true,true);
 const core=new T.Box3();
 for(const r of rows)core.union(r.finalBounds);
 const size=new T.Vector3();
 const volume=b=>{b.getSize(size);return Math.max(0,size.x)*Math.max(0,size.y)*Math.max(0,size.z);};
 const coreVolume=volume(core);
 if(core.isEmpty()||!Number.isFinite(coreVolume)||coreVolume<1e-9)
  return {status:'inconclusive',issues:[issue('Cannot measure final assembly bounds')],candidates:[]};
 const actors=actorRoots.filter(v=>v?.isObject3D);
 const candidates=[],issues=[];
 scene.traverse(mesh=>{
  if(!mesh.isMesh||belongs(mesh,system)||actors.some(a=>belongs(mesh,a)))return;
  // Only objects actually present at inspection time can hide a ready machine.
  for(let p=mesh;p;p=p.parent)if(!p.visible)return;
  const box=new T.Box3().setFromObject(mesh);
  if(box.isEmpty())return;
  const exteriorVolume=volume(box);
  if(!Number.isFinite(exteriorVolume)||exteriorVolume<1e-9)return;
  const overlap=box.clone().intersect(core),intersectionVolume=volume(overlap);
  const ratio=intersectionVolume/Math.min(coreVolume,exteriorVolume);
  if(ratio<.1)return;
  const record={name:mesh.name||mesh.type,uuid:mesh.uuid,
   overlap_fraction:Number(ratio.toFixed(4)),volume_ratio:Number((exteriorVolume/coreVolume).toFixed(4))};
  if(candidates.length<40)candidates.push(record);
  if(ratio>=.66&&exteriorVolume>=coreVolume*.25)
   issues.push({kind:'assembly_scope_unverified',reason:'visible_external_geometry_overlaps_mechanism',...record});
 });
 return {status:issues.length?'inconclusive':'no_obvious_external_geometry',
   issues,candidates,scanned_scene:true};
}

// A causal check samples real scene state at absolute times; declarations are
// not proof. Inconclusive checks block approval, rather than silently passing.
function inspectCausality(K,api){
 const spec=api.spec||{},issues=[],records=[];
 if(!['machine','circuit'].includes(spec.subject)||spec.mode!=='construction')
  return {status:'not_applicable',issues,records};
 const checks=spec.causalChecks;
 if(!Array.isArray(checks)||checks.length<1)
  return {status:'unverified',issues:[{kind:'assembly_causality_unverified',reason:'no_causal_checks'}],records};
 const T=api.THREE, rows=api.rows, duration=Number(K.tl?.total)||0;
 const findRow=id=>rows.find(r=>r.id===id);
 const belongs=(o,a)=>{for(let p=o;p;p=p.parent)if(p===a)return true;return false;};
 function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
 const times=(a,b)=>[0,.17,.42,.68,.87,1].map(p=>Number((a+(b-a)*p).toFixed(4)));
 function snapshot(o,kind){
  if(!visible(o))return null;
  if(kind==='rotation'){const q=o.quaternion;return [q.x,q.y,q.z,q.w];}
  if(kind==='position')return o.position.toArray();
  if(kind==='scale')return o.scale.toArray();
  if(kind==='material_color'){
   const mat=Array.isArray(o.material)?o.material[0]:o.material;
   if(!mat?.color)return null;return [mat.color.r,mat.color.g,mat.color.b];
  }
  return null;
 }
 function delta(a,b,kind){
  if(kind==='rotation'){
   const dot=Math.min(1,Math.abs(a.reduce((v,x,i)=>v+x*b[i],0)));
   return 2*Math.acos(dot);
  }
  return Math.hypot(...a.map((v,i)=>v-b[i]));
 }
 function readWindow(o,kind,a,b){
  const snapshots=[];
  for(const t of times(a,b)){
   K.quadro(t);
   snapshots.push({t,value:snapshot(o,kind)});
  }
  if(snapshots.some(x=>!x.value))return {ok:false,samples:snapshots};
  const origin=snapshots[0].value;
  return {ok:true,amount:Math.max(0,...snapshots.map(x=>delta(origin,x.value,kind))),samples:snapshots.map(x=>x.t)};
 }
 try{
  for(const c of checks){
   const obj=(typeof window!=='undefined'?window.CENA?.objetosNarrativos:null)?.[c.object_id];
   const needs=(c.requires||[]).map(findRow),kind=c.observable;
   if(!obj?.isObject3D||needs.length===0||needs.some(r=>!r)||
      !['rotation','position','scale','material_color'].includes(kind)){
    issues.push({kind:'assembly_causality_unverified',check:c.id,reason:'invalid_or_unresolved_observable'});continue;
   }
   const visibleAfter=Math.max(0,...rows.filter(r=>belongs(obj,r.object)).map(r=>r.end));
   const requiredAt=Math.max(...needs.map(r=>r.end));
   const first=Math.max(.05,visibleAfter+.08);
   const beforeEnd=requiredAt-.04;
   const afterStart=requiredAt+.08;
   const afterEnd=duration-.04;
   if(beforeEnd-first<.35||afterEnd-afterStart<.35){
    issues.push({kind:'assembly_causality_unverified',check:c.id,reason:'no_observable_time_window',before_window:[first,beforeEnd],after_window:[afterStart,afterEnd]});continue;
   }
   const pre=readWindow(obj,kind,first,beforeEnd);
   const post=readWindow(obj,kind,afterStart,afterEnd);
   const tolerance=kind==='rotation'?.035:.018;
   const effect=kind==='rotation'?.10:.05;
   records.push({check:c.id,object_id:c.object_id,observable:kind,requires:c.requires,
    before:pre.ok?{window:[first,beforeEnd],max_delta:pre.amount,samples:pre.samples}:{reason:'object_not_visible_or_not_measurable'},
    after:post.ok?{window:[afterStart,afterEnd],max_delta:post.amount,samples:post.samples}:{reason:'object_not_visible_or_not_measurable'}});
   if(!pre.ok||!post.ok){
    issues.push({kind:'assembly_causality_unverified',check:c.id,reason:'observable_unavailable'});continue;
   }
   if(pre.amount>tolerance)
    issues.push({kind:'assembly_operation_before_dependency',check:c.id,observed:pre.amount,allowed:tolerance,dependency:c.requires});
   if(post.amount<effect)
    issues.push({kind:'assembly_operation_not_demonstrated',check:c.id,observed:post.amount,required:effect});
  }
 }finally{K.quadro(0);}
 return {status:issues.length?'failed':'verified',issues,records};
}

function audit(K,api){
 const issues=[],records=[];
 for(const r of api.rows){
  for(const t of [Math.max(0,r.start-.02),r.start+r.duration*.5,r.end+.02]){
   K.quadro(t);r.object.updateWorldMatrix(true,true);
   const u=Math.max(0,Math.min(1,(t-r.start)/r.duration)),p=u*u*(3-2*u),expected=r.base.clone().addScaledVector(r.offset,1-p);
   let shown=true;for(let o=r.object;o;o=o.parent)if(!o.visible)shown=false;
   const error=r.object.position.distanceTo(expected),want=t>=r.start;
   if(shown!==want||error>1e-5)issues.push({kind:'assembly_state_mismatch',part:r.id,time:t,shown,want,error});
   if(shown){const frustum=new root.THREE.Frustum().setFromProjectionMatrix(new root.THREE.Matrix4().multiplyMatrices(K.camera.projectionMatrix,K.camera.matrixWorldInverse));if(!frustum.intersectsBox(new root.THREE.Box3().setFromObject(r.object)))issues.push({kind:'assembly_installation_offscreen',part:r.id,time:t});}
   records.push({part:r.id,time:t,visible:shown,position_error:error});
  }
  for(const f of K.tl.frases.filter(f=>f.inicio>r.end&&f.inicio<K.tl.total)){
   K.quadro(f.inicio+.01);let shown=true;for(let o=r.object;o;o=o.parent)if(!o.visible)shown=false;
   if(!shown||r.object.position.distanceTo(r.base)>1e-5)issues.push({kind:'assembly_persistence',part:r.id,time:f.inicio});
  }
 }
 let scope={status:'not_applicable',issues:[],candidates:[]};
 if(api.systemRoot){
  const actorRoots=[...Object.values((typeof window!=='undefined'?window.CENA?.atoresNarrativos:null)||{}).map(v=>v?.g||v),
   ...(K.bonecos||[]).map(v=>v?.g||v)];
  // Scene scope is time dependent. At t=0 a ready body can be hidden and appear later.
  // Sample meaningful narrative and installation checkpoints (not every rendered frame).
  const duration=Number.isFinite(K.tl?.total)?K.tl.total:Math.max(0,...(K.tl?.frases||[]).map(f=>f.fim||0));
  const times=new Set();
  function addTime(t){if(Number.isFinite(t)&&t>=0&&t<=duration+.02)times.add(Number(Math.min(duration,t).toFixed(3)));}
  addTime(0);addTime(Math.max(0,duration-.02));
  for(const r of api.rows){addTime(r.start-.02);addTime(r.start+r.duration*.5);addTime(r.end+.02);}
  for(const f of K.tl?.frases||[]){
   if(!Number.isFinite(f.inicio)||!Number.isFinite(f.fim)||f.fim<=f.inicio)continue;
   addTime(f.inicio+.03);addTime((f.inicio+f.fim)*.5);addTime(f.fim-.03);
  }
  const timeline=[...times].sort((a,b)=>a-b);
  const seen=new Map(),samples=[],candidates=[];
  let inconclusive=false;
  try {
   for(const t of timeline){
    K.quadro(t);
    const one=inspectScope(api.THREE,api.systemRoot,api.rows,K.scene,actorRoots);
    samples.push({time:t,status:one.status,issue_count:one.issues.length,candidate_count:one.candidates.length});
    if(one.status==='inconclusive')inconclusive=true;
    for(const v of one.candidates)if(candidates.length<40)
     candidates.push({...v,time:t});
    for(const v of one.issues){
     const key=[v.kind,v.reason,v.uuid||''].join('|');
     if(!seen.has(key))seen.set(key,{...v,first_time:t,last_time:t,observations:1});
     else {const item=seen.get(key);item.last_time=t;item.observations++;}
    }
   }
  } finally {K.quadro(0);}
  scope={status:inconclusive?'inconclusive':'no_obvious_external_geometry',
   issues:[...seen.values()],candidates,samples,sample_count:samples.length,
   scanned_scene:true,coverage:'sampled_checkpoints'};
  issues.push(...scope.issues);
 }
 const causal=inspectCausality(K,api);
 issues.push(...causal.issues);
 return {required:true,passed:!issues.length,issues,records,scope,causal};
}
const api={compile,create,audit,inspectScope};if(typeof module!=='undefined')module.exports=api;
if(root.K&&root.THREE){
 const K=root.K;let owner=null,timeline=null,current=null;
 function mount(){
  if(!K.tl?.roteiro?.montagemGuiada)return null;
  if(owner!==root.CENA||timeline!==K.tl){current=create(root.THREE,K.tl.roteiro.montagemGuiada,K.tl,root.CENA.objetosNarrativos||{});owner=root.CENA;timeline=K.tl;root.CENA.montagemGuidada=current;}
  return current;
 }
 K.montagemGuiadaV1={...api,mount};
 const render=K.render;
 K.render=function(...args){const a=mount();if(a)a.apply(K.tc);return render.apply(this,args);};
}
})(typeof window==='undefined'?globalThis:window);

// Reuse documented actor gestures on an absolute speech timeline; never invent IK/contact.
(function(root){
'use strict';
function createAPI(T,policyFor=()=>null){
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const stats={contractAdjustments:[]};
 function sample(actors,camera){
  const values={};camera.updateMatrixWorld(true);
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const [id,actor]of Object.entries(actors)){
   const g=actor?.g||actor;if(!g?.isObject3D)continue;
   let visible=true,attached=false;for(let p=g;p;p=p.parent){if(!p.visible)visible=false;if(p.isScene)attached=true;}
   if(!attached||!visible||!frustum.intersectsBox(new T.Box3().setFromObject(g)))continue;
   const joints=Object.entries(actor.juntas||{}).filter(([key])=>/^(torso|ombro|cotovelo|punho)/i.test(key));
   if(actor.bracos)actor.bracos.forEach((b,i)=>{joints.push(['ombro'+i,b.ombro],['cotovelo'+i,b.cotovelo]);});
   if(actor.corpo)joints.push(['torso',actor.corpo]);
   // Nonhuman rigs expose different, sometimes nested joints. Only their own rig counts.
   if(!joints.length){
    const visited=new Set();
    function collect(value,key,depth){
     if(!value||typeof value!=='object'||visited.has(value)||depth>6)return;visited.add(value);
     if(value.isObject3D){let p=value;while(p&&p!==g)p=p.parent;if(p===g&&value!==g)joints.push([key,value]);return;}
     for(const [name,part]of Object.entries(value))collect(part,key+'/'+name,depth+1);
    }
    collect(actor.juntas,'juntas',0);
   }
   if(!joints.length)g.traverse(o=>{if(o.isGroup&&/ombro|cotovelo|punho|rig-torso/i.test(o.name))joints.push([o.name,o]);});
   for(const [key,joint]of joints)if(joint?.isObject3D)values[id+'/'+key]=joint.quaternion.toArray();
  }
  return values;
 }
 function audienceFacing(actors,camera){
  camera.updateMatrixWorld(true);const result=[];
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const [id,actor]of Object.entries(actors||{})){
   const g=actor?.g;if(!g?.isObject3D||!actor.capacidades?.includes('apontar')||!actor.capacidades?.includes('explicar'))continue;
   let visible=true,attached=false;for(let p=g;p;p=p.parent){if(!p.visible)visible=false;if(p.isScene)attached=true;}
   if(!visible||!attached||!frustum.intersectsBox(new T.Box3().setFromObject(g)))continue;
   const toCamera=camera.getWorldPosition(new T.Vector3()).sub(g.getWorldPosition(new T.Vector3()));toCamera.y=0;
   const forward=new T.Vector3(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()));forward.y=0;
   const cosine=toCamera.normalize().dot(forward.normalize());
   result.push({id,cosine,front_or_three_quarter:cosine>.1});
  }
  return result;
 }
 function evidence(samples,threshold=.04){
  const first={},deltas={};
  for(const sample of samples)for(const [key,q]of Object.entries(sample)){
   if(!Array.isArray(q)||q.length!==4||!q.every(finite))throw Error('Invalid articulation sample');
   if(!first[key])first[key]=new T.Quaternion(...q);
   deltas[key]=Math.max(deltas[key]||0,first[key].angleTo(new T.Quaternion(...q)));
  }
  const maximum=Math.max(0,...Object.values(deltas));
  return {measured_joints:Object.keys(deltas).length,max_angle_radians:maximum,passed:maximum>=threshold};
 }
 function create({actor,beats,idle={action:'repouso',intensity:0},maxIntensity=.85,facing='auto-directional',presentationTarget}){
  if(!actor?.g?.isObject3D||typeof actor.atuar!=='function'||typeof actor.restaurarPose!=='function'||!Array.isArray(actor.capacidades))throw Error('A compatible documented actor controller is required');
  if(!Array.isArray(beats)||!finite(maxIntensity)||maxIntensity<=0||maxIntensity>1)throw Error('Invalid acting track');
  const supports=new Set(actor.capacidades),ids=new Set(),adjustments=[];
  if(!['auto-directional','preserve'].includes(facing))throw Error('Invalid acting facing policy');
  const ordered=beats.map(b=>{
   if(typeof b.id!=='string'||!b.id||ids.has(b.id))throw Error('Unique acting beat IDs required');ids.add(b.id);
   if(!finite(b.start)||b.start<0||!finite(b.duration)||b.duration<.35||b.duration>12)throw Error('Invalid acting beat time: '+b.id+' start='+b.start+' duration='+b.duration);
   if(!supports.has(b.action))throw Error('Unsupported actor action: '+b.action);
   const intensity=b.intensity??.65;
   if(!finite(intensity)||intensity<0||intensity>maxIntensity)throw Error('Acting intensity exceeds declared limit');
   if(b.targetMode && !['actual','direction'].includes(b.targetMode))throw Error('Invalid acting target mode');
   if(b.action==='apontar'&&b.target!==undefined&&!b.targetMode){
    adjustments.push({beat:b.id,kind:'directional_pointing_default'});
    b={...b,targetMode:'direction'};
   }
   if(b.targetMode==='direction'&&b.action!=='apontar'){
    if(!['curiosidade','observar','descoberta','explicar','localizar_defeito'].includes(b.action))throw Error('Directional target is only for pointing, never contact');
    // These gestures use the target only for gaze. Contact actions remain strict.
    adjustments.push({beat:b.id,kind:'gaze_target_mode',from:'direction',to:'actual'});
    b={...b,targetMode:'actual'};
   }
   return {...b,intensity};
  }).sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));
  ordered.forEach((b,i)=>{if(i&&b.start<ordered[i-1].start+ordered[i-1].duration-1e-8)throw Error('Acting beats overlap');});
  if(!supports.has(idle.action)||!finite(idle.intensity??0)||(idle.intensity??0)<0||(idle.intensity??0)>maxIntensity)throw Error('Invalid acting idle action');
  function targetAt(target,t){
   const value=typeof target==='function'?target(t):target;
   if(value===undefined)return undefined;
   if(value?.isObject3D){value.updateWorldMatrix(true,false);return value.getWorldPosition(new T.Vector3());}
   const v=value?.isVector3?value.clone():Array.isArray(value)&&value.length===3?new T.Vector3(...value):null;
   if(!v||!v.toArray().every(finite))throw Error('Invalid acting target');return v;
  }
  // A ray behind a rig is still behind it after shortening. Face the mechanism
  // once at assembly, not by spinning/snapping the actor for every gesture.
  const facingPolicy=policyFor()?.actorFacing;
  const presentationV2=facingPolicy==='presentation-v2'&&facing!=='preserve'&&supports.has('apontar')&&supports.has('explicar');
  let presentationYaw=actor.g.rotation.y;
  if(presentationV2){
   if(!(Array.isArray(presentationTarget)&&presentationTarget.length===3||presentationTarget?.isVector3))
    throw Error('Presentation needs a fixed audience camera anchor in presentationTarget');
   const target=targetAt(presentationTarget,0),origin=actor.g.getWorldPosition(new T.Vector3());
   const parent=actor.g.parent?.getWorldQuaternion(new T.Quaternion())||new T.Quaternion();
   if(parent.angleTo(new T.Quaternion())>1e-6||Math.abs(actor.g.rotation.x)+Math.abs(actor.g.rotation.z)>1e-6)
    throw Error('Presentation facing needs upright rig and unrotated parent');
   const direction=target.sub(origin);direction.y=0;
   if(direction.lengthSq()<1e-6)throw Error('Audience anchor must be away from actor');
   presentationYaw=Math.atan2(direction.x,direction.z);
   actor.g.rotation.set(0,presentationYaw,0);actor.g.updateWorldMatrix(true,true);
   adjustments.push({kind:'audience_presentation_orientation',yaw:presentationYaw});
  }
  const motivatedTurns=['presentation-v1','presentation-v2'].includes(facingPolicy);
  let bodyYaw=null;
  const pointing=ordered.filter(b=>b.targetMode==='direction');
  if(facing==='auto-directional'&&pointing.length){
   const g=actor.g,shoulder=actor.ancoras?.ombroD;
   if(!shoulder?.isObject3D)throw Error('Directional pointing needs a real shoulder');
   actor.restaurarPose();shoulder.updateWorldMatrix(true,false);
   const origin=shoulder.getWorldPosition(new T.Vector3()),base=g.rotation.clone();
   const targets=pointing.map(b=>({beat:b,value:targetAt(b.target,b.start+b.duration/2)}));
   const forward=new T.Vector3(Math.sin(g.rotation.y),0,Math.cos(g.rotation.y));
   if(targets.some(v=>v.value&&v.value.clone().sub(origin).dot(forward)<-.10)){
    const parent=g.parent?.getWorldQuaternion(new T.Quaternion())||new T.Quaternion();
    if(parent.angleTo(new T.Quaternion())>1e-6||Math.abs(g.rotation.x)+Math.abs(g.rotation.z)>1e-6)
     throw Error('Automatic pointing orientation needs an upright rig with unrotated parent; compose facing explicitly');
    const mean=new T.Vector3();
    for(const {value}of targets){if(!value)throw Error('Pointing needs a target');const d=value.clone().sub(origin);d.y=0;if(d.lengthSq()>1e-8)mean.add(d.normalize());}
    if(mean.lengthSq()<1e-8)throw Error('Pointing targets need different body facings; split the acting track');
    const from=g.rotation.y;g.rotation.y=Math.atan2(mean.x,mean.z);g.updateWorldMatrix(true,true);
    const turned=shoulder.getWorldPosition(new T.Vector3()),axis=new T.Vector3(Math.sin(g.rotation.y),0,Math.cos(g.rotation.y));
    if(targets.some(({value})=>value.clone().sub(turned).dot(axis)<0)){
     g.rotation.copy(base);g.updateWorldMatrix(true,true);
     throw Error('Pointing targets span behind the rig; compose facing explicitly');
    }
    bodyYaw=g.rotation.y;
    adjustments.push({kind:'directional_body_orientation',from_yaw:from,to_yaw:g.rotation.y,beats:pointing.map(b=>b.id),policy:motivatedTurns?'presentation-v1':'legacy-static'});
    g.rotation.copy(base);g.updateWorldMatrix(true,true);
   }
  }
  // Turn only around a real pointing cue; idle/explanation retain presentation.
  // Absolute envelopes avoid accumulated rotations and work under random seek.
  function facingAt(time){
   if(!motivatedTurns||bodyYaw===null)return bodyYaw;
   let weight=0;
   const ease=p=>{p=Math.max(0,Math.min(1,p));return p*p*p*(p*(p*6-15)+10);};
   for(const b of pointing){
    const end=b.start+b.duration,lead=Math.min(.8,b.start);
    const w=time<b.start?(lead?ease((time-b.start+lead)/lead):0):time<=end?1:1-ease((time-end)/.8);
    weight=Math.max(weight,w);
   }
   const delta=Math.atan2(Math.sin(bodyYaw-presentationYaw),Math.cos(bodyYaw-presentationYaw));
   return presentationYaw+delta*weight;
  }
  if(presentationV2&&bodyYaw!==null&&pointing.some(b=>b.start<1))
   throw Error('Start facing the audience before a pointing turn; reserve at least one second');
  function apply(time){
   if(!finite(time))throw Error('Invalid absolute acting time');
   actor.restaurarPose();
   if(bodyYaw!==null||presentationV2){actor.g.rotation.set(0,bodyYaw===null?presentationYaw:facingAt(time),0);actor.g.updateWorldMatrix(true,true);}
   const b=ordered.find(b=>time>=b.start&&time<b.start+b.duration);
   const target=targetAt(b?b.target:idle.target,time);let aimed=target;
   if(b?.targetMode==='direction'){
    const shoulder=actor.ancoras?.ombroD;
    if(!shoulder?.isObject3D||!target)throw Error('Directional pointing needs a real shoulder and target');
    shoulder.updateWorldMatrix(true,false);const origin=shoulder.getWorldPosition(new T.Vector3()),dir=target.clone().sub(origin);
    if(dir.lengthSq()<1e-8)throw Error('Pointing target coincides with shoulder');
    // Preserve the line of sight; this is a direction cue, not a hand at the target.
    aimed=origin.addScaledVector(dir.normalize(),1.1);
   }
   let state;
   try{state=actor.atuar(b?b.action:idle.action,b?time-b.start:5,
    {duracao:b?b.duration:12,intensidade:b?b.intensity:(idle.intensity??0),...(aimed?{alvo:aimed}: {})});}
   catch(e){throw Error('Acting '+(b?.id||'idle')+'/'+(b?.action||idle.action)+' ('+(b?.targetMode||'actual')+'): '+e.message+'; target='+JSON.stringify(target?.toArray())+' actor='+JSON.stringify(actor.g.position.toArray()));}
   return {beat:b?.id||null,action:b?b.action:idle.action,targetMode:b?.targetMode||'actual',state};
  }
  stats.contractAdjustments.push(...adjustments);
  return Object.freeze({version:1,apply,adjustments,beats:ordered.map(b=>({id:b.id,start:b.start,duration:b.duration,action:b.action,intensity:b.intensity,targetMode:b.targetMode||'actual'}))});
 }
 return Object.freeze({version:1,create,sample,audienceFacing,evidence,stats});
}
if(typeof module!=='undefined')module.exports={createAPI};
if(root.K&&root.THREE)root.K.atuacaoV1=createAPI(root.THREE,()=>root.K.tl?.roteiro?.direcaoVisual||null);
})(typeof window==='undefined'?globalThis:window);

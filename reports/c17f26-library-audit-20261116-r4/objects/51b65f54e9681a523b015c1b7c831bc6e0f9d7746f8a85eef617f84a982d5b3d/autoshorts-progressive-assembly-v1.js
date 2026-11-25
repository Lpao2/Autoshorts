/* M4-C45 — ordered progressive assembly over the existing C44 controller. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else{if(!root.K)throw Error('Load K first');if(root.K.progressiveAssemblyV1)throw Error('progressiveAssemblyV1 already installed');root.K.progressiveAssemblyV1=factory(root.K);}})(typeof window!=='undefined'?window:globalThis,function(K){'use strict';
 const fail=m=>{throw new TypeError('progressiveAssemblyV1: '+m);},finite=Number.isFinite;
 const valid=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
 const idOK=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x);
 const num=(x,key,min,max)=>{if(!finite(x)||x<min||x>max)fail('invalid '+key);return x;};
 const dependency=K&&K.explodedViewV1;if(!dependency||dependency.version!=='1.0.0'||typeof dependency.createTrack!=='function')fail('load C44 explodedViewV1 v1.0.0 first');
 function createSequence(o){
  if(!valid(o,['mode','stages']))fail('invalid options');const mode=o.mode??'production';if(!['production','exploration'].includes(mode))fail('invalid mode');
  if(!Array.isArray(o.stages)||o.stages.length<1||o.stages.length>128)fail('1–128 stages required');
  const stageIDs=new Set(),pieceIDs=new Set(),nodes=new Set();let previous=-Infinity;
  const specs=o.stages.map(s=>{
   if(!valid(s,['id','start','end','pieces'])||!idOK(s.id)||stageIDs.has(s.id))fail('invalid or duplicate stage id');stageIDs.add(s.id);
   const start=num(s.start,'start',0,1e6),end=num(s.end,'end',0,1e6);if(end-start<.05||start<previous)fail('stages must be chronological, nonoverlapping, minimum .05s');previous=end;
   if(!Array.isArray(s.pieces)||!s.pieces.length)fail('empty stage');
   const pieces=s.pieces.map(d=>{if(!valid(d,['id','node','offset'])||!idOK(d.id)||pieceIDs.has(d.id)||!d.node||d.node.isObject3D!==true||nodes.has(d.node))fail('invalid or duplicate piece');pieceIDs.add(d.id);nodes.add(d.node);if(nodes.size>128)fail('maximum 128 total pieces');return {id:d.id,node:d.node,offset:d.offset};});return {id:s.id,start,end,pieces};
  });
  for(const node of nodes){const seen=new Set([node]);for(let p=node.parent;p!=null;p=p.parent){if(seen.has(p)||p.isObject3D!==true)fail('invalid hierarchy');if(nodes.has(p))fail('controlled ancestor/descendant pair across stages');seen.add(p);}}
  const tracks=[];try{for(const s of specs)tracks.push(dependency.createTrack({mode,start:0,open:1,holdUntil:1,end:2,stagger:0,pieces:s.pieces}));}catch(e){for(const t of tracks)t.abandon();throw e;}
  const plan=Object.freeze({mode,start:specs[0].start,end:specs.at(-1).end,stages:Object.freeze(specs.map((s,i)=>Object.freeze({id:s.id,start:s.start,end:s.end,pieces:tracks[i].plan.pieces})))});
  let released=false;const check=()=>{if(released)throw Error('sequence released');};
  const virtual=(s,t)=>t<=s.start?1:t>=s.end?2:1+(t-s.start)/(s.end-s.start);
  function sample(t){if(!finite(t))fail('invalid time');const stages=plan.stages.map((s,i)=>{const v=virtual(s,t),q=tracks[i].sample(v);return Object.freeze({id:s.id,status:t>=s.end?'assembled':t<s.start?'pending':'assembling',progress:v-1,pieces:q.pieces});});const active=stages.find(s=>s.status==='assembling');const completed=stages.filter(s=>s.status==='assembled').length;return Object.freeze({time:t,phase:t<plan.start?'exploded':completed===stages.length?'assembled':active?'assembling':'waiting',activeStage:active?.id??null,completedStages:completed,stages:Object.freeze(stages)});}
  // C44 audit does structural preflight without writing; do it for all stages before any writes.
  function audit(t,tolerance=1e-7){check();if(!finite(t))fail('invalid time');num(tolerance,'tolerance',0,.1);const s=sample(t);const issues=tracks.flatMap((tr,i)=>tr.audit(virtual(plan.stages[i],t),tolerance).issues);return Object.freeze({ok:issues.length===0,issues:Object.freeze(issues),phase:s.phase,activeStage:s.activeStage,completedStages:s.completedStages,collisionVerified:false,visualVerified:false});}
  function apply(t){audit(t);tracks.forEach((tr,i)=>tr.apply(virtual(plan.stages[i],t)));return audit(t);}
  function release(){if(released)return false;audit(plan.end);tracks.forEach(tr=>tr.release());released=true;return true;}
  function abandon(){if(released)return false;tracks.forEach(tr=>tr.abandon());released=true;return true;}
  return Object.freeze({plan,sample,apply,audit,release,abandon});
 }
 return Object.freeze({version:'1.0.0',createSequence});
});

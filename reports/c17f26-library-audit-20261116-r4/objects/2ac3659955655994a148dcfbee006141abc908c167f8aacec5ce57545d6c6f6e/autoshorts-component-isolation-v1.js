/* M4-C49 — explicit, reversible component isolation, via C46. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else{if(!root.K)throw Error('Load K first');if(root.K.componentIsolationV1)throw Error('C49 already installed');root.K.componentIsolationV1=factory(root.K);}})(typeof window!=='undefined'?window:globalThis,function(K){'use strict';
 const C=K&&K.cutawayV1;if(!C||C.version!=='1.0.0'||typeof C.createTrack!=='function')throw Error('C49 requires C46 v1.0.0');
 const fail=m=>{throw TypeError('componentIsolationV1: '+m)},keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(v=>k.includes(v)),validId=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(v);
 const profiles=Object.freeze({production:Object.freeze({maxHidden:32,maxTargets:32,maxContext:64,maxIntervals:32}),exploration:Object.freeze({maxHidden:64,maxTargets:64,maxContext:128,maxIntervals:64})});
 function chain(n){const a=[],seen=new Set();for(let p=n;p!=null;p=p.parent){if(p.isObject3D!==true||typeof p.visible!=='boolean'||seen.has(p))fail('invalid hierarchy');a.push(p);seen.add(p);}if(!a.length)fail('missing node');return a;}
 const overlap=(a,b)=>a.includes(b[0])||b.includes(a[0]);
 function createTrack(o){if(!keys(o,['mode','targets','hide','context','intervals']))fail('invalid options');const mode=o.mode??'production';if(!Object.hasOwn(profiles,mode))fail('invalid mode');const p=profiles[mode],ids=new Set(),entries=[];
 function read(list,max,min,role){if(!Array.isArray(list)||list.length<min||list.length>max)fail('invalid '+role+' count');return list.map(e=>{if(!keys(e,['id','node'])||!validId(e.id)||ids.has(e.id))fail('invalid or duplicate id');ids.add(e.id);const a=chain(e.node);if(entries.some(b=>overlap(a,b.a)))fail('overlapping component hierarchies');const r={id:e.id,node:e.node,a,role};entries.push(r);return r;});}
 const targets=read(o.targets,p.maxTargets,1,'target'),hide=read(o.hide,p.maxHidden,1,'hide'),context=read(o.context??[],p.maxContext,0,'context');
 if(hide.some(r=>!r.node.visible))fail('hide nodes must be locally visible at binding; omit initially hidden nodes');
 if(targets.some(r=>r.a.some(n=>!n.visible)))fail('targets must be effectively visible at binding');
 // C46 owns the visibility writes and validates all ancestry and intervals.
 const inner=C.createTrack({mode,groups:hide.map(r=>({id:r.id,full:r.node,intervals:o.intervals})),protectedNodes:[...targets,...context].map(r=>r.node)});
 const names=a=>Object.freeze(a.map(r=>r.id));const plan=Object.freeze({mode,targets:names(targets),hide:names(hide),context:names(context),intervals:inner.plan.groups[0].intervals});
 function sample(t){const s=inner.sample(t),active=s.groups[0].state==='cut';return Object.freeze({time:t,active,targets:plan.targets,context:plan.context,hidden:Object.freeze(active?plan.hide.slice():[])});}
 function audit(t){const state=sample(t),a=inner.audit(t),issues=[...a.issues];if(state.active)for(const r of targets)if(chain(r.node).some(n=>!n.visible))issues.push('TARGET_HIDDEN:'+r.id);return Object.freeze({ok:!issues.length,issues:Object.freeze(issues),state,advisories:Object.freeze(['EXPLICIT_SELECTION_ONLY','NO_RENDERED_OCCLUSION_TEST','LABEL_ISOLATION_IN_EDIT']),visualVerified:false});}
 function apply(t){inner.apply(t);return audit(t);}
 return Object.freeze({plan,sample,apply,audit,release:()=>inner.release(),abandon:()=>inner.abandon()});}
 return Object.freeze({version:'1.0.0',profiles,createTrack});
});

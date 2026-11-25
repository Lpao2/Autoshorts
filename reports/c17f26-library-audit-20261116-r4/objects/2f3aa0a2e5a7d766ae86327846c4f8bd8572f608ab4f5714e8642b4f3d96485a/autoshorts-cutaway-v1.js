/* M4-C46: reversible, pre-authored cutaway. No mesh clipping or material writes. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else{if(!root.K)throw Error('Load K first');if(root.K.cutawayV1)throw Error('cutawayV1 already installed');root.K.cutawayV1=factory(root.K);}})(typeof window!=='undefined'?window:globalThis,function(K){'use strict';
 const owned=new Set(),fail=m=>{throw new TypeError('cutawayV1: '+m);};
 const profiles=Object.freeze({production:Object.freeze({maxGroups:32,maxIntervals:32}),exploration:Object.freeze({maxGroups:64,maxIntervals:64})});
 const rec=o=>o!==null&&typeof o==='object'&&!Array.isArray(o),keys=(o,k)=>rec(o)&&Object.keys(o).every(x=>k.includes(x));
 function chain(n){const a=[],s=new Set();for(let p=n;p!=null;p=p.parent){if(p.isObject3D!==true||typeof p.visible!=='boolean'||s.has(p))fail('invalid Object3D hierarchy');a.push(p);s.add(p);}return a;}
 const overlap=(a,b)=>a.includes(b[0])||b.includes(a[0]);
 const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const time=t=>{if(!Number.isFinite(t))fail('invalid time');return t;};
 const named=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x);
 function createTrack(o){if(!keys(o,['mode','groups','protectedNodes']))fail('invalid options');const mode=o.mode??'production';if(!Object.hasOwn(profiles,mode))fail('invalid mode');const p=profiles[mode];
 if(!Array.isArray(o.groups)||!o.groups.length||o.groups.length>p.maxGroups)fail('invalid group count');const protectedNodes=o.protectedNodes??[];if(!Array.isArray(protectedNodes)||protectedNodes.length>256||new Set(protectedNodes).size!==protectedNodes.length)fail('invalid protected nodes');const protect=protectedNodes.map(n=>{if(!n)fail('invalid protected node');return chain(n);});
 const ids=new Set(),controlled=[];const groups=o.groups.map(g=>{if(!keys(g,['id','full','cut','intervals'])||!named(g.id)||ids.has(g.id)||!g.full)fail('invalid group/id');ids.add(g.id);const full=chain(g.full),cut=g.cut===undefined?null:chain(g.cut||fail('invalid cut node'));if(cut&&g.full.parent!==g.cut.parent)fail('variants must have same parent');
 if(!Array.isArray(g.intervals)||!g.intervals.length||g.intervals.length>p.maxIntervals)fail('invalid intervals');let last=-Infinity;const intervals=Object.freeze(g.intervals.map(v=>{if(!keys(v,['start','end'])||!Number.isFinite(v.start)||!Number.isFinite(v.end)||v.start<0||v.end>1e6||v.end-v.start<.05||v.start<last)fail('invalid or overlapping interval');last=v.end;return Object.freeze({start:v.start,end:v.end});}));
 for(const a of [full,...(cut?[cut]:[])]){if(controlled.some(b=>overlap(a,b))||protect.some(b=>overlap(a,b))||[...owned].some(n=>overlap(a,chain(n))))fail('overlapping, protected or owned node');controlled.push(a);}
 return {id:g.id,full:g.full,cut:g.cut,intervals};});
 const snapshots=controlled.map(a=>({node:a[0],ancestry:a,visible:a[0].visible}));for(const s of snapshots)owned.add(s.node);let released=false;
 const plan=Object.freeze({mode,groups:Object.freeze(groups.map(g=>Object.freeze({id:g.id,strategy:g.cut?'variant':'panel',intervals:g.intervals}))),protectedCount:protect.length});
 function sample(t){time(t);return Object.freeze({time:t,groups:Object.freeze(groups.map(g=>{const open=g.intervals.some(v=>t>=v.start&&t<v.end);return Object.freeze({id:g.id,state:open?'cut':'full',fullVisible:!open,cutVisible:g.cut?open:null});}))});}
 function preflight(){if(released)throw Error('track released');for(const s of snapshots)if(!same(s.ancestry,chain(s.node)))throw Error('controlled hierarchy changed');for(const a of protect)if(!same(a,chain(a[0])))throw Error('protected hierarchy changed');}
 function audit(t){preflight();const s=sample(t),issues=[];groups.forEach((g,i)=>{const a=s.groups[i];if(g.full.visible!==a.fullVisible||(g.cut&&g.cut.visible!==a.cutVisible))issues.push('VISIBILITY_DRIFT:'+g.id);const shown=a.fullVisible?g.full:g.cut;if(shown&&chain(shown).slice(1).some(n=>!n.visible))issues.push('HIDDEN_ANCESTOR:'+g.id);});return Object.freeze({ok:issues.length===0,issues:Object.freeze(issues),groups:s.groups,visualVerified:false,geometryVerified:false});}
 function apply(t){preflight();const s=sample(t);groups.forEach((g,i)=>{g.full.visible=s.groups[i].fullVisible;if(g.cut)g.cut.visible=s.groups[i].cutVisible;});return audit(t);}
 function abandon(){if(released)return false;for(const s of snapshots)owned.delete(s.node);released=true;return true;}
 function release(){if(released)return false;preflight();for(const s of snapshots)s.node.visible=s.visible;return abandon();}
 return Object.freeze({plan,sample,apply,audit,release,abandon});}
 return Object.freeze({version:'1.0.0',profiles,createTrack});
});

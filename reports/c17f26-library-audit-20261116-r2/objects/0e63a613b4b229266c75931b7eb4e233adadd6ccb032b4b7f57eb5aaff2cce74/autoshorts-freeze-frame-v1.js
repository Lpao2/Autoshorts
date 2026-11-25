/* M4-C71: local mechanism clock; does not touch the global renderer clock. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else{if(!root.K)throw Error('Load K first');if(root.K.freezeFrameV1)throw Error('C71 already installed');root.K.freezeFrameV1=factory(root.K);}})(typeof window!=='undefined'?window:globalThis,function(K){'use strict';
const F=Object.freeze, fail=m=>{throw TypeError('freezeFrameV1: '+m);};
const profiles=F({production:F({maxHolds:4,minHold:.25,maxHold:8,maxTotalHold:20,maxTime:150}),exploration:F({maxHolds:12,minHold:.1,maxHold:30,maxTotalHold:90,maxTime:150})});
function keys(o,allowed){if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!allowed.includes(k)))fail('invalid options');}
function number(n,min,max){if(!Number.isFinite(n)||n<min||n>max)fail('number outside range');return n===0?0:n;}
function createPlan(o){keys(o,['mode','holds']);const mode=o.mode===undefined?'production':o.mode;if(!Object.hasOwn(profiles,mode))fail('invalid mode');const p=profiles[mode];if(!Array.isArray(o.holds)||o.holds.length>p.maxHolds)fail('invalid holds');let lastEnd=-1,total=0;const ids=new Set();
const holds=F(Array.from(o.holds,(h)=>{keys(h,['id','start','end']);if(typeof h.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(h.id)||ids.has(h.id))fail('invalid hold id');const start=number(h.start,0,p.maxTime),end=number(h.end,0,p.maxTime),duration=end-start;if(duration<p.minHold-1e-10||duration>p.maxHold+1e-10||duration<=0||start<=lastEnd)fail('holds must be ordered, disjoint, non-touching and within duration limits');const movementAtStart=start-total;total+=duration;if(total>p.maxTotalHold+1e-10)fail('total hold budget exceeded');lastEnd=end;ids.add(h.id);return F({id:h.id,start,end,duration,movementAtStart,totalAfter:total});}));
const plan=F({mode,holds,totalHoldSeconds:total});
function sample(t){const sceneTime=number(t,0,p.maxTime);let completed=0,previous=null,active=null;for(const h of holds){if(sceneTime<h.start)break;if(sceneTime<h.end){active=h;break;}completed=h.totalAfter;previous=h;}
const movementTime=active?active.movementAtStart:previous?previous.movementAtStart+(sceneTime-previous.end):sceneTime;const paused=!!active;return F({sceneTime,movementTime:Math.max(0,movementTime),paused,rate:paused?0:1,state:paused?'paused':'playing',label:paused?'PAUSADO':'EM MOVIMENTO',holdId:active?.id??null,holdElapsed:active?sceneTime-active.start:0,holdRemaining:active?active.end-sceneTime:0,totalPaused:active?completed+(sceneTime-active.start):completed});}
// Author-provided absolute-time animator; no snapshot, no incremental dt, no global clock mutation.
function apply(t,animate){if(typeof animate!=='function')fail('absolute-time animator required');const s=sample(t);animate(s.movementTime,s);return s;}
return F({plan,sample,apply});}
return F({version:'1.0.0',profiles,createPlan});});

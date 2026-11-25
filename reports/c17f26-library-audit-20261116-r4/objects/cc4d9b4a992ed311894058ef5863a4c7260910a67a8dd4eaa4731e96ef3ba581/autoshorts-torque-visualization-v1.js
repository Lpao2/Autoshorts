/* M4-C54: moments of explicit forces about a pivot, in N.m; C52 native arrow scheduler. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else{if(!root.K)throw Error('Load K first');if(root.K.torqueVisualizationV1)throw Error('C54 already installed');root.K.torqueVisualizationV1=factory(root.K);}})(typeof window!=='undefined'?window:globalThis,function(K){'use strict';
const C=K?.didacticArrowsV1, fail=m=>{throw TypeError('torqueVisualizationV1: '+m)};
if(C?.version!=='1.0.0'||typeof C.createPlan!=='function')fail('C52 v1.0.0 required');
const F=Object.freeze, finite=Number.isFinite, dense=a=>Array.isArray(a)&&Array.from(a).every((_,i)=>Object.hasOwn(a,i)), keys=(o,a)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>a.includes(k)), norm=v=>Math.hypot(...v), add=(a,b)=>a.map((x,i)=>x+b[i]), scale=(a,s)=>a.map(x=>x*s);
const colors=F({force:C.colors.force,moment:0x39877b});
function vec(v,max){if(!dense(v)||v.length!==3||!v.every(x=>finite(x)&&Math.abs(x)<=max))fail('invalid vector');return F(v.slice());}
function number(x,min,max,name){if(!finite(x)||x<min||x>max)fail('invalid '+name);return x;}
function time(t){return number(t,0,1e6,'time');}
function cross(a,b){return F([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);}
function moment(leverMeters,forceNewtons){return cross(vec(leverMeters,1e9),vec(forceNewtons,1e9));}
function createPlan(o){if(!keys(o,['mode','metersPerUnit','unitsPerNewton','unitsPerNewtonMeter','pivotKeys','loads','intervals','showForces','showMoment']))fail('invalid options');
const mode=o.mode??'production';if(!Object.hasOwn(C.profiles,mode))fail('invalid mode');const p=C.profiles[mode];
const metersPerUnit=number(o.metersPerUnit,1e-9,1e5,'metersPerUnit'),unitsPerNewton=number(o.unitsPerNewton,1e-9,100,'unitsPerNewton'),unitsPerNewtonMeter=number(o.unitsPerNewtonMeter,1e-9,100,'unitsPerNewtonMeter');
const showForces=o.showForces??true,showMoment=o.showMoment??true;if(typeof showForces!=='boolean'||typeof showMoment!=='boolean')fail('invalid visibility');
if(!dense(o.loads)||!o.loads.length||o.loads.length>p.maxArrows)fail('invalid loads');const ids=new Set();
const loads=F(o.loads.map(l=>{if(!keys(l,['id','offset','newtons'])||typeof l.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(l.id)||l.id==='moment'||ids.has(l.id))fail('invalid load id');ids.add(l.id);const offset=vec(l.offset,10000),newtons=vec(l.newtons,1e9),leverMeters=F(scale(offset,metersPerUnit)),momentNm=cross(leverMeters,newtons);return F({id:l.id,offset,newtons,leverMeters,momentNm,magnitudeNm:norm(momentNm)});}));
const momentNm=F([0,1,2].map(i=>loads.reduce((s,l)=>s+l.momentNm[i],0))),magnitudeNm=norm(momentNm),toleranceNm=1e-12*loads.reduce((s,l)=>s+l.magnitudeNm,0),zeroWithinTolerance=magnitudeNm<=toleranceNm;
if(!dense(o.pivotKeys)||!o.pivotKeys.length||o.pivotKeys.length>p.maxKeys)fail('invalid pivot keys');let prev=-1;const pivotKeys=F(o.pivotKeys.map(k=>{if(!keys(k,['time','pivot'])||time(k.time)<=prev)fail('pivot keys must increase');prev=k.time;return F({time:k.time,pivot:vec(k.pivot,10000)});}));
if(!dense(o.intervals)||!o.intervals.length||o.intervals.length>p.maxIntervals)fail('invalid intervals');let end=-1;const intervals=F(o.intervals.map(w=>{if(!keys(w,['start','end'])||time(w.start)<end||time(w.end)-w.start<.05)fail('invalid interval');end=w.end;return F({start:w.start,end:w.end});}));
const arrows=[];function arrow(id,offset,displacement,color){const len=norm(displacement);if(len<.02||len>p.maxLength)fail('arrow length outside profile: '+id);arrows.push({id,semantic:'force',color,intervals,keyframes:pivotKeys.map(k=>{const origin=add(k.pivot,offset);return {time:k.time,origin,tip:add(origin,displacement)};})});}
if(showForces)loads.forEach(l=>{if(norm(l.newtons)>0)arrow(l.id,l.offset,scale(l.newtons,unitsPerNewton),colors.force);});
if(showMoment&&!zeroWithinTolerance)arrow('moment',[0,0,0],scale(momentNm,unitsPerNewtonMeter),colors.moment);
if(arrows.length>p.maxArrows)fail('too many native arrows');
// Validate application points even when not drawn.
for(const k of pivotKeys)for(const l of loads)vec(add(k.pivot,l.offset),10000);
const native=arrows.length?C.createPlan({mode,arrows}):null;
const net=F({momentNm,magnitudeNm,toleranceNm,zeroWithinTolerance,drawn:showMoment&&!zeroWithinTolerance});
const plan=F({mode,metersPerUnit,unitsPerNewton,unitsPerNewtonMeter,pivotKeys,intervals,loads,net,arrowPlan:native?.plan??null});
function pivotAt(t){if(t<=pivotKeys[0].time)return pivotKeys[0].pivot;if(t>=pivotKeys.at(-1).time)return pivotKeys.at(-1).pivot;const j=pivotKeys.findIndex(k=>k.time>=t),a=pivotKeys[j-1],b=pivotKeys[j],u=(t-a.time)/(b.time-a.time);return F(a.pivot.map((x,i)=>x+(b.pivot[i]-x)*u));}
function state(t,s){const active=intervals.some(w=>t>=w.start&&t<w.end),pivot=active?pivotAt(t):null;return F({time:t,active,pivot,applications:active?F(loads.map(l=>F({id:l.id,point:F(add(pivot,l.offset))}))):F([]),loads,net,arrows:s?.arrows??F([])});}
function sample(t){time(t);return state(t,native?.sample(t));}
let bound=false;function bindNative(){if(bound)throw Error('plan already bound');bound=true;const track=native?.bindNative();let stopped=false;return F({plan,sample,apply(t,options){if(stopped)throw Error('track stopped');if(!keys(options,['afterReset'])||options.afterReset!==true)fail('explicit afterReset:true required');time(t);const r=track?.apply(t,options);return F({state:state(t,r?.state),calls:r?.calls??0,status:'NATIVE_CALLS_COMPLETED',visualVerified:false,resetVerified:false});},stop(){if(stopped)return false;stopped=true;track?.stop();return true;}});}
return F({plan,sample,bindNative});}
return F({version:'1.0.0',colors,moment,createPlan});});

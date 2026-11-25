/* M4-C53: concurrent force vectors; native arrows delegated to C52. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else{if(!root.K)throw Error('Load K first');if(root.K.forceVisualizationV1)throw Error('C53 already installed');root.K.forceVisualizationV1=factory(root.K);}})(typeof window!=='undefined'?window:globalThis,function(K){'use strict';
const fail=m=>{throw TypeError('forceVisualizationV1: '+m)}, C=K?.didacticArrowsV1;
if(C?.version!=='1.0.0'||typeof C.createPlan!=='function')fail('C52 didacticArrowsV1 v1.0.0 required');
const F=Object.freeze, finite=Number.isFinite, dense=a=>Array.isArray(a)&&Array.from(a).every((_,i)=>Object.hasOwn(a,i)), keys=(o,allowed)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k)), norm=v=>Math.hypot(...v);
const colors=F({force:C.colors.force,resultant:0x39877b});
function vector(v,max){if(!dense(v)||v.length!==3||!v.every(x=>finite(x)&&Math.abs(x)<=max))fail('invalid vector');return F(v.slice());}
function time(t){if(!finite(t)||t<0||t>1e6)fail('invalid time');return t;}
function createPlan(o){if(!keys(o,['mode','forces','unitsPerNewton','originKeys','intervals','showResultant','resultantColor']))fail('invalid options');
const mode=o.mode??'production';if(!Object.hasOwn(C.profiles,mode))fail('invalid mode');const profile=C.profiles[mode],scale=o.unitsPerNewton;
if(!finite(scale)||scale<1e-9||scale>100)fail('unitsPerNewton required in [1e-9,100]');
const show=o.showResultant??true;if(typeof show!=='boolean')fail('invalid showResultant');const rc=o.resultantColor??colors.resultant;if(!Number.isInteger(rc)||rc<0||rc>0xffffff)fail('invalid resultantColor');
if(!dense(o.forces)||!o.forces.length||o.forces.length>profile.maxArrows)fail('invalid force count');const ids=new Set();
const forces=F(o.forces.map(f=>{if(!keys(f,['id','newtons','color'])||typeof f.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(f.id)||f.id==='resultant'||ids.has(f.id))fail('invalid or duplicate force id');ids.add(f.id);const newtons=vector(f.newtons,1e9),color=f.color??colors.force;if(!Number.isInteger(color)||color<0||color>0xffffff)fail('invalid force color');return F({id:f.id,newtons,magnitudeN:norm(newtons),color});}));
const drawn=forces.filter(f=>f.magnitudeN>0);if(!drawn.length)fail('at least one nonzero force required');
const resultantN=F([0,1,2].map(i=>forces.reduce((s,f)=>s+f.newtons[i],0))),magnitudeN=norm(resultantN),toleranceN=1e-12*forces.reduce((s,f)=>s+f.magnitudeN,0),balancedWithinTolerance=magnitudeN<=toleranceN;
const resultant=F({id:'resultant',newtons:resultantN,magnitudeN,toleranceN,balancedWithinTolerance,drawn:show&&!balancedWithinTolerance,color:rc});
if(resultant.drawn)drawn.push(resultant);if(drawn.length>profile.maxArrows)fail('native arrow limit including resultant');
if(!dense(o.originKeys)||!o.originKeys.length||o.originKeys.length>profile.maxKeys)fail('invalid origin keys');let prev=-1;
const originKeys=F(o.originKeys.map(k=>{if(!keys(k,['time','origin'])||time(k.time)<=prev)fail('origin keys must increase');prev=k.time;return F({time:k.time,origin:vector(k.origin,10000)});}));
if(!dense(o.intervals))fail('invalid intervals');
const arrows=drawn.map(f=>{const displacement=f.newtons.map(x=>x*scale),length=norm(displacement);if(length<.02||length>profile.maxLength)fail('arrow length outside C52 profile for '+f.id+'; change scale or omit resultant');return {id:f.id,semantic:'force',color:f.color,intervals:o.intervals,keyframes:originKeys.map(k=>({time:k.time,origin:k.origin.slice(),tip:k.origin.map((x,i)=>x+displacement[i])}))};});
const native=C.createPlan({mode,arrows});const plan=F({mode,unitsPerNewton:scale,forces,resultant,originKeys,intervals:native.plan.arrows[0].intervals,arrowPlan:native.plan});
function state(s){const active=s.arrows[0].active;return F({time:s.time,active,origin:active?s.arrows[0].origin:null,forces,resultant,arrows:s.arrows});}
function sample(t){return state(native.sample(t));}
function bindNative(){const track=native.bindNative();return F({plan,sample,apply(t,options){const r=track.apply(t,options);return F({...r,state:state(r.state)});},stop:track.stop});}
return F({plan,sample,bindNative});}
return F({version:'1.0.0',colors,createPlan});});

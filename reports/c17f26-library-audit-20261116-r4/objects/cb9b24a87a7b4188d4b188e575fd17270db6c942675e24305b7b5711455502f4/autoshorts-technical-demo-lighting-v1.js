/* M4-B31 — technical emphasis over existing lighting; no new lights. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.technicalDemoLightingV1)throw Error('B31 already installed');root.K.technicalDemoLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
const F=Object.freeze;
const presets=F({production:F({assembly:F({key:1.04,fill:1.18,rim:1.06}),surface:F({key:1.08,fill:1.05,rim:1.12}),motion:F({key:1,fill:1.12,rim:1.15})}),exploration:F({assembly:F({key:1.1,fill:1.3,rim:1.14}),surface:F({key:1.18,fill:.92,rim:1.26}),motion:F({key:1.05,fill:1.2,rim:1.3})})});
function obj(x,n){if(!x||typeof x!=='object'||Array.isArray(x))throw TypeError(n);return x;}
function keys(x,allowed){for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
function unit(v,n){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw TypeError(n+' must be a finite vec3');const scale=Math.max(...v.map(Math.abs));if(!(scale>0))throw RangeError(n+' is zero');const q=v.map(x=>x/scale),m=Math.hypot(...q);return q.map(x=>x/m);}
const dot=(a,b)=>Math.max(-1,Math.min(1,a.reduce((s,x,i)=>s+x*b[i],0)));
// Geometry only: vectors in world coordinates from the inspected surface toward each source.
function inspectSurface(surface,intensities,{minFacing=.15}={}){
 obj(surface,'surface');keys(surface,['normal','key','fill','rim']);obj(intensities,'intensities');if(!Number.isFinite(minFacing)||minFacing<0||minFacing>1)throw RangeError('minFacing');
 const n=unit(surface.normal,'normal'),directions={},cosines={},active=[];for(const r of ['key','fill','rim']){const i=intensities[r];if(!Number.isFinite(i)||i<0)throw RangeError('Invalid intensity: '+r);if(surface[r]!==undefined)directions[r]=unit(surface[r],r);if(i>0){if(!directions[r])throw Error('Missing direction: '+r);active.push(r);cosines[r]=dot(n,directions[r]);}}
 const issues=[];if(!active.length)issues.push('NO_ACTIVE_DIRECT_LIGHT');else if(!active.some(r=>cosines[r]>=minFacing))issues.push('SURFACE_GRAZING_OR_BACKLIT');
 const keyFillDot=active.includes('key')&&active.includes('fill')?dot(directions.key,directions.fill):null;if(keyFillDot!==null&&keyFillDot>.985)issues.push('KEY_FILL_ALMOST_COINCIDENT');
 return F({ok:issues.length===0,issues:F(issues),cosines:F(cosines),keyFillDot,minFacing});
}
function createTechnical(options={}){
 obj(options,'options');keys(options,['mode','kind','base','multipliers','start','fullAt','holdUntil','end','requireSurface','minFacing']);
 const {mode='production',kind='assembly',base,multipliers={},start,fullAt,holdUntil,end,requireSurface=false,minFacing=.15}=options;
 if(!Object.hasOwn(presets,mode)||!Object.hasOwn(presets[mode],kind))throw Error('Unknown mode/kind');if(typeof requireSurface!=='boolean')throw TypeError('requireSurface');if(!Number.isFinite(minFacing)||minFacing<0||minFacing>1)throw RangeError('minFacing');obj(multipliers,'multipliers');keys(multipliers,['key','fill','rim']);
 if(typeof K?.cozyCharacterCloseLightingV1?.createClose!=='function')throw Error('B30 dependency missing');
 const delegate=K.cozyCharacterCloseLightingV1.createClose({mode,kind:'opening',base,multipliers:{...presets[mode][kind],...multipliers},start,fullAt,holdUntil,end});
 const plan=F({...delegate.plan,kind,requireSurface,minFacing});
 function state(t){return delegate.state(t);}
 function geometry(s,surface){const needed=requireSurface&&s.weight>0;if(surface===undefined){return {geometry:null,issues:needed?['SURFACE_EVIDENCE_MISSING']:[]};}const result=inspectSurface(surface,s.intensities,{minFacing});return {geometry:result,issues:result.issues};}
 function bind(lights,op={}){const b=delegate.bind(lights,op);let released=false;
 function live(){if(released)throw Error('Binding released');}
 function combine(report,g){const issues=F([...report.issues,...g.issues]);return F({...report,geometry:g.geometry,issues,ok:!issues.length});}
 function audit(t,surface){live();const g=geometry(state(t),surface);return combine(b.audit(t),g);}
 function apply(t,surface){live();const g=geometry(state(t),surface);return combine(b.apply(t),g);}
 function release(){if(released)return false;const result=b.release();released=true;return result;}
 return F({apply,audit,release,protectedLightCount:b.protectedLightCount});}
 return F({plan,state,bind});
}
return F({version:'1.0.0',presets,inspectSurface,createTechnical});
});

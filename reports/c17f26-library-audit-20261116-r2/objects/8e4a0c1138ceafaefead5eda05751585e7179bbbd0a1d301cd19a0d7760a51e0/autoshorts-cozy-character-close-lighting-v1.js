/* M4-B30 — close lighting envelope; B24/B25 retain exclusive ownership. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.cozyCharacterCloseLightingV1)throw Error('B30 already installed');root.K.cozyCharacterCloseLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
const roles=['key','fill','rim','ambient'];
const freeze=Object.freeze;
const presets=freeze({production:freeze({opening:freeze({key:1.03,fill:1.16,rim:1.04}),closing:freeze({key:1,fill:1.2,rim:1.08})}),exploration:freeze({opening:freeze({key:1.08,fill:1.26,rim:1.12}),closing:freeze({key:1.04,fill:1.3,rim:1.18})})});
function obj(x,n){if(!x||typeof x!=='object'||Array.isArray(x))throw TypeError(n);return x;}
function keys(x,allowed){for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
function finite(x,n){if(!Number.isFinite(x))throw TypeError(n+' must be finite');return x;}
function smooth(x){const u=Math.max(0,Math.min(1,x));return u*u*u*(10+u*(-15+6*u));}
function createClose(options={}){
 obj(options,'options');keys(options,['mode','kind','base','multipliers','start','fullAt','holdUntil','end']);
 const {mode='production',kind='opening',start,fullAt,holdUntil,end,base,multipliers={}}=options;
 if(!Object.hasOwn(presets,mode)||!Object.hasOwn(presets[mode],kind))throw Error('Unknown mode/kind');
 for(const [name,t] of Object.entries({start,fullAt,holdUntil,end}))finite(t,name);
 if(start<0||!(start<fullAt&&fullAt<=holdUntil&&holdUntil<end)||!Number.isFinite(end-start))throw RangeError('Invalid timeline');
 obj(base,'base');keys(base,roles);for(const r of roles.slice(0,3))if(!Object.hasOwn(base,r))throw Error('Missing baseline role: '+r);
 obj(multipliers,'multipliers');keys(multipliers,roles.slice(0,3));
 const factors={...presets[mode][kind],...multipliers};for(const [r,f] of Object.entries(factors)){finite(f,r);if(f<.7||f>(mode==='production'?1.35:1.6))throw RangeError('Multiplier out of range: '+r);}
 if(!K?.cozyWorkshopLightingV1?.createPreset||!K?.cozyLabLightingV1?.createPreset)throw Error('B24/B25 dependencies missing');
 const baseline=K.cozyWorkshopLightingV1.createPreset({mode,intensities:{...base}}).plan;
 const target={};for(const [r,i] of Object.entries(baseline.intensities))target[r]=i*(factors[r]??1);
 // Validate both endpoints through the existing controller. Ratios of positive linear interpolations stay between endpoint ratios.
 const peak=K.cozyWorkshopLightingV1.createPreset({mode,intensities:target}).plan;
 const owner=K.cozyLabLightingV1.createPreset({mode,palette:'preserve',intensities:baseline.intensities});
 const plan=freeze({mode,kind,start,fullAt,holdUntil,end,base:baseline.intensities,peak:peak.intensities,multipliers:freeze(factors),warnings:freeze([...new Set([...baseline.warnings,...peak.warnings])])});
 function state(t){finite(t,'absolute time');const phase=t<start?'baseline':t<fullAt?'enter':t<=holdUntil?'hold':t<end?'exit':'baseline';const weight=t<start||t>=end?0:t<fullAt?smooth((t-start)/(fullAt-start)):t<=holdUntil?1:1-smooth((t-holdUntil)/(end-holdUntil));const intensity={};for(const r of Object.keys(plan.base))intensity[r]=plan.base[r]+(plan.peak[r]-plan.base[r])*weight;return freeze({time:t,phase,weight,intensities:freeze(intensity)});}
 function bind(lights,op={}){obj(lights,'lights');obj(op,'binding options');keys(op,['protectedLights']);const bound=owner.bind(lights,{experimentLights:op.protectedLights===undefined?[]:op.protectedLights});const refs=Object.entries(lights);let released=false;
 function live(){if(released)throw Error('Binding released');}
 function audit(t){live();const s=state(t),issues=[...plan.warnings],actual={};for(const [r,l] of refs){actual[r]=l.intensity;if(!Number.isFinite(l.intensity)||Math.abs(l.intensity-s.intensities[r])>1e-8)issues.push('INTENSITY_DRIFT:'+r);if(l.visible===false&&s.intensities[r]>0)issues.push('LIGHT_HIDDEN:'+r);}return freeze({state:s,actual:freeze(actual),issues:freeze(issues),ok:issues.length===0});}
 function apply(t){live();const s=state(t);for(const [r,l] of refs)l.intensity=s.intensities[r];return audit(t);}
 function release(){if(released)return false;const result=bound.release();released=true;return result;}
 return freeze({apply,audit,release,protectedLightCount:bound.experimentLightCount});}
 return freeze({plan,state,bind});
}
return freeze({version:'1.0.0',presets,createClose});
});

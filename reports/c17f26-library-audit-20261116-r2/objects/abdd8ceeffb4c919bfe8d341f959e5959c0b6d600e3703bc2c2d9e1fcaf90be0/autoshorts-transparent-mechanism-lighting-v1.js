/* M4-B32 — transparent mechanism lighting, geometry-only reflection risk. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.transparentMechanismLightingV1)throw Error('B32 already installed');root.K.transparentMechanismLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
const F=Object.freeze, roles=['key','fill','rim'];
const presets=F({production:F({window:F({key:.90,fill:1.16,rim:.95}),enclosure:F({key:.94,fill:1.20,rim:.88}),channel:F({key:.96,fill:1.12,rim:1.03})}),exploration:F({window:F({key:.84,fill:1.30,rim:1.02}),enclosure:F({key:.86,fill:1.35,rim:.78}),channel:F({key:.90,fill:1.24,rim:1.15})})});
function obj(x,n){if(!x||typeof x!=='object'||Array.isArray(x))throw TypeError(n);return x;}
function keys(x,allowed){for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
function range(x,a,b,n){if(!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}
function unit(v,n){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw TypeError(n+' finite vec3 required');const s=Math.max(...v.map(Math.abs));if(!s)throw RangeError(n+' zero');const q=v.map(x=>x/s),m=Math.hypot(...q);return q.map(x=>x/m);}
const dot=(a,b)=>Math.max(-1,Math.min(1,a.reduce((s,v,i)=>s+v*b[i],0)));
function inspectCover(cover,intensities,{glareAngleDeg=12,minGlareShare=.20,minViewCos=.15}={}){
 obj(cover,'cover');keys(cover,['normal','view',...roles]);obj(intensities,'intensities');range(glareAngleDeg,0,90,'glareAngleDeg');range(minGlareShare,0,1,'minGlareShare');range(minViewCos,0,1,'minViewCos');
 const n=unit(cover.normal,'normal'),v=unit(cover.view,'view'),viewCos=dot(n,v),issues=[],sources={};let total=0,glare=0;
 for(const r of roles){const i=range(intensities[r],0,Number.MAX_VALUE,r);total+=i;if(!Number.isFinite(total))throw RangeError('intensity sum');const l=cover[r]===undefined?null:unit(cover[r],r);if(i===0)continue;if(!l)throw Error('Missing direction: '+r);
 const facing=dot(n,l),reflected=n.map((x,j)=>2*facing*x-l[j]),angle=Math.acos(dot(reflected,v))*180/Math.PI;const risk=viewCos>0&&facing>0&&angle<=glareAngleDeg+1e-10;if(risk)glare+=i;sources[r]=F({facing,reflectionAngleDeg:angle,risk});}
 const share=total>0?glare/total:0;if(viewCos<minViewCos||viewCos<=0)issues.push('COVER_GRAZING_OR_BACKFACING');if(total===0)issues.push('NO_ACTIVE_DIRECT_LIGHT');if(glare>0&&share>=minGlareShare)issues.push('SPECULAR_ALIGNMENT_RISK');
 return F({ok:!issues.length,issues:F(issues),viewCos,glareShare:share,sources:F(sources)});
}
function createTransparent(options={}){
 obj(options,'options');keys(options,['mode','kind','base','multipliers','start','fullAt','holdUntil','end','requireEvidence','glareAngleDeg','minGlareShare','minViewCos','minFacing']);
 const {mode='production',kind='window',base,multipliers={},start,fullAt,holdUntil,end,requireEvidence=false,glareAngleDeg=12,minGlareShare=.20,minViewCos=.15,minFacing=.15}=options;
 if(!Object.hasOwn(presets,mode)||!Object.hasOwn(presets[mode],kind))throw Error('Unknown mode/kind');if(typeof requireEvidence!=='boolean')throw TypeError('requireEvidence');range(glareAngleDeg,0,90,'glareAngleDeg');range(minGlareShare,0,1,'minGlareShare');range(minViewCos,0,1,'minViewCos');range(minFacing,0,1,'minFacing');obj(multipliers,'multipliers');keys(multipliers,roles);
 if(typeof K?.technicalDemoLightingV1?.createTechnical!=='function')throw Error('B31 dependency missing');
 const d=K.technicalDemoLightingV1.createTechnical({mode,kind:'assembly',base,multipliers:{...presets[mode][kind],...multipliers},start,fullAt,holdUntil,end,requireSurface:requireEvidence,minFacing});
 const plan=F({...d.plan,kind,requireEvidence,glareAngleDeg,minGlareShare,minViewCos});
 function bind(lights,op={}){const b=d.bind(lights,op);let released=false;
 function run(t,e,write){if(released)throw Error('Binding released');const s=d.state(t);if(e!==undefined){obj(e,'evidence');keys(e,['cover','interior']);}const needed=requireEvidence&&s.weight>0,cover=e?.cover===undefined?null:inspectCover(e.cover,s.intensities,{glareAngleDeg,minGlareShare,minViewCos});const q=write?b.apply(t,e?.interior):b.audit(t,e?.interior);const issues=F([...q.issues,...(cover?cover.issues:needed?['COVER_EVIDENCE_MISSING']:[])]);return F({...q,cover,issues,ok:!issues.length});}
 return F({apply:(t,e)=>run(t,e,true),audit:(t,e)=>run(t,e,false),release:()=>{if(released)return false;const v=b.release();released=true;return v;},protectedLightCount:b.protectedLightCount});}
 return F({plan,state:d.state,bind});
}
return F({version:'1.0.0',presets,inspectCover,createTransparent});
});

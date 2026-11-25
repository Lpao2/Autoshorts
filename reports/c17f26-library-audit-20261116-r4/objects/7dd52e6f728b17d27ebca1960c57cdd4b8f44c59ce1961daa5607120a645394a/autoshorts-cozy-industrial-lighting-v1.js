/* M4-B27 — industrial lighting, no scene mutation at load. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.cozyIndustrialLightingV1)throw Error('B27 already installed');root.K.cozyIndustrialLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
const presets=Object.freeze({production:Object.freeze({key:3.2,fill:1.5,rim:1.25,ambient:.75}),exploration:Object.freeze({key:4.5,fill:1.35,rim:2,ambient:.55})});
const industrialTints=Object.freeze({key:'#fff2df',fill:'#e7efff',rim:'#f0f5ff',ambient:'#f4f1e9'});
function obj(x,n){if(!x||typeof x!=='object'||Array.isArray(x))throw TypeError(n);return x;}
function keys(x,allowed){for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
function createPreset(options={}){
 obj(options,'options');keys(options,['mode','strategy','palette','intensities','tints']);
 const {mode='production',strategy='bound-rig',palette=strategy==='native-config'?'preserve':'industrial',intensities={},tints={}}=options;
 if(!Object.hasOwn(presets,mode))throw Error('Unknown mode');if(!['bound-rig','native-config'].includes(strategy))throw Error('Unknown strategy');if(!['industrial','preserve'].includes(palette))throw Error('Unknown palette');obj(intensities,'intensities');obj(tints,'tints');
 if(strategy==='native-config'&&(palette!=='preserve'||Object.keys(tints).length))throw Error('Native config supports intensities only');
 if(!K||!K.cozyLabLightingV1||typeof K.cozyLabLightingV1.createPreset!=='function')throw Error('B25 dependency missing');
 const p=K.cozyLabLightingV1.createPreset({mode,palette:'preserve',intensities:{...presets[mode],...intensities},tints:{...(palette==='industrial'?industrialTints:{}),...tints}});
 const plan=Object.freeze({...p.plan,environment:'industrial',strategy,palette});
 if(strategy==='native-config'){
  // Contract observed in MPLeiteV1 example; do not claim other constructors support it.
  function nativeOptions(extra={}){obj(extra,'native options');if(Object.hasOwn(extra,'iluminacao'))throw Error('Conflicting native iluminacao option');const i=plan.intensities;return {...extra,iluminacao:{principal:i.key,preenchimento:i.fill,recorte:i.rim,ambiente:i.ambient}};}
  function applyNative(pack,tc){if(tc!==undefined&&!Number.isFinite(tc))throw TypeError('Absolute time must be finite');if(!pack||typeof pack.aplicarIluminacao!=='function')throw TypeError('Native pack must expose aplicarIluminacao()');pack.aplicarIluminacao();return Object.freeze({status:'NATIVE_CALL_COMPLETED',visualVerified:false,configuredBalanced:plan.balanced});}
  return Object.freeze({plan,nativeOptions,applyNative});
 }
 function bind(lights,options={}){obj(options,'binding options');keys(options,['machineLights']);const {machineLights=[]}=options;const b=p.bind(lights,{experimentLights:machineLights});return Object.freeze({apply:b.apply,audit:b.audit,release:b.release,machineLightCount:b.experimentLightCount});}
 return Object.freeze({plan,bind});
}
return Object.freeze({version:'1.0.0',presets,industrialTints,createPreset});
});

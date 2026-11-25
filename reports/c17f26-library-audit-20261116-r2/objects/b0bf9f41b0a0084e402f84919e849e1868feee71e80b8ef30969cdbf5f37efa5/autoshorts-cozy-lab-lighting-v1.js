/* M4-B25: laboratory profile; delegates existing-light lifecycle to B24. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.cozyLabLightingV1)throw Error('B25 already installed');root.K.cozyLabLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
 const base=Object.freeze({production:Object.freeze({key:3.2,fill:1.9,rim:1.15}),exploration:Object.freeze({key:4.1,fill:1.6,rim:1.75})});
 const neutral=Object.freeze({key:'#fff6ed',fill:'#eef5ff',rim:'#edf7ff'});
 function obj(x,name){if(!x||typeof x!=='object'||Array.isArray(x))throw TypeError(name);return x;}
 function keys(x,allowed){for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function createPreset(options={}){
  obj(options,'options');keys(options,['mode','palette','intensities','tints']);
  const {mode='production',palette='neutral',intensities={},tints={}}=options;
  if(!Object.hasOwn(base,mode))throw Error('Unknown mode');if(!['neutral','preserve'].includes(palette))throw Error('Unknown palette');
  obj(intensities,'intensities');obj(tints,'tints');
  if(!K||!K.cozyWorkshopLightingV1||typeof K.cozyWorkshopLightingV1.createPreset!=='function')throw Error('B24 dependency missing');
  const p=K.cozyWorkshopLightingV1.createPreset({mode,intensities:{...base[mode],...intensities},tints:{...(palette==='neutral'?neutral:{}),...tints}});
  const plan=Object.freeze({...p.plan,environment:'laboratory',palette});
  function bind(lights,options={}){
   obj(lights,'lights');obj(options,'binding options');keys(options,['experimentLights']);
   const {experimentLights=[]}=options;if(!Array.isArray(experimentLights))throw TypeError('experimentLights must be an array');
   const protectedSet=new Set();const controlled=new Set(Object.values(lights));
   for(const light of experimentLights){if(!light||light.isLight!==true)throw TypeError('Invalid experiment light');if(protectedSet.has(light))throw Error('Duplicate experiment light');if(controlled.has(light))throw Error('Experiment light cannot be a laboratory lighting role');protectedSet.add(light);}
   // No new owner or mutation of experiment lights. B24 owns all controlled roles.
   const binding=p.bind(lights);
   return Object.freeze({apply:binding.apply,audit:binding.audit,release:binding.release,experimentLightCount:protectedSet.size});
  }
  return Object.freeze({plan,bind});
 }
 return Object.freeze({version:'1.0.0',presets:base,neutralTints:neutral,createPreset});
});

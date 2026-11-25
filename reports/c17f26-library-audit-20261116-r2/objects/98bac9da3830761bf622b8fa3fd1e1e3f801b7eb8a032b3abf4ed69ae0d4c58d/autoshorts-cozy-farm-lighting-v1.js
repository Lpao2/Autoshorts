/* M4-B26 — farm daylight, native sky OR explicit existing rig; no load side effects. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.cozyFarmLightingV1)throw Error('B26 already installed');root.K.cozyFarmLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
 const defaults=Object.freeze({production:Object.freeze({skyBlend:0.12,key:3.4,fill:1.45,rim:0.95}),exploration:Object.freeze({skyBlend:0.72,key:4.1,fill:1.35,rim:1.45})});
 const daylightTints=Object.freeze({key:'#fff1d7',fill:'#e6f1ff',rim:'#fff4e4'});
 function object(o,name){if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError(name);return o;}
 function keys(o,allowed){for(const k of Object.keys(o))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function finiteTime(t){if(t!==undefined&&!Number.isFinite(t))throw TypeError('Absolute time must be finite');}
 function createPreset(o={}){
  object(o,'options');keys(o,['mode','strategy','skyBlend','palette','intensities','tints']);
  const {mode='production',strategy='native-sky'}=o;if(!Object.hasOwn(defaults,mode))throw Error('Unknown mode');const d=defaults[mode];
  if(strategy==='native-sky'){
   for(const k of ['palette','intensities','tints'])if(Object.hasOwn(o,k))throw Error('Native sky cannot accept rig option: '+k);
   const blend=o.skyBlend===undefined?d.skyBlend:o.skyBlend;
   if(!Number.isFinite(blend)||blend<0||blend>(mode==='production'?0.45:1))throw RangeError('skyBlend outside mode limits');
   const plan=Object.freeze({mode,strategy,environment:'agricultural',skyFrom:'dia',skyTo:'tarde',skyBlend:blend});
   function apply(tc){finiteTime(tc);if(!K||typeof K.ceu!=='function')throw Error('Native K.ceu unavailable');K.ceu('dia','tarde',blend);return Object.freeze({status:'NATIVE_CALL_COMPLETED',visualVerified:false,skyBlend:blend});}
   return Object.freeze({plan,apply});
  }
  if(strategy!=='bound-rig')throw Error('Unknown strategy');if(Object.hasOwn(o,'skyBlend'))throw Error('Bound rig does not change sky');
  const {palette='preserve',intensities={},tints={}}=o;if(!['preserve','daylight'].includes(palette))throw Error('Unknown palette');object(intensities,'intensities');object(tints,'tints');
  if(!K||!K.cozyWorkshopLightingV1||typeof K.cozyWorkshopLightingV1.createPreset!=='function')throw Error('B24 dependency missing');
  const p=K.cozyWorkshopLightingV1.createPreset({mode,intensities:{key:d.key,fill:d.fill,rim:d.rim,...intensities},tints:{...(palette==='daylight'?daylightTints:{}),...tints}});
  const plan=Object.freeze({...p.plan,strategy,environment:'agricultural',palette});
  function bind(lights,options={}){
   object(lights,'lights');object(options,'binding options');keys(options,['protectedLights']);
   if(!lights.key||lights.key.isDirectionalLight!==true)throw TypeError('Agricultural sun/key must be DirectionalLight');
   const {protectedLights=[]}=options;if(!Array.isArray(protectedLights))throw TypeError('protectedLights must be array');const controlled=new Set(Object.values(lights)),seen=new Set();
   for(const l of protectedLights){if(!l||l.isLight!==true)throw TypeError('Invalid protected light');if(seen.has(l)||controlled.has(l))throw Error('Protected light cannot be repeated or controlled');seen.add(l);}
   const b=p.bind(lights);return Object.freeze({apply:b.apply,audit:b.audit,release:b.release,protectedLightCount:seen.size});
  }
  return Object.freeze({plan,bind});
 }
 return Object.freeze({version:'1.0.0',presets:defaults,daylightTints,createPreset});
});

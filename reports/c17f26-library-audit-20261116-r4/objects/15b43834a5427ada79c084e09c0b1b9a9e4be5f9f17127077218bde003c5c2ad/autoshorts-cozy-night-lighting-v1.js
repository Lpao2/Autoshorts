/* M4-B33: nighttime profiles; no new lights, renderer mutation or scene creation. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.cozyNightLightingV1)throw Error('B33 already installed');root.K.cozyNightLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
 const profile=(key,fill,rim,skyBlend)=>Object.freeze({key,fill,rim,skyBlend});
 const presets=Object.freeze({
  outdoor:Object.freeze({production:profile(1.65,.95,.65,1),exploration:profile(1.4,.55,.85,.95)}),
  street:Object.freeze({production:profile(2.4,1.15,.85,1),exploration:profile(2.8,.85,1.5,.95)}),
  interior:Object.freeze({production:profile(2.65,1.35,.8,null),exploration:profile(3.25,1.05,1.45,null)})});
 const palettes=Object.freeze({outdoor:Object.freeze({key:'#dce8ff',fill:'#c8dafa',rim:'#e6edff'}),street:Object.freeze({key:'#ffe4ba',fill:'#cdddf8',rim:'#e4ecff'}),interior:Object.freeze({key:'#ffefd8',fill:'#e5edff',rim:'#ffe2bd'})});
 const scenes=Object.freeze({outdoor:'natureza',street:'cidade',interior:'sala'});
 function obj(o,n){if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError(n);return o;}
 function keys(o,allowed){for(const k of Object.keys(o))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function time(t){if(!Number.isFinite(t))throw TypeError('Absolute time must be finite');return t;}
 function blend(v,mode){if(!Number.isFinite(v)||v<(mode==='production'?.8:.5)||v>1)throw RangeError('Night blend outside mode limits');return v;}
 function createPreset(o={}){
  obj(o,'options');keys(o,['setting','mode','strategy','skyBlend','transition','palette','intensities','tints']);
  const {setting='outdoor',mode='production'}=o;if(!Object.hasOwn(presets,setting))throw Error('Unknown night setting');if(!Object.hasOwn(presets[setting],mode))throw Error('Unknown mode');
  const strategy=o.strategy===undefined?(setting==='interior'?'bound-rig':'native-sky'):o.strategy,d=presets[setting][mode];
  const scenarioSpec=()=>({name:scenes[setting],options:{hora:'noite'}});
  if(strategy==='native-sky'){
   if(setting==='interior')throw Error('Native sky is not an interior lighting controller');for(const k of ['palette','intensities','tints'])if(Object.hasOwn(o,k))throw Error('Native sky cannot accept rig option: '+k);
   if(Object.hasOwn(o,'transition')&&Object.hasOwn(o,'skyBlend'))throw Error('Choose a fixed blend or a transition');
   let transition=null,fixed=null;
   if(Object.hasOwn(o,'transition')){const tr=obj(o.transition,'transition');keys(tr,['start','end','from','to']);const start=time(tr.start),end=time(tr.end);if(end<=start)throw RangeError('Invalid transition interval');transition=Object.freeze({start,end,from:blend(tr.from,mode),to:blend(tr.to,mode)});}
   else fixed=blend(o.skyBlend===undefined?d.skyBlend:o.skyBlend,mode);
   const plan=Object.freeze({environment:'night',setting,mode,strategy,skyFrom:'tarde',skyTo:'noite',skyBlend:fixed,transition});
   function sample(tc){time(tc);if(!transition)return fixed;const {start,end,from,to}=transition,u=Math.max(0,Math.min(1,(tc-start)/(end-start))),s=u*u*u*(10-15*u+6*u*u);return from+(to-from)*s;}
   function apply(tc){const v=sample(tc);if(!K||typeof K.ceu!=='function')throw Error('Native K.ceu unavailable');K.ceu('tarde','noite',v);return Object.freeze({status:'NATIVE_CALL_COMPLETED',visualVerified:false,skyBlend:v});}
   return Object.freeze({plan,scenarioSpec,sample,apply});
  }
  if(strategy!=='bound-rig')throw Error('Unknown strategy');for(const k of ['skyBlend','transition'])if(Object.hasOwn(o,k))throw Error('Bound rig does not change sky');
  const {palette='preserve',intensities={},tints={}}=o;if(!['preserve','cozy'].includes(palette))throw Error('Unknown palette');obj(intensities,'intensities');obj(tints,'tints');
  const lab=K&&K.cozyLabLightingV1;if(!lab||typeof lab.createPreset!=='function')throw Error('B25 dependency missing');
  const p=lab.createPreset({mode,palette:'preserve',intensities:{key:d.key,fill:d.fill,rim:d.rim,...intensities},tints:{...(palette==='cozy'?palettes[setting]:{}),...tints}});
  const plan=Object.freeze({...p.plan,environment:'night',setting,strategy,palette});
  function bind(lights,o={}){obj(o,'binding options');keys(o,['protectedLights']);const b=p.bind(lights,{experimentLights:o.protectedLights===undefined?[]:o.protectedLights});return Object.freeze({apply:tc=>{time(tc);return b.apply(tc)},audit:b.audit,release:b.release,protectedLightCount:b.experimentLightCount});}
  return Object.freeze({plan,scenarioSpec,bind});
 }
 return Object.freeze({version:'1.0.0',presets,palettes,createPreset});
});

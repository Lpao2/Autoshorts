/* M4-B29 — outdoor lighting profiles, no new lights or scene creation. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.cozyNatureLightingV1)throw Error('B29 already installed');root.K.cozyNatureLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
 const profile=(skyBlend,key,fill,rim)=>Object.freeze({skyBlend,key,fill,rim});
 const presets=Object.freeze({
 natureza:Object.freeze({production:profile(.18,3.2,1.45,1),exploration:profile(.65,4.0,1.4,1.6)}),
 floresta:Object.freeze({production:profile(.08,2.7,1.65,.85),exploration:profile(.48,3.5,1.6,1.35)}),
 praia:Object.freeze({production:profile(.10,3.6,1.65,1.1),exploration:profile(.78,4.4,1.5,1.8)}),
 deserto:Object.freeze({production:profile(.24,3.7,1.25,1.05),exploration:profile(.85,4.5,1.3,1.8)})});
 const palettes=Object.freeze({
 natureza:Object.freeze({key:'#fff2df',fill:'#e8f2ff',rim:'#fff6e9'}),
 floresta:Object.freeze({key:'#fff4df',fill:'#e9f4f1',rim:'#f4f7e5'}),
 praia:Object.freeze({key:'#fff7e8',fill:'#e4f3ff',rim:'#fff4e4'}),
 deserto:Object.freeze({key:'#ffe9c9',fill:'#e9f0ff',rim:'#fff0d5'})});
 function obj(x,n){if(!x||typeof x!=='object'||Array.isArray(x))throw TypeError(n);return x;}
 function keys(x,allowed){for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function createPreset(o={}){
  obj(o,'options');keys(o,['setting','mode','strategy','skyBlend','palette','intensities','tints']);
  const {setting='natureza',mode='production',strategy='native-sky'}=o;
  if(!Object.hasOwn(presets,setting))throw Error('Unknown natural setting');if(!Object.hasOwn(presets[setting],mode))throw Error('Unknown mode');
  const d=presets[setting][mode];const farm=K&&K.cozyFarmLightingV1;if(!farm||typeof farm.createPreset!=='function')throw Error('B26 dependency missing');
  const scenarioSpec=()=>({name:setting,options:{hora:'dia'}});
  if(strategy==='native-sky'){
   for(const k of ['palette','intensities','tints'])if(Object.hasOwn(o,k))throw Error('Native sky cannot accept rig option: '+k);
   const p=farm.createPreset({mode,strategy,skyBlend:o.skyBlend===undefined?d.skyBlend:o.skyBlend});
   return Object.freeze({plan:Object.freeze({...p.plan,environment:'natural',setting}),scenarioSpec,apply:p.apply});
  }
  if(strategy!=='bound-rig')throw Error('Unknown strategy');if(Object.hasOwn(o,'skyBlend'))throw Error('Bound rig does not change sky');
  const {palette='preserve',intensities={},tints={}}=o;if(!['preserve','cozy'].includes(palette))throw Error('Unknown palette');obj(intensities,'intensities');obj(tints,'tints');
  const p=farm.createPreset({mode,strategy,palette:'preserve',intensities:{key:d.key,fill:d.fill,rim:d.rim,...intensities},tints:{...(palette==='cozy'?palettes[setting]:{}),...tints}});
  const plan=Object.freeze({...p.plan,environment:'natural',setting,palette});
  return Object.freeze({plan,scenarioSpec,bind:p.bind});
 }
 return Object.freeze({version:'1.0.0',presets,palettes,createPreset});
});

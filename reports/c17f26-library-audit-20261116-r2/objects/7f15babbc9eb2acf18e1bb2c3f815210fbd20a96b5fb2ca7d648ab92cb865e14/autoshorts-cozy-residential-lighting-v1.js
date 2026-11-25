/* M4-B28 — residential lighting profiles. No side effects except namespace registration. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.cozyResidentialLightingV1)throw Error('B28 already installed');root.K.cozyResidentialLightingV1=factory(root.K);}})(typeof window!=='undefined'?window:null,function(K){'use strict';
const frozen=(key,fill,rim,ambient)=>Object.freeze({key,fill,rim,ambient});
const presets=Object.freeze({
 cozinha:Object.freeze({production:frozen(3.1,1.75,1.05,.65),exploration:frozen(4.0,1.6,1.7,.65)}),
 sala:Object.freeze({production:frozen(2.7,1.45,.85,.7),exploration:frozen(3.5,1.25,1.45,.65)}),
 casa:Object.freeze({production:frozen(3.0,1.6,1.0,.65),exploration:frozen(3.9,1.45,1.65,.6)})});
const palettes=Object.freeze({cozinha:Object.freeze({key:'#fff3e2',fill:'#eef4ff',rim:'#fff4e4',ambient:'#fff5e8'}),sala:Object.freeze({key:'#ffead2',fill:'#f2f1ff',rim:'#ffe4c8',ambient:'#fff0db'}),casa:Object.freeze({key:'#fff0db',fill:'#eaf2ff',rim:'#fff0df',ambient:'#f8f1e6'})});
function object(x,n){if(!x||typeof x!=='object'||Array.isArray(x))throw TypeError(n);return x;}
function keys(x,allowed){for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
function createPreset(options={}){
 object(options,'options');keys(options,['room','mode','hour','palette','intensities','tints']);
 const {room='cozinha',mode='production',hour='dia',palette='cozy',intensities={},tints={}}=options;
 if(!Object.hasOwn(presets,room))throw Error('Unknown room');if(!Object.hasOwn(presets[room],mode))throw Error('Unknown mode');if(!['dia','tarde'].includes(hour))throw Error('Unknown hour; night is a separate profile');if(!['cozy','preserve'].includes(palette))throw Error('Unknown palette');object(intensities,'intensities');object(tints,'tints');
 if(!K||!K.cozyLabLightingV1||typeof K.cozyLabLightingV1.createPreset!=='function')throw Error('B25 dependency missing');
 const p=K.cozyLabLightingV1.createPreset({mode,palette:'preserve',intensities:{...presets[room][mode],...intensities},tints:{...(palette==='cozy'?palettes[room]:{}),...tints}});
 const plan=Object.freeze({...p.plan,environment:'residential',room,hour,palette});
 function scenarioSpec(){return {name:room,options:{hora:hour}};}
 function bind(lights,options={}){object(options,'binding options');keys(options,['applianceLights']);const {applianceLights=[]}=options;const b=p.bind(lights,{experimentLights:applianceLights});return Object.freeze({apply:b.apply,audit:b.audit,release:b.release,applianceLightCount:b.experimentLightCount});}
 return Object.freeze({plan,scenarioSpec,bind});
}
return Object.freeze({version:'1.0.0',presets,palettes,createPreset});
});

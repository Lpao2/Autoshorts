/* M4-B36: stylized opaque metallic finishes, no scene or renderer mutation on load. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.stylizedMetalV1)throw Error('B36 already installed');root.K.stylizedMetalV1=factory(root.K,root.THREE);}})(typeof window!=='undefined'?window:null,function(K,T){'use strict';
 const finish=(color,metalness,roughness)=>Object.freeze({color,metalness,roughness});
 const pair=(production,exploration)=>Object.freeze({production,exploration});
 const presets=Object.freeze({
 steel:pair(finish('#a7b3bd',.70,.42),finish('#aebcc8',.88,.28)),
 aluminum:pair(finish('#c6cdd1',.65,.48),finish('#d5dce0',.82,.32)),
 copper:pair(finish('#c78359',.68,.43),finish('#dc946c',.87,.30)),
 brass:pair(finish('#c5a35f',.66,.46),finish('#dfb767',.85,.32)),
 castIron:pair(finish('#646d73',.43,.76),finish('#59636d',.64,.65)),
 paintedSteel:pair(finish('#69968b',.08,.57),finish('#548f9e',.14,.42))});
 const modes=['production','exploration'];
 function opts(o,allowed){if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('Expected options object');for(const k of Object.keys(o))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function num(x,name,min,max){if(!Number.isFinite(x)||x<min||x>max)throw RangeError(name+' outside ['+min+', '+max+']');return x;}
 function color(c){if(typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))throw TypeError('color must be #RRGGBB');return c.toLowerCase();}
 function describe(o={}){opts(o,['finish','mode','color','metalness','roughness','envMapIntensity']);const {finish:id='steel',mode='production'}=o;if(!Object.hasOwn(presets,id)||!modes.includes(mode))throw Error('Unknown finish or mode');const p=presets[id][mode];const m=num(o.metalness===undefined?p.metalness:o.metalness,'metalness',0,1),r=num(o.roughness===undefined?p.roughness:o.roughness,'roughness',.08,1);if(mode==='production'&&(m>.85||r<.32))throw RangeError('Production requires metalness <= .85 and roughness >= .32');if(id==='paintedSteel'&&m>.25)throw RangeError('Painted surface must remain predominantly dielectric');return Object.freeze({finish:id,mode,color:color(o.color===undefined?p.color:o.color),metalness:m,roughness:r,envMapIntensity:num(o.envMapIntensity===undefined?1:o.envMapIntensity,'envMapIntensity',0,2)});}
 function requireThree(){if(!T||typeof T.MeshStandardMaterial!=='function')throw Error('Three.js MeshStandardMaterial required');}
 function create(o={}){const d=describe(o);requireThree();return new T.MeshStandardMaterial({color:d.color,metalness:d.metalness,roughness:d.roughness,envMapIntensity:d.envMapIntensity,flatShading:false,transparent:false,opacity:1});}
 // Deliberately strict: only untextured opaque standard materials; avoid physical/transmission surprises.
 const maps=['map','metalnessMap','roughnessMap','normalMap','bumpMap','displacementMap','alphaMap','aoMap','lightMap'];
 function checkSource(m){if(!m||m.isMeshStandardMaterial!==true||m.isMeshPhysicalMaterial===true||m.transparent||m.opacity!==1||m.alphaTest>0||m.alphaHash||m.vertexColors||m.wireframe||m.visible===false||m.depthWrite===false||maps.some(k=>m[k]!=null)||typeof m.clone!=='function')throw TypeError('Expected opaque, visible, untextured MeshStandardMaterial (no vertex colors or alpha mask)');}
 function cloneWithFinish(source,o={}){const d=describe(o);requireThree();checkSource(source);const m=source.clone();if(m===source||!m.color||typeof m.color.set!=='function')throw Error('Invalid material clone');m.color.set(d.color);m.metalness=d.metalness;m.roughness=d.roughness;m.envMapIntensity=d.envMapIntensity;return m;}
 function audit(material,{scene}={}){if(!material||material.isMeshStandardMaterial!==true)throw TypeError('Standard material required');const warnings=[];if(!Number.isFinite(material.metalness)||material.metalness<0||material.metalness>1||!Number.isFinite(material.roughness)||material.roughness<0||material.roughness>1)warnings.push('INVALID_PBR_RANGE');if(material.transparent||material.opacity!==1)warnings.push('NON_OPAQUE');if(material.metalness>=.6&&!material.envMap&&!(scene&&scene.environment))warnings.push('REFLECTION_ENVIRONMENT_MISSING');if(material.roughness<.2)warnings.push('SHARP_REFLECTION_RISK');if(material.metalness>=.6&&material.envMapIntensity===0)warnings.push('ENVIRONMENT_INTENSITY_ZERO');return Object.freeze({warnings:Object.freeze(warnings),ok:!warnings.includes('INVALID_PBR_RANGE')&&!warnings.includes('NON_OPAQUE'),visualVerified:false});}
 return Object.freeze({version:'1.0.0',presets,describe,create,cloneWithFinish,audit});
});

/* M4-B37: opaque dielectric finishes; independent of K.mat; no scene mutation. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.stylizedPlasticV1)throw Error('B37 already installed');root.K.stylizedPlasticV1=factory(root.K,root.THREE);}})(typeof window!=='undefined'?window:null,function(K,T){'use strict';
 const finish=(color,roughness)=>Object.freeze({color,roughness,metalness:0});
 const pair=(production,exploration)=>Object.freeze({production,exploration});
 const presets=Object.freeze({
 abs:pair(finish('#6b9790',.48),finish('#4b9bab',.31)),
 polypropylene:pair(finish('#c3cbb9',.59),finish('#a9cbbd',.43)),
 nylon:pair(finish('#e3d7b6',.61),finish('#eedbb0',.47)),
 rigidPVC:pair(finish('#899da9',.55),finish('#789eae',.38)),
 rubber:pair(finish('#40494b',.85),finish('#303b40',.72)),
 opaqueSilicone:pair(finish('#c9a9a0',.72),finish('#dcaca6',.56))});
 function opts(o,allowed){if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('Expected options object');for(const k of Object.keys(o))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function num(x,name,min,max){if(!Number.isFinite(x)||x<min||x>max)throw RangeError(name+' outside ['+min+', '+max+']');return x;}
 function color(c){if(typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))throw TypeError('color must be #RRGGBB');return c.toLowerCase();}
 function floor(id,mode){return id==='rubber'?(mode==='production'?.65:.5):id==='opaqueSilicone'?(mode==='production'?.5:.35):mode==='production'?.35:.18;}
 function describe(o={}){opts(o,['finish','mode','color','roughness','envMapIntensity']);const {finish:id='abs',mode='production'}=o;if(!Object.hasOwn(presets,id)||!['production','exploration'].includes(mode))throw Error('Unknown finish or mode');const p=presets[id][mode];return Object.freeze({finish:id,mode,color:color(o.color===undefined?p.color:o.color),metalness:0,roughness:num(o.roughness===undefined?p.roughness:o.roughness,'roughness',floor(id,mode),1),envMapIntensity:num(o.envMapIntensity===undefined?1:o.envMapIntensity,'envMapIntensity',0,2)});}
 function requireThree(){if(!T||typeof T.MeshStandardMaterial!=='function')throw Error('Three.js MeshStandardMaterial required');}
 function create(o={}){const d=describe(o);requireThree();return new T.MeshStandardMaterial({color:d.color,metalness:0,roughness:d.roughness,envMapIntensity:d.envMapIntensity,flatShading:false,transparent:false,opacity:1});}
 const maps=['map','metalnessMap','roughnessMap','normalMap','bumpMap','displacementMap','alphaMap','aoMap','lightMap'];
 function checkSource(m){if(!m||m.isMeshStandardMaterial!==true||m.isMeshPhysicalMaterial===true||m.transparent||m.opacity!==1||m.alphaTest>0||m.alphaHash||m.vertexColors||m.wireframe||m.visible===false||m.depthWrite===false||maps.some(k=>m[k]!=null)||typeof m.clone!=='function')throw TypeError('Expected opaque, visible, untextured MeshStandardMaterial (no vertex colors or alpha mask)');}
 function cloneWithFinish(source,o={}){const d=describe(o);requireThree();checkSource(source);const m=source.clone();if(m===source||!m.color||m.color===source.color||typeof m.color.set!=='function')throw Error('Invalid material clone');m.color.set(d.color);m.metalness=0;m.roughness=d.roughness;m.envMapIntensity=d.envMapIntensity;return m;}
 function audit(material,o={}){opts(o,['finish','mode']);const {finish:id='abs',mode='production'}=o;describe({finish:id,mode});if(!material||material.isMeshStandardMaterial!==true)throw TypeError('Standard material required');const warnings=[];if(!Number.isFinite(material.metalness)||material.metalness<0||material.metalness>1||!Number.isFinite(material.roughness)||material.roughness<0||material.roughness>1||!Number.isFinite(material.envMapIntensity)||material.envMapIntensity<0||material.envMapIntensity>2)warnings.push('INVALID_PBR_RANGE');if(material.transparent||material.opacity!==1||material.alphaTest>0||material.alphaHash||material.alphaMap||material.isMeshPhysicalMaterial)warnings.push('NON_OPAQUE_OR_UNSUPPORTED');if(material.metalness!==0||material.metalnessMap)warnings.push('NON_DIELECTRIC');if(material.roughness<floor(id,mode))warnings.push('EXCESSIVE_GLOSS');if(material.roughnessMap||material.map||material.normalMap||material.bumpMap||material.displacementMap||material.vertexColors||material.aoMap||material.lightMap)warnings.push('UNVERIFIED_SURFACE_MAP');if(material.emissiveIntensity>0&&material.emissive&&typeof material.emissive.getHex==='function'&&material.emissive.getHex()!==0)warnings.push('EMISSIVE_SURFACE_REVIEW');return Object.freeze({warnings:Object.freeze(warnings),ok:warnings.length===0,visualVerified:false});}
 return Object.freeze({version:'1.0.0',presets,describe,create,cloneWithFinish,audit});
});

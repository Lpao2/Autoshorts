/* M4-B38: opaque stylized wood finishes; independent of K.mat; no scene mutation. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.stylizedWoodV1)throw Error('B38 already installed');root.K.stylizedWoodV1=factory(root.K,root.THREE);}})(typeof window!=='undefined'?window:null,function(K,T){'use strict';
 const finish=(color,roughness)=>Object.freeze({color,roughness,metalness:0});
 const pair=(production,exploration)=>Object.freeze({production,exploration});
 const presets=Object.freeze({
 pine:pair(finish('#d6b47f',.72),finish('#e2c18b',.59)),
 oak:pair(finish('#b98d5c',.68),finish('#c49965',.53)),
 walnut:pair(finish('#80583e',.65),finish('#98613f',.46)),
 plywood:pair(finish('#c5a67e',.78),finish('#d8b991',.66)),
 mdf:pair(finish('#b49c80',.88),finish('#c1a589',.76)),
 varnishedWood:pair(finish('#bb8653',.46),finish('#cf9558',.30))});
 function opts(o,allowed){if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('Expected options object');for(const k of Object.keys(o))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function num(x,name,min,max){if(!Number.isFinite(x)||x<min||x>max)throw RangeError(name+' outside ['+min+', '+max+']');return x;}
 function color(c){if(typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))throw TypeError('color must be #RRGGBB');return c.toLowerCase();}
 function floor(id,mode){return id==='mdf'?(mode==='production'?.75:.60):id==='plywood'?(mode==='production'?.60:.45):id==='varnishedWood'?(mode==='production'?.35:.22):mode==='production'?.5:.38;}
 function describe(o={}){opts(o,['finish','mode','color','roughness','envMapIntensity']);const {finish:id='oak',mode='production'}=o;if(!Object.hasOwn(presets,id)||!['production','exploration'].includes(mode))throw Error('Unknown finish or mode');const p=presets[id][mode];return Object.freeze({finish:id,mode,color:color(o.color===undefined?p.color:o.color),metalness:0,roughness:num(o.roughness===undefined?p.roughness:o.roughness,'roughness',floor(id,mode),1),envMapIntensity:num(o.envMapIntensity===undefined?1:o.envMapIntensity,'envMapIntensity',0,2)});}
 function requireThree(){if(!T||typeof T.MeshStandardMaterial!=='function')throw Error('Three.js MeshStandardMaterial required');}
 function create(o={}){const d=describe(o);requireThree();return new T.MeshStandardMaterial({color:d.color,metalness:0,roughness:d.roughness,envMapIntensity:d.envMapIntensity,flatShading:false,transparent:false,opacity:1});}
 // Caller owns each texture. Linear scalar texture multiplies the sRGB base color
 // after conversion to linear; no external images or global random state.
 const generated=new WeakSet();
 function createGrainTexture(o={}){
   opts(o,['seed','axis','strength']);const {seed=1,axis='u',strength=.16}=o;
   if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw RangeError('seed must be uint32');
   if(axis!=='u'&&axis!=='v')throw Error('axis must be u or v');num(strength,'strength',0,.35);
   if(!T||typeof T.DataTexture!=='function'||T.RGBAFormat===undefined||T.UnsignedByteType===undefined||T.RepeatWrapping===undefined||T.LinearFilter===undefined||T.LinearMipmapLinearFilter===undefined||T.NoColorSpace===undefined)throw Error('Three.js DataTexture interface required');
   const size=128,data=new Uint8Array(size*size*4);let state=seed>>>0;
   const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
   const p=[rand(),rand(),rand(),rand()].map(x=>2*Math.PI*x),tau=2*Math.PI;
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const along=(axis==='u'?x:y)/size,across=(axis==='u'?y:x)/size;
     const wav=.045*Math.sin(tau*along+p[0])+.012*Math.sin(tau*3*along+p[1]);
     const t=across+wav;
     const band=.50+.25*Math.sin(tau*9*t+p[2])+.17*Math.sin(tau*19*t+p[3])+.08*Math.sin(tau*31*t+p[0]);
     const v=Math.round(255*(1-strength*Math.max(0,Math.min(1,band))));
     const k=(y*size+x)*4;data[k]=data[k+1]=data[k+2]=v;data[k+3]=255;
   }
   const tex=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);
   tex.colorSpace=T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;generated.add(tex);return tex;
 }
 const maps=['map','metalnessMap','roughnessMap','normalMap','bumpMap','displacementMap','alphaMap','aoMap','lightMap'];
 function checkSource(m){if(!m||m.isMeshStandardMaterial!==true||m.isMeshPhysicalMaterial===true||m.transparent||m.opacity!==1||m.alphaTest>0||m.alphaHash||m.vertexColors||m.wireframe||m.visible===false||m.depthWrite===false||maps.some(k=>m[k]!=null)||typeof m.clone!=='function')throw TypeError('Expected opaque, visible, untextured MeshStandardMaterial (no vertex colors or alpha mask)');}
 function cloneWithFinish(source,o={}){const d=describe(o);requireThree();checkSource(source);const m=source.clone();if(m===source||!m.color||m.color===source.color||typeof m.color.set!=='function')throw Error('Invalid material clone');m.color.set(d.color);m.metalness=0;m.roughness=d.roughness;m.envMapIntensity=d.envMapIntensity;return m;}
 function audit(material,o={}){opts(o,['finish','mode']);const {finish:id='oak',mode='production'}=o;describe({finish:id,mode});if(!material||material.isMeshStandardMaterial!==true)throw TypeError('Standard material required');const warnings=[];if(!Number.isFinite(material.metalness)||material.metalness<0||material.metalness>1||!Number.isFinite(material.roughness)||material.roughness<0||material.roughness>1||!Number.isFinite(material.envMapIntensity)||material.envMapIntensity<0||material.envMapIntensity>2)warnings.push('INVALID_PBR_RANGE');if(material.transparent||material.opacity!==1||material.alphaTest>0||material.alphaHash||material.alphaMap||material.isMeshPhysicalMaterial)warnings.push('NON_OPAQUE_OR_UNSUPPORTED');if(material.metalness!==0||material.metalnessMap)warnings.push('NON_DIELECTRIC');if(material.visible===false||material.depthWrite===false||material.wireframe)warnings.push('UNSUPPORTED_DISPLAY_STATE');if(material.roughness<floor(id,mode))warnings.push('EXCESSIVE_GLOSS');if(material.roughnessMap||(material.map&&!generated.has(material.map))||material.normalMap||material.bumpMap||material.displacementMap||material.vertexColors||material.aoMap||material.lightMap)warnings.push('UNVERIFIED_SURFACE_MAP');if(material.emissiveIntensity>0&&material.emissive&&typeof material.emissive.getHex==='function'&&material.emissive.getHex()!==0)warnings.push('EMISSIVE_SURFACE_REVIEW');return Object.freeze({warnings:Object.freeze(warnings),ok:warnings.length===0,visualVerified:false});}
 return Object.freeze({version:'1.0.0',presets,describe,create,createGrainTexture,cloneWithFinish,audit});
});

/* M4-B39: opaque stylized natural finishes; independent of K.mat; no scene mutation. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root&&root.K){if(root.K.stylizedNaturalV1)throw Error('B39 already installed');root.K.stylizedNaturalV1=factory(root.K,root.THREE);}})(typeof window!=='undefined'?window:null,function(K,T){'use strict';
 const finish=(color,roughness)=>Object.freeze({color,roughness,metalness:0});
 const pair=(production,exploration)=>Object.freeze({production,exploration});
 const presets=Object.freeze({
 stone:pair(finish('#909a98',.86),finish('#879195',.73)),
 sandstone:pair(finish('#c7ab80',.91),finish('#d4ae79',.80)),
 sand:pair(finish('#d8c49c',.96),finish('#e1c397',.88)),
 soil:pair(finish('#80634d',.95),finish('#916b4d',.85)),
 grass:pair(finish('#75965d',.92),finish('#7ba54f',.82)),
 clay:pair(finish('#b47d61',.83),finish('#c88260',.68))});
 const patterns=Object.freeze({stone:[8,32,.66],sandstone:[4,20,.52],sand:[16,64,.72],soil:[8,48,.48],grass:[12,48,.58],clay:[4,16,.28]});
 function opts(o,allowed){if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('Expected options object');for(const k of Object.keys(o))if(!allowed.includes(k))throw Error('Unknown option: '+k);}
 function num(x,name,min,max){if(!Number.isFinite(x)||x<min||x>max)throw RangeError(name+' outside ['+min+', '+max+']');return x;}
 function color(c){if(typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))throw TypeError('color must be #RRGGBB');return c.toLowerCase();}
 function floor(id,mode){return (id==='clay'?[.65,.50]:id==='stone'?[.72,.60]:[.80,.70])[mode==='production'?0:1];}
 function describe(o={}){opts(o,['finish','mode','color','roughness','envMapIntensity']);const {finish:id='stone',mode='production'}=o;if(!Object.hasOwn(presets,id)||!['production','exploration'].includes(mode))throw Error('Unknown finish or mode');const p=presets[id][mode];return Object.freeze({finish:id,mode,color:color(o.color===undefined?p.color:o.color),metalness:0,roughness:num(o.roughness===undefined?p.roughness:o.roughness,'roughness',floor(id,mode),1),envMapIntensity:num(o.envMapIntensity===undefined?1:o.envMapIntensity,'envMapIntensity',0,2)});}
 function requireThree(){if(!T||typeof T.MeshStandardMaterial!=='function')throw Error('Three.js MeshStandardMaterial required');}
 function create(o={}){const d=describe(o);requireThree();return new T.MeshStandardMaterial({color:d.color,metalness:0,roughness:d.roughness,envMapIntensity:d.envMapIntensity,flatShading:false,transparent:false,opacity:1});}
 // Optional periodic scalar color modulation, never a displacement or geometry map.
 const generated=new WeakMap();
 function createSurfaceTexture(o={}){
   opts(o,['finish','seed','strength']);const {finish:id='stone',seed=1,strength=.18}=o;
   if(!Object.hasOwn(patterns,id))throw Error('Unknown texture finish');
   if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw RangeError('seed must be uint32');
   num(strength,'strength',0,.35);
   if(!T||typeof T.DataTexture!=='function'||T.RGBAFormat===undefined||T.UnsignedByteType===undefined||T.RepeatWrapping===undefined||T.LinearFilter===undefined||T.LinearMipmapLinearFilter===undefined||T.NoColorSpace===undefined)throw Error('Three.js DataTexture interface required');
   const size=128,data=new Uint8Array(size*size*4);let state=seed>>>0;
   const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
   const [n,m,weight]=patterns[id];
   const lattice=k=>Float64Array.from({length:k*k},rand);
   const lo=lattice(n),hi=lattice(m);
   function noise(table,k,u,v){const x=u*k,y=v*k,ix=Math.floor(x),iy=Math.floor(y),s=x-ix,t=y-iy;const smooth=q=>q*q*(3-2*q);const a=smooth(s),b=smooth(t);const at=(i,j)=>table[((j%k+k)%k)*k+((i%k+k)%k)];return (1-b)*((1-a)*at(ix,iy)+a*at(ix+1,iy))+b*((1-a)*at(ix,iy+1)+a*at(ix+1,iy+1));}
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const u=x/size,v=y/size;const value=(1-weight)*noise(lo,n,u,v)+weight*noise(hi,m,u,v);
     const q=Math.round(255*(1-strength*value));const k=(y*size+x)*4;data[k]=data[k+1]=data[k+2]=q;data[k+3]=255;
   }
   const tex=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);
   tex.colorSpace=T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;generated.set(tex,id);return tex;
 }
 const maps=['map','metalnessMap','roughnessMap','normalMap','bumpMap','displacementMap','alphaMap','aoMap','lightMap'];
 function checkSource(m){if(!m||m.isMeshStandardMaterial!==true||m.isMeshPhysicalMaterial===true||m.transparent||m.opacity!==1||m.alphaTest>0||m.alphaHash||m.vertexColors||m.wireframe||m.visible===false||m.depthWrite===false||maps.some(k=>m[k]!=null)||typeof m.clone!=='function')throw TypeError('Expected opaque, visible, untextured MeshStandardMaterial (no vertex colors or alpha mask)');}
 function cloneWithFinish(source,o={}){const d=describe(o);requireThree();checkSource(source);const m=source.clone();if(m===source||!m.color||m.color===source.color||typeof m.color.set!=='function')throw Error('Invalid material clone');m.color.set(d.color);m.metalness=0;m.roughness=d.roughness;m.envMapIntensity=d.envMapIntensity;return m;}
 function audit(material,o={}){opts(o,['finish','mode']);const {finish:id='stone',mode='production'}=o;describe({finish:id,mode});if(!material||material.isMeshStandardMaterial!==true)throw TypeError('Standard material required');const warnings=[];if(!Number.isFinite(material.metalness)||material.metalness<0||material.metalness>1||!Number.isFinite(material.roughness)||material.roughness<0||material.roughness>1||!Number.isFinite(material.envMapIntensity)||material.envMapIntensity<0||material.envMapIntensity>2)warnings.push('INVALID_PBR_RANGE');if(material.transparent||material.opacity!==1||material.alphaTest>0||material.alphaHash||material.alphaMap||material.isMeshPhysicalMaterial)warnings.push('NON_OPAQUE_OR_UNSUPPORTED');if(material.metalness!==0||material.metalnessMap)warnings.push('NON_DIELECTRIC');if(material.visible===false||material.depthWrite===false||material.wireframe)warnings.push('UNSUPPORTED_DISPLAY_STATE');if(material.roughness<floor(id,mode))warnings.push('EXCESSIVE_GLOSS');if(material.map&&generated.has(material.map)&&generated.get(material.map)!==id)warnings.push('TEXTURE_FINISH_MISMATCH');if(material.roughnessMap||(material.map&&!generated.has(material.map))||material.normalMap||material.bumpMap||material.displacementMap||material.vertexColors||material.aoMap||material.lightMap)warnings.push('UNVERIFIED_SURFACE_MAP');if(material.emissiveIntensity>0&&material.emissive&&typeof material.emissive.getHex==='function'&&material.emissive.getHex()!==0)warnings.push('EMISSIVE_SURFACE_REVIEW');return Object.freeze({warnings:Object.freeze(warnings),ok:warnings.length===0,visualVerified:false});}
 return Object.freeze({version:'1.0.0',presets,describe,create,createSurfaceTexture,cloneWithFinish,audit});
});

// Measure actual 3D subject pixels, not just its projected bounding box.
(function(root){'use strict';
function measure(T,renderer,scene,camera,target){
 if(!target?.isObject3D)throw Error('Visibility requires an actual story object');
 const selected=new Set();target.traverse(o=>{if(o.isMesh)selected.add(o);});
 const original=[],materials=[],rt=new T.WebGLRenderTarget(96,160,{depthBuffer:true});
 const saved={target:renderer.getRenderTarget(),background:scene.background,fog:scene.fog,override:scene.overrideMaterial,color:renderer.getClearColor(new T.Color()),alpha:renderer.getClearAlpha()};
 function pass(amodal){
  for(const [o,m]of original){
   const ref=Array.isArray(m)?m[0]:m,hit=selected.has(o),transparent=!hit&&(amodal||(ref?.transparent&&ref.opacity<.5));
   const material=new T.MeshBasicMaterial({color:hit?0xffffff:0x000000,side:ref?.side??T.FrontSide,transparent,opacity:transparent?0:1,depthWrite:!transparent,depthTest:true,toneMapped:false,fog:false});
   materials.push(material);o.material=material;
  }
  renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,1);renderer.clear();renderer.render(scene,camera);
  const pixels=new Uint8Array(96*160*4);renderer.readRenderTargetPixels(rt,0,0,96,160,pixels);
  let count=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>127&&pixels[i+1]>127&&pixels[i+2]>127)count++;
  return {count,pixels};
 }
 try{
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
  const actual=new Uint8Array(96*160*4);renderer.readRenderTargetPixels(rt,0,0,96,160,actual);
  scene.traverse(o=>{if(o.isMesh)original.push([o,o.material]);});scene.background=new T.Color(0);scene.fog=null;scene.overrideMaterial=null;
  const v=pass(false),a=pass(true),visible=v.count,amodal=a.count,ratio=amodal?visible/amodal:0;
  let sum=0;for(let i=0;i<v.pixels.length;i+=4)if(v.pixels[i]>127&&v.pixels[i+1]>127&&v.pixels[i+2]>127)sum+=(.2126*actual[i]+.7152*actual[i+1]+.0722*actual[i+2])/255;
  const luminance=visible?sum/visible:0,reason=amodal<4?'below_measurement_resolution':visible<4||ratio<.15?'occluded':luminance<.006?'unlit':null;
  return {visible_pixels:visible,projected_pixels:amodal,visible_fraction:ratio,subject_luminance:luminance,measurable:amodal>=4,reason,passed:amodal<4?null:reason===null};
 }finally{
  for(const [o,m]of original)o.material=m;
  scene.background=saved.background;scene.fog=saved.fog;scene.overrideMaterial=saved.override;
  renderer.setRenderTarget(saved.target);renderer.setClearColor(saved.color,saved.alpha);
  for(const m of materials)m.dispose();rt.dispose();
 }
}
const api={measure};if(typeof module!=='undefined')module.exports=api;
root.AutoShortsSubjectVisibilityV1=api;
})(typeof window==='undefined'?globalThis:window);

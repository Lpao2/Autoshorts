// AutoShorts arrow glyphs: thick shafts and absolute-time directional emphasis.
(function(root){
'use strict';
function enabled(policy){return !!policy && policy.annotations!==false && policy.annotations!=='legacy' && (['readable-v1','readable-v2'].includes(policy.annotations)||policy.transitions==='continuous-v1');}
function motionSignature(object){
 const rounded=values=>values.map(v=>typeof v==='number'?Math.round(v*1e6)/1e6:v),parts=[];
 object.updateWorldMatrix(true,true);
 object.traverse(o=>{
  // Directional markers and camera-adaptive glyph widths are annotations,
  // not evidence that the physical mechanism moved.
  let arrow=null;for(let p=o;p;p=p.parent)if(p.type==='ArrowHelper'){arrow=p;break;}
  if(arrow&&o!==arrow)return;
  parts.push([o.visible,...rounded(o.position.toArray()),...rounded(o.quaternion.toArray()),...rounded(o.scale.toArray()),...(arrow?[arrow.cone.position.y]:[])]);
 });
 return JSON.stringify({parts,world:rounded(object.matrixWorld.elements)});
}
function createAPI(T){
 const geometry=new T.CylinderGeometry(1,1,1,8),markerGeometry=new T.ConeGeometry(.5,1,8),up=new T.Vector3(0,1,0),states=new WeakMap();
 function enhance(arrow,camera,height=1920,time=0){
  if(arrow?.type!=='ArrowHelper'||arrow.userData.mpArrowReadability===false)return null;
  let state=states.get(arrow);
  if(!state){
   const shaft=new T.Mesh(geometry,new T.MeshBasicMaterial({color:arrow.line.material.color,toneMapped:false}));
   const marker=new T.Mesh(markerGeometry,new T.MeshBasicMaterial({toneMapped:false}));
   shaft.name='annotation-readable-shaft';marker.name='annotation-direction-marker';arrow.add(shaft,marker);
   state={shaft,marker,headLength:arrow.cone.scale.y,headWidth:arrow.cone.scale.x};states.set(arrow,state);arrow.userData.mpArrowGlyph={version:2};
   const original=arrow.setLength;
   arrow.setLength=function(length,headLength=length*.2,headWidth=headLength*.2){
    state.headLength=headLength;state.headWidth=headWidth;
    return original.call(this,length,headLength,headWidth);
   };
  }
  const length=arrow.cone.position.y;
  if(!Number.isFinite(length)||length<=1e-5){state.shaft.visible=state.marker.visible=false;return null;}
  camera.updateMatrixWorld(true);arrow.updateWorldMatrix(true,false);
  const origin=arrow.getWorldPosition(new T.Vector3());
  const view=origin.clone().applyMatrix4(camera.matrixWorldInverse);
  const scale=arrow.getWorldScale(new T.Vector3());
  const pixel=camera.isPerspectiveCamera?2*Math.max(camera.near,-view.z)*Math.tan(T.MathUtils.degToRad(camera.fov/2))/(camera.zoom*height):Math.abs(camera.top-camera.bottom)/(camera.zoom*height);
  const localPixel=pixel/Math.max(1e-6,Math.min(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z)));
  // Preserve endpoints/magnitudes. Animation emphasizes direction, never pulses force.
  const headWidth=.8*Math.min(length*.95,Math.max(state.headWidth*2.8,60*localPixel));
  const headLength=.8*Math.min(length*.42,Math.max(state.headLength*1.5,32*localPixel));
  const radius=.8*Math.min(length*.14,Math.max((headWidth/.8)*.14,10*localPixel));
  arrow.cone.scale.set(headWidth,headLength,headWidth);arrow.cone.updateMatrix();
  const shaftLength=Math.max(0,length-headLength),shaft=state.shaft;
  shaft.visible=true;shaft.scale.set(radius,shaftLength,radius);shaft.position.copy(up).multiplyScalar(shaftLength/2);
  const optical=arrow.userData.annotationKind==='optical-image';
  const motion=arrow.userData.mpArrowMotion!==false&&!optical;
  const phase=((time*.8)%1+1)%1;
  const marker=state.marker;marker.visible=motion;
  marker.position.set(0,shaftLength*(.2+.6*phase),0);
  marker.scale.set(radius*3.1,Math.min(shaftLength*.22,radius*4),radius*3.1);
  for(const mesh of [shaft,marker]){
   mesh.material.color.copy(arrow.line.material.color);mesh.material.opacity=arrow.line.material.opacity;
   mesh.material.transparent=arrow.line.material.transparent;mesh.material.depthTest=arrow.line.material.depthTest;
  }
  marker.material.color.lerp(new T.Color(0xffffff),.65);
  arrow.line.visible=false;
  return {length,headWidth,headLength,shaftDiameter:radius*2,markerY:marker.position.y,motion};
 }
 function apply(scene,camera,height,time=0){let count=0;scene.traverse(o=>{if(o.type==='ArrowHelper'&&enhance(o,camera,height,time))count++;});return count;}
 return {enhance,apply,motionSignature};
}
if(typeof module!=='undefined')module.exports={createAPI,enabled};
if(root.K&&root.THREE){
 const K=root.K,T=root.THREE,api=createAPI(T),render=K.render,seta=K.seta;
 K.seta=function(color,thickness=1){
  if(!enabled(K.tl?.roteiro?.direcaoVisual))return seta.call(this,color,thickness);
  const arrow=new T.ArrowHelper(new T.Vector3(0,1,0),new T.Vector3(),1,color??K.cores.vermelho,.2*thickness,.14*thickness);
  arrow.userData.annotationKind='force';arrow.visible=false;K.scene.add(arrow);
  return K.componente({esconder(){arrow.visible=false;},em(origin,direction,length,t){
   if(t<0)return;arrow.visible=length>1e-5;
   arrow.position.fromArray(origin);arrow.setDirection(new T.Vector3(...direction).normalize());
   arrow.setLength(length,Math.min(length*.25,.2*thickness),Math.min(length*.2,.14*thickness));
  }});
 };
 K.render=function(...args){
  if(enabled(K.tl?.roteiro?.direcaoVisual))api.apply(K.scene,K.camera,K.canvas?.height||1920,K.tc??0);
  return render.apply(this,args);
 };
 K.annotationReadabilityV1=api;
}
})(typeof window==='undefined'?globalThis:window);

// Camera-owning catalog actions run on a private camera, without fighting the kit.
(function(root){
'use strict';
function createAPI(K){
 function create(factory){
  if(typeof factory!=='function'||!K.camera?.isPerspectiveCamera)throw Error('Camera factory required');
  const camera=K.camera.clone(),controller=factory(camera);
  if(typeof controller?.aplicar!=='function')throw Error('Catalog action must expose aplicar');
  function apply(time){
   if(!Number.isFinite(time)||time<0)throw Error('Invalid absolute camera action time');
   const result=controller.aplicar(time),main=K.camera;
   main.position.copy(camera.position);main.quaternion.copy(camera.quaternion);
   for(const key of ['fov','near','far','zoom','aspect'])main[key]=camera[key];
   main.up.copy(camera.up);main.clearViewOffset();main.updateProjectionMatrix();main.updateMatrixWorld(true);
   return result;
  }
  return Object.freeze({camera,controller,apply});
 }
 return Object.freeze({version:1,create});
}
if(typeof module!=='undefined')module.exports={createAPI};
if(root.K)root.K.cameraIsoladaV1=createAPI(root.K);
})(typeof window==='undefined'?globalThis:window);

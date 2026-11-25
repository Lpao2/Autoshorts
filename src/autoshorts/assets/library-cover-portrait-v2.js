 // Fit and crop using the actual projected head, independently of the hook camera.
 let facePixels;
 const hiddenPortraitMeshes = [];
 if (actor?.g?.isObject3D && K.direcaoVisualV1) {
  actor.g.updateWorldMatrix(true, true);
  function visibleMeshes(root) {
   const meshes = [];
   root?.traverseVisible(node => {
    if (!node.isMesh || !node.geometry) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    if (materials.some(material => material?.visible && material.opacity > 0)) meshes.push(node);
   });
   return meshes;
  }
  const actorMeshes = visibleMeshes(actor.g), headMeshes = new Set(visibleMeshes(head));
  const geometryBox = new T.Box3(), body = new T.Box3(), face = new T.Box3();
  for (const mesh of actorMeshes) {
   geometryBox.setFromObject(mesh,true);
   body.union(geometryBox);
   if (headMeshes.has(mesh)) face.union(geometryBox);
  }
  const height = body.max.y - body.min.y;
  const faceOnly = !face.isEmpty() && face.max.y-face.min.y <= .55*height;
  if (!faceOnly) {
   face.copy(body);
   face.min.y = face.max.y - .28*height;
   const inset = .12*(face.max.x-face.min.x);
   face.min.x += inset;
   face.max.x -= inset;
  }
  if (!face.isEmpty() && height > .05) {
   K.direcaoVisualV1.fitCamera(K.camera, [face], {
    direction:[.03,.02,1], rect:[.26,.37,.74,.63], fov:37, maxDistance:250,
   });
   const {width, height: pixelsHigh} = K.renderer.domElement;
   const x = [], y = [];
   for (const a of [face.min.x, face.max.x])
    for (const b of [face.min.y, face.max.y])
     for (const c of [face.min.z, face.max.z]) {
      const p = new T.Vector3(a,b,c).project(K.camera);
      x.push((p.x+1)*width/2);
      y.push((1-p.y)*pixelsHigh/2);
     }
   const left=Math.min(...x), right=Math.max(...x), top=Math.min(...y), bottom=Math.max(...y);
   const square=Math.max(right-left,bottom-top)*1.30;
   if (Number.isFinite(square) && square >= 28) {
    facePixels={x:(left+right)/2,y:(top+bottom)/2,side:square};
    if (faceOnly) {
     for (const mesh of actorMeshes) {
      if (headMeshes.has(mesh)) continue;
      mesh.visible=false;
      hiddenPortraitMeshes.push(mesh);
     }
    }
   }
  }
 }

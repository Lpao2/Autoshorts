 // Use the face as the reference for a circular head-and-shoulders crop.
 let portraitRegion;
 if (actor?.g?.isObject3D && K.direcaoVisualV1) {
  actor.g.updateWorldMatrix(true, true);
  const headNodes = new Set();
  head?.traverseVisible(node => headNodes.add(node));
  const bounds = new T.Box3(), body = new T.Box3(), face = new T.Box3();
  actor.g.traverseVisible(mesh => {
   if (!mesh.isMesh || !mesh.geometry) return;
   const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
   if (!materials.some(material => material?.visible && material.opacity > 0)) return;
   bounds.setFromObject(mesh, true);
   body.union(bounds);
   if (headNodes.has(mesh)) face.union(bounds);
  });

  const height = body.max.y - body.min.y;
  if (height > .05) {
   if (face.isEmpty() || face.max.y - face.min.y > .55 * height) {
    face.copy(body);
    face.min.y = face.max.y - .28 * height;
    const inset = .12 * (face.max.x - face.min.x);
    face.min.x += inset;
    face.max.x -= inset;
   }
   const {screen_bounds: corners} = K.direcaoVisualV1.fitCamera(K.camera, [face], {
    direction: [.03, .02, 1], rect: [.26, .37, .74, .63], fov: 37, maxDistance: 250,
   });
   const {width, height: pixelsHigh} = K.renderer.domElement;
   const xs = corners.map(([x]) => x * width);
   const ys = corners.map(([, y]) => y * pixelsHigh);
   const left = Math.min(...xs), right = Math.max(...xs);
   const top = Math.min(...ys), bottom = Math.max(...ys);
   const faceHeight = bottom - top;
   const cropSize = Math.max(right - left, faceHeight) * 1.68;
   if (Number.isFinite(cropSize) && cropSize >= 28) {
    portraitRegion = {
     x: (left + right) / 2,
     y: (top + bottom) / 2 + .16 * faceHeight,
     side: cropSize,
    };
   }
  }
 }

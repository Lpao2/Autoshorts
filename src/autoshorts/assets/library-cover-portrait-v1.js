// The hook may show only the mechanism. Frame the actual actor independently.
 let portraitCenter;
 if (actor?.g?.isObject3D && K.direcaoVisualV1) {
  actor.g.updateWorldMatrix(true, true);
  const body = new T.Box3().setFromObject(actor.g);
  if (!body.isEmpty()) {
   const height = body.max.y - body.min.y;
   const bust = body.clone();
   bust.min.y = body.max.y - .56 * height;
   if (head?.isObject3D) {
    const face = new T.Box3().setFromObject(head);
    if (!face.isEmpty() && face.max.y-face.min.y < .6*height) {
     bust.copy(face).expandByScalar(.035);
     bust.min.y -= .12*height;
    }
   }
   K.direcaoVisualV1.fitCamera(K.camera, [bust], {
    direction: [.03, .02, 1], rect: [.27, .37, .73, .63], fov: 37, maxDistance: 250,
   });
   portraitCenter = bust.getCenter(new T.Vector3()).project(K.camera);
  }
 }

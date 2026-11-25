/* Start with the presenter and relevant native animation in the same frame. */
;(function () {
 'use strict';
 const T = window.THREE;
 const handoff = window.AutoShortsPresenterHookV2;
 const panelWidth = 536, panelHeight = 390;
 const mechanical = shot => ['detalhe', 'conjunto'].includes(shot.camera);
 let opening, panel;

 function screenBounds(box, camera) {
  const bounds = new T.Box2();
  for (const x of [box.min.x, box.max.x]) {
   for (const y of [box.min.y, box.max.y]) {
    for (const z of [box.min.z, box.max.z]) {
     const point = new T.Vector3(x, y, z).project(camera);
     bounds.expandByPoint(new T.Vector2((point.x + 1) / 2, (1 - point.y) / 2));
    }
   }
  }
  return bounds;
 }

 function movingAtStart(part, adapter, first) {
  const meshes = [];
  part.traverse(node => { if (node.isMesh || node.isPoints || node.isLine) meshes.push(node); });
  const sample = time => {
   adapter.update(time, first.action);
   part.updateWorldMatrix(true, true);
   return meshes.map(node => [Number(node.visible), ...node.matrixWorld.elements]);
  };
  try {
   const before = sample(0);
   const after = sample(Math.min(.72, first.end));
   return before.some((row, i) => row.some((entry, j) => Math.abs(entry - after[i][j]) > .005));
  } finally {
   adapter.update(0, first.action);
  }
 }

 function sharedPose(camera, visual, actor, subject) {
  const probe = camera.clone();
  for (const angle of [.03, .40, -.40]) {
   const pose = visual.planPose(probe, [actor, subject], {
    direction: [angle, .10, 1], rect: [.06, .14, .94, .64], fov: 37, maxDistance: 250,
   });
   visual.transition(probe, pose, pose, 0);
   const person = screenBounds(actor, probe), machine = screenBounds(subject, probe);
   const size = machine.getSize(new T.Vector2());
   if (person.getSize(new T.Vector2()).y >= .20 && size.x >= .20 && size.y >= .09
       && !person.intersectsBox(machine)) return pose;
  }
  return null;
 }

 function capturePreview(frame, view) {
  const renderer = K.renderer, size = renderer.getSize(new T.Vector2());
  const viewport = renderer.getViewport(new T.Vector4());
  const scissor = renderer.getScissor(new T.Vector4());
  const scissorTest = renderer.getScissorTest();
  const skyPosition = K.domo?.position.clone();
  try {
   const time = Math.min(view.shot.end - .001, view.start + frame.time);
   opening.adapter.update(time, view.shot.action);
   K.domo?.position.copy(view.camera.position);
   renderer.setViewport(0, size.y - panelHeight, panelWidth, panelHeight);
   renderer.setScissor(0, size.y - panelHeight, panelWidth, panelHeight);
   renderer.setScissorTest(true);
   renderer.render(K.scene, view.camera);
   const ratio = renderer.getPixelRatio();
   panel.getContext('2d').drawImage(renderer.domElement, 0, 0,
    panelWidth * ratio, panelHeight * ratio, 0, 0, panelWidth, panelHeight);
  } finally {
   renderer.setViewport(viewport);
   renderer.setScissor(scissor);
   renderer.setScissorTest(scissorTest);
   if (skyPosition) K.domo.position.copy(skyPosition);
   opening.adapter.update(frame.time, opening.shots[frame.index].action);
  }
 }

 function createPanel() {
  if (panel) return;
  panel = document.createElement('canvas');
  panel.width = panelWidth;
  panel.height = panelHeight;
  panel.hidden = true;
  panel.style.cssText = 'position:absolute;left:6%;top:11%;width:50%;height:auto;z-index:3;'
   + 'border:4px solid #e8eddf;border-radius:24px;box-shadow:0 7px 22px #0d201d55;pointer-events:none';
  K.palco.appendChild(panel);
  const draw = K.render;
  K.render = function () {
   if (opening?.frame && !K.dividida) capturePreview(opening.frame, opening.view);
   return draw.apply(this, arguments);
  };
 }

 function prepare(timeline, shots, poses, targets, visual, camera, parts, adapter, proof) {
  opening = null;
  if (panel) panel.hidden = true;
  const shot = shots.find(s => s.target === proof?.target && s.camera === proof?.camera)
   || shots.find(mechanical);
  const subject = shot && targets[shot.target];
  if (!subject || subject.isEmpty() || !parts?.[shot.target] || shots.length < 2) {
   handoff.prepare(timeline, shots, poses, targets.ator, visual, camera);
   return;
  }

  const joint = movingAtStart(parts[shot.target], adapter, shots[0])
   && sharedPose(camera, visual, targets.ator, subject);
  const pose = joint || visual.planPose(camera, [targets.ator], {
   direction: [.03, .04, 1], rect: [.35, .34, .94, .66], fov: 37, maxDistance: 250,
  });
  let view;
  if (!joint) {
   const preview = camera.clone();
   preview.aspect = panelWidth / panelHeight;
   const shotPose = poses[shots.indexOf(shot)].from;
   const direction = new T.Vector3(0, 0, 1)
    .applyQuaternion(new T.Quaternion(...shotPose.quaternion)).toArray();
   const previewPose = visual.planPose(preview, [subject], {
    direction, rect: [.08, .08, .92, .92], fov: 36, maxDistance: 250,
   });
   visual.transition(preview, previewPose, previewPose, 0);
   const cue = shot.events.find(event => event.word)?.at ?? shot.st;
   const midpoint = (shot.st + shot.end) / 2;
   const start = Math.max(shot.st, Math.min(Math.max(cue - .22, midpoint), shot.end - 1.85));
   view = { shot, start, camera: preview };
   createPanel();
  }
  const drift = new T.Vector3(0, 0, .15).applyQuaternion(new T.Quaternion(...pose.quaternion));
  const approach = { ...pose, position: new T.Vector3(...pose.position).add(drift).toArray() };
  opening = { shot, pose, approach, view, shots, adapter, frame: null };
  handoff.prepare(timeline, shots, poses, targets.ator, visual, camera, pose);
 }

 function apply(index, time, cover, visual, camera) {
  handoff.apply(index, time, cover, visual, camera);
  const hook = window.AUTOSHORTS_HOOK_FRAME;
  if (panel) panel.hidden = true;
  window.AUTOSHORTS_OPENING_COMPOSITION = null;
  if (!opening) return;
  opening.frame = null;
  if (!hook?.presenter) return;
  if (time < hook.start) visual.transition(camera, opening.approach, opening.pose, time / hook.start);
  if (opening.view) {
   const fade = Math.max(0, (time - hook.start) / (hook.land - hook.start));
   panel.style.opacity = String(1 - fade * fade * (3 - 2 * fade));
   panel.hidden = false;
   opening.frame = { index, time };
  }
  window.AUTOSHORTS_OPENING_COMPOSITION = {
   mode: opening.view ? 'detail_preview' : 'shared_frame', target: opening.shot.target,
   time, start: hook.start, land: hook.land,
  };
 }

 window.AutoShortsPresenterHookV3 = { prepare, apply };
})();
